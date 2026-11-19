import { useCallback, useEffect, useState } from 'react'
import { createId } from '@paralleldrive/cuid2'
import { useNavigate, useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import {
  useInstructionOrderMutation,
  useNextWbNo,
} from './use-instruction-orders'
import type {
  InstructionOrderConstructionRef,
  InstructionOrderFormEntry,
  InstructionOrderFormValues,
  InstructionOrderWithRelation,
} from '@/types/InstructionOrder'
import { instructionOrderFormSchema } from '@/types/InstructionOrder'

import { getConeWeight } from '@/lib/utils'
import {
  allocateChunksAcrossEntries,
  computeSpareEndsCones,
  distributeRollCount,
  formatCutmarkFormula,
  formatWbNoWithSuffix,
  getDefaultBeamingRemark,
  getDefaultWarpingRemark,
  parseCutmarkDetails,
} from '@/calculations/InstructionOrder'

const BLANK_CONSTRUCTION: InstructionOrderConstructionRef = {
  id: '',
  warpingMachine: 'BENN_KM',
  coneCount: 1,
  rollCount: 0,
  sectionCount: 1,
  sectionLength: 0,
  creelCount: 1,
  spareEnds: 0,
  coneLength: 0,
  fabricSpec: {
    fabric: {
      name: '',
    },
    warpYarn: {
      name: '',
    },
  },
}

const DEFAULT_FORM_VALUES: InstructionOrderFormValues = {
  fabricConstructionId: '',
  weavingMachineid: '',
  wbNo: '',
  instructionContent: {
    cone: [1],
    section: 1,
    coneWeight: 0.0,
    coneSetting: 1,
    spareEnds: 0,
    totalEnds: 0,
  },
  headerRemark: '',
  warpingRemark: '',
  beamingRemark: '',
  weavingRemark: '',
  instructionDate: undefined,
  warpingDate: undefined,
  beamingDate: undefined,
  weavingDate: undefined,
}

const makeEntry = ({
  construction,
  lockedFields,
  rollCount,
  section,
  sectionLength,
  cone,
  spareEnds,
  coneWeight,
  copyIndex,
}: {
  construction: InstructionOrderConstructionRef
  lockedFields: InstructionOrderFormEntry['lockedFields']
  rollCount?: number
  section?: number
  sectionLength?: number
  cone?: Array<number>
  spareEnds?: number
  coneWeight?: number
  copyIndex?: number
}): InstructionOrderFormEntry => ({
  entryId: createId().slice(-7),
  construction,
  lockedFields,
  copyIndex,
  formValues: {
    ...DEFAULT_FORM_VALUES,
    warpingRemark: getDefaultWarpingRemark(
      construction.fabricSpec?.fabric?.name,
    ),
    beamingRemark: getDefaultBeamingRemark(
      construction.fabricSpec?.fabric?.name,
    ),
    fabricConstructionId: construction.id,
    instructionContent: {
      ...DEFAULT_FORM_VALUES.instructionContent,
      cone: cone ?? [construction.coneCount],
      coneWeight:
        coneWeight ??
        getConeWeight({
          coneLength: construction.coneLength,
          yarnName: construction.fabricSpec.warpYarn.name,
        }),
      ...(rollCount !== undefined && { rollCount }),
      ...(section !== undefined && { section }),
      ...(sectionLength !== undefined && { sectionLength }),
      ...(construction.warpingMachine === 'BENN_KM' &&
        spareEnds !== undefined && { spareEnds }),
    },
  },
})

type EntryConfig = {
  construction: InstructionOrderConstructionRef
  lockedFields: InstructionOrderFormEntry['lockedFields']
  rollCount?: number
  section?: number
  sectionLength?: number
  cone?: Array<number>
  spareEnds?: number
  coneWeight?: number
  copyIndex?: number
}

/**
 * Skenario (Point 1):
 *
 * 1. Satu construction (tanpa parent), MO_TS, creelCount > 1
 *    → N entries = creelCount. SEMUA entry: fabricConstructionId &
 *      creelCount disabled, value sama.
 * 2. Construction berantai (punya parent), MO_TS, creelCount > 1
 *    → N entries = constructions.length. Entry 0 (parent) full editable.
 *      Entry 1..N-1 (children): fabricConstructionId disabled (locked ke
 *      construction masing-masing), creelCount disabled & ikut live value
 *      entry 0.
 * 3. Construction berantai (punya parent), BENN_KM
 *    → Sama seperti #2, tapi creelCount entry children hard-locked ke 1.
 * 4. Selain itu → 1 entry, tidak ada yang di-lock.
 * 5. Roll split: Single construction, MO_TS, creelCount = 1
 *    → Dimulai dengan 1 entry (rollCount = construction.rollCount).
 *      Ketika user mengurangi rollCount di entry terakhir, entry baru
 *      otomatis muncul dengan sisa roll. Chain ini dikelola secara dinamis
 *      via rollSplits state di hook, bukan via computeTargetConfigs.
 */
const computeBaseConfigs = (
  constructions: Array<InstructionOrderConstructionRef>,
): Array<EntryConfig> => {
  if (constructions.length === 0) {
    return [
      {
        construction: BLANK_CONSTRUCTION,
        lockedFields: { fabricConstructionId: false },
      },
    ]
  }

  const [first] = constructions

  // Skenario 1: Single construction, MO_TS, creelCount > 1
  if (
    constructions.length === 1 &&
    first.warpingMachine === 'MO_TS' &&
    first.creelCount > 1
  ) {
    const creelCount = first.creelCount
    const rollCounts = distributeRollCount(first.rollCount, creelCount)
    const section = first.sectionCount * creelCount
    const cone = [first.coneCount]

    return Array.from({ length: creelCount }, (_, i) => ({
      construction: first,
      lockedFields:
        i === 0
          ? { fabricConstructionId: false }
          : { fabricConstructionId: true },
      rollCount: rollCounts[i],
      section,
      sectionLength: i === 0 ? first.sectionLength : 0,
      cone,
      spareEnds: first.spareEnds,
    }))
  }

  // Skenario 2 & 3: Chained constructions
  if (constructions.length > 1) {
    const [parent, ...children] = constructions
    return [
      {
        construction: parent,
        lockedFields: { fabricConstructionId: false },
        cone: [parent.coneCount],
        section: parent.sectionCount * parent.creelCount,
        rollCount: parent.rollCount,
        sectionLength: parent.sectionLength,
        spareEnds: parent.spareEnds,
      },
      ...children.map((child) => ({
        construction: child,
        lockedFields: { fabricConstructionId: true },
        cone: [child.coneCount],
        section: child.sectionCount * child.creelCount,
        rollCount: child.rollCount,
        sectionLength: child.sectionLength,
        spareEnds: child.spareEnds,
      })),
    ]
  }

  // Default: single construction, creelCount = 1
  return [
    {
      construction: first,
      lockedFields: { fabricConstructionId: false },
      cone: [first.coneCount],
      section: first.sectionCount * first.creelCount,
      rollCount: first.rollCount,
      sectionLength: first.sectionLength,
      spareEnds: first.spareEnds,
    },
  ]
}

/**
 * Skenario 6: Single construction (tanpa relasi) + `copyCount` > 1
 * → konfigurasi dasar diulang `copyCount` kali. Tiap copy adalah instruksi
 *   independen (grup sendiri via copyIndex); selain entry pertama di copy 0,
 *   fabricConstructionId di-lock karena construction-nya harus sama.
 * Chain (constructions.length > 1) mengabaikan copyCount.
 */
const computeTargetConfigs = (
  constructions: Array<InstructionOrderConstructionRef>,
  copyCount = 1,
): Array<EntryConfig> => {
  const base = computeBaseConfigs(constructions)
  if (constructions.length !== 1 || copyCount <= 1) return base

  return Array.from({ length: copyCount }, (_, copy) =>
    base.map((config) => ({
      ...config,
      copyIndex: copy,
      lockedFields:
        copy === 0 ? config.lockedFields : { fabricConstructionId: true },
    })),
  ).flat()
}

/**
 * Cek apakah entry pada index tertentu bisa melakukan roll-split:
 * - Construction-nya harus MO_TS
 * - Berlaku baik untuk single construction maupun chained (parent + children)
 */
const canRollSplit = (
  entries: Array<InstructionOrderFormEntry>,
  index: number,
): boolean => {
  if (entries.length === 0 || index < 0 || index >= entries.length) return false
  return entries[index].construction.warpingMachine === 'MO_TS'
}

/**
 * Legacy compatibility: cek apakah SETIDAKNYA satu entry bisa roll-split.
 * Dipakai untuk guard di updateEntry.
 */
// const isRollSplitMode = (
//   entries: Array<InstructionOrderFormEntry>,
// ): boolean => {
//   if (entries.length === 0) return false
//   return entries.some((e) => e.construction.warpingMachine === 'MO_TS')
// }

/**
 * Dapatkan range (startIndex, endIndex) dari grup entries yang punya
 * construction.id sama dengan entry pada `index`.
 * Contoh: entries = [A, A, B, B, B] → getConstructionGroup(entries, 3) = { start: 2, end: 4 }
 */
export const getConstructionGroup = (
  entries: Array<InstructionOrderFormEntry>,
  index: number,
): { start: number; end: number } => {
  // Satu grup = construction yang sama DAN copy yang sama. Copy berbeda
  // (fitur "jumlah entry") = instruksi independen, jadi roll-split, cutmark,
  // stretching & aturan sectionLength dihitung terpisah per copy.
  const cid = entries[index].construction.id
  const copy = entries[index].copyIndex ?? 0
  const inGroup = (e: InstructionOrderFormEntry) =>
    e.construction.id === cid && (e.copyIndex ?? 0) === copy
  let start = index
  let end = index
  while (start > 0 && inGroup(entries[start - 1])) start--
  while (end < entries.length - 1 && inGroup(entries[end + 1])) end++
  return { start, end }
}

/**
 * Aturan sectionLength untuk MO_TS (dipakai saat submit):
 * - entry pertama dalam grup construction  → construction.sectionLength
 * - entry kedua dst. dalam grup yang sama  → 0
 * Entry non-MO_TS tidak diubah.
 */
const applySectionLengthRule = (
  entries: Array<InstructionOrderFormEntry>,
): Array<InstructionOrderFormEntry> =>
  entries.map((entry, idx) => {
    if (entry.construction.warpingMachine !== 'MO_TS') return entry
    const { start } = getConstructionGroup(entries, idx)
    return {
      ...entry,
      formValues: {
        ...entry.formValues,
        instructionContent: {
          ...entry.formValues.instructionContent,
          sectionLength: idx === start ? entry.construction.sectionLength : 0,
        },
      },
    }
  })

/**
 * Geser nomor WB sebanyak `by` dengan mempertahankan padding nol.
 * "0421" + 1 → "0422". Suffix huruf (mis. "0421 A") diabaikan.
 */
const bumpWbNo = (baseWbNo: string, by: number): string => {
  const match = baseWbNo.match(/^(\d+)/)
  if (!match) return baseWbNo.trim()
  const digits = match[1]
  if (by === 0) return digits
  return String(parseInt(digits, 10) + by).padStart(digits.length, '0')
}

/**
 * Hitung nomor WB tiap item:
 * - Tiap copy (copyIndex) punya nomor sendiri: copy 0 = base, copy 1 = base + 1, dst.
 * - Dalam satu copy yang berisi > 1 entry (creel / chain / roll-split),
 *   entry dibedakan dengan suffix huruf (A, B, C...). Copy dengan 1 entry
 *   tidak pakai suffix.
 */
const computeWbNos = (
  items: Array<{ copyIndex?: number }>,
  baseWbNo: string,
): Array<string> => {
  const totals = new Map<number, number>()
  for (const item of items) {
    const c = item.copyIndex ?? 0
    totals.set(c, (totals.get(c) ?? 0) + 1)
  }
  const seen = new Map<number, number>()
  return items.map((item) => {
    const c = item.copyIndex ?? 0
    const pos = seen.get(c) ?? 0
    seen.set(c, pos + 1)
    return formatWbNoWithSuffix(bumpWbNo(baseWbNo, c), pos, totals.get(c) ?? 1)
  })
}

const renumberWbNos = (
  entries: Array<InstructionOrderFormEntry>,
  baseWbNo: string,
): Array<InstructionOrderFormEntry> => {
  if (!baseWbNo) return entries
  const wbNos = computeWbNos(entries, baseWbNo)
  return entries.map((entry, i) => ({
    ...entry,
    formValues: { ...entry.formValues, wbNo: wbNos[i] },
  }))
}

/**
 * Sinkronisasi formula cutmark, tying, dan stretching untuk seluruh entries.
 * - Untuk konstruksi berantai (parent + child): tying & stretching mengikuti
 *   masing-masing konstruksi (tidak dibagi).
 * - Untuk single construction (termasuk roll-split): tying dibagi rata jumlah entries,
 *   stretching default dibagi rata (kecuali user mengisi manual), chunks dialokasikan
 *   sesuai rollCount masing-masing entry.
 */
const syncCutmarksForEntries = (
  entries: Array<InstructionOrderFormEntry>,
): Array<InstructionOrderFormEntry> => {
  if (entries.length === 0) return []

  const nextEntries = [...entries]
  let i = 0

  while (i < nextEntries.length) {
    const { start: groupStart, end: groupEnd } = getConstructionGroup(
      nextEntries,
      i,
    )
    const groupEntries = nextEntries.slice(groupStart, groupEnd + 1)
    const first = groupEntries[0].construction

    if (!first.cutmarkValue) {
      for (let j = groupStart; j <= groupEnd; j++) {
        nextEntries[j] = {
          ...nextEntries[j],
          formValues: {
            ...nextEntries[j].formValues,
            instructionContent: {
              ...nextEntries[j].formValues.instructionContent,
              tying: undefined,
              stretching: undefined,
              stretchingItems: undefined,
              cutmarkValue: undefined,
            },
          },
        }
      }
    } else {
      const details = parseCutmarkDetails(first.cutmarkValue)
      const rollCounts = groupEntries.map(
        (e) => e.formValues.instructionContent?.rollCount ?? first.rollCount,
      )
      const numEntries = groupEntries.length
      const tyingPerForm =
        numEntries > 0
          ? Math.round((details.testTying / numEntries) * 100) / 100
          : details.testTying

      const round2 = (n: number) => Math.round(n * 100) / 100

      // MO_TS dengan item stretching > 1 (mis. "35m + 40m"): item dipertahankan
      // satu per satu (TIDAK ditotal). Kalau group dipecah ke N entries, tiap
      // item dibagi rata sehingga total per-item tetap konsisten.
      const stretchingItems = details.testStretchingItems ?? []
      const keepStretchingItems = stretchingItems.length > 1
      const defaultStretchingItemsPerForm = keepStretchingItems
        ? stretchingItems.map((v) =>
            numEntries > 0 ? round2(v / numEntries) : v,
          )
        : []

      const defaultStretchingPerForm =
        numEntries > 0
          ? round2(details.testStretchingTotal / numEntries)
          : details.testStretchingTotal

      const allocatedChunksList = allocateChunksAcrossEntries(
        details.chunks,
        rollCounts,
        first.specSnapshot?.cutmarkPerRoll,
      )

      for (let j = groupStart; j <= groupEnd; j++) {
        const entry = nextEntries[j]
        const idxInGroup = j - groupStart
        const isManual =
          entry.formValues.instructionContent?.isStretchingManual === true
        const manualItems = entry.formValues.instructionContent?.stretchingItems

        // Multi-item (MO_TS): input per item. Manual dipakai hanya kalau jumlah
        // item-nya masih sama dengan construction, kalau tidak balik ke default.
        const itemsForEntry: Array<number> | undefined = keepStretchingItems
          ? isManual && manualItems?.length === stretchingItems.length
            ? manualItems
            : defaultStretchingItemsPerForm
          : undefined

        // `stretching` tetap berisi TOTAL (dipakai validasi & data lama).
        const stretching = itemsForEntry
          ? round2(itemsForEntry.reduce((a, b) => a + b, 0))
          : isManual &&
              entry.formValues.instructionContent?.stretching !== undefined
            ? entry.formValues.instructionContent.stretching
            : defaultStretchingPerForm
        const chunks = allocatedChunksList[idxInGroup] ?? []
        const formula = formatCutmarkFormula({
          tying: tyingPerForm,
          chunks,
          stretching: itemsForEntry ?? stretching,
        })

        nextEntries[j] = {
          ...entry,
          formValues: {
            ...entry.formValues,
            instructionContent: {
              ...entry.formValues.instructionContent,
              tying: tyingPerForm,
              stretching,
              stretchingItems: itemsForEntry,
              cutmarkValue: formula,
            },
          },
        }
      }
    }

    i = groupEnd + 1
  }

  return nextEntries
}

/**
 * Reconcile target structure dengan entries yang sudah ada, supaya field
 * yang udah diisi user (wbNo, remarks, dates, dll) TIDAK ke-reset tiap kali
 * jumlah/locking entries berubah (mis. user nambah creelCount setelah udah
 * sempat isi field lain). Entry dipertahankan kalau posisinya masih
 * ditempati construction yang SAMA; selain itu (entry baru, atau
 * construction-nya beda) dibuat fresh via makeEntry.
 */
const reconcileEntries = (
  prevEntries: Array<InstructionOrderFormEntry>,
  constructions: Array<InstructionOrderConstructionRef>,
  fallbackWbNo?: string,
  copyCount = 1,
): Array<InstructionOrderFormEntry> => {
  const targetConfigs = computeTargetConfigs(constructions, copyCount)
  const baseWbNo = prevEntries[0]?.formValues.wbNo || fallbackWbNo || ''
  const targetWbNos = baseWbNo ? computeWbNos(targetConfigs, baseWbNo) : []

  const mapped = targetConfigs.map((config, i) => {
    const existing = prevEntries[i] as InstructionOrderFormEntry | undefined
    const targetWbNo = targetWbNos[i] ?? ''

    if (i === 0 && existing) {
      const constructionChanged =
        existing.construction.id !== config.construction.id
      const creelCountChanged =
        (existing.construction.creelCount ?? 1) !==
        (config.construction.creelCount ?? 1)

      const defaultWarpingRemark = getDefaultWarpingRemark(
        config.construction.fabricSpec?.fabric?.name,
      )

      const defaultBeamingRemark = getDefaultBeamingRemark(
        config.construction.fabricSpec?.fabric?.name,
      )

      return {
        ...existing,
        construction: config.construction,
        lockedFields: config.lockedFields,
        copyIndex: config.copyIndex,
        formValues: {
          ...existing.formValues,
          wbNo: targetWbNo || existing.formValues.wbNo,
          fabricConstructionId: config.lockedFields.fabricConstructionId
            ? config.construction.id
            : existing.formValues.fabricConstructionId,
          warpingRemark: constructionChanged
            ? defaultWarpingRemark
            : existing.formValues.warpingRemark || defaultWarpingRemark,
          beamingRemark: constructionChanged
            ? defaultBeamingRemark
            : existing.formValues.beamingRemark || defaultBeamingRemark,
          instructionContent: {
            ...(constructionChanged || creelCountChanged
              ? {
                  ...existing.formValues.instructionContent,
                  cone: [config.construction.coneCount],
                  ...(constructionChanged &&
                    config.construction.warpingMachine === 'BENN_KM' &&
                    config.spareEnds !== undefined && {
                      spareEnds: config.spareEnds,
                    }),
                }
              : existing.formValues.instructionContent),
            ...(config.rollCount !== undefined && {
              rollCount: config.rollCount,
            }),
            ...(config.section !== undefined && { section: config.section }),
            ...(config.sectionLength !== undefined && {
              sectionLength: config.sectionLength,
            }),
            ...(constructionChanged && {
              stretching: undefined,
              stretchingItems: undefined,
              tying: undefined,
              cutmarkValue: undefined,
              isStretchingManual: false,
            }),
          },
        },
      }
    }

    if (existing && existing.construction.id === config.construction.id) {
      return {
        ...existing,
        construction: config.construction,
        lockedFields: config.lockedFields,
        copyIndex: config.copyIndex,
        formValues: {
          ...existing.formValues,
          wbNo: targetWbNo || existing.formValues.wbNo,
          fabricConstructionId: config.construction.id,
          instructionContent: {
            ...existing.formValues.instructionContent,
            ...(config.rollCount !== undefined && {
              rollCount: config.rollCount,
            }),
            ...(config.section !== undefined && { section: config.section }),
            ...(config.sectionLength !== undefined && {
              sectionLength: config.sectionLength,
            }),
            ...(config.cone !== undefined && {
              cone: [config.construction.coneCount],
            }),
          },
        },
      }
    }

    const newEntry = makeEntry(config)
    if (targetWbNo) {
      newEntry.formValues.wbNo = targetWbNo
    }
    return newEntry
  })

  return syncCutmarksForEntries(mapped)
}

type UseInstructionOrdersFormOptions = {
  mode?: 'create' | 'edit'
  initialData?: InstructionOrderWithRelation
  /**
   * Construction(s) basis pembuatan instruction order, di-resolve di
   * CONTAINER berdasarkan apa yang dipilih user di combobox entry 0
   * (lihat instructions-order-form.tsx) — length 1 = single construction,
   * length > 1 = chain parent + children (parent di index 0).
   */
  constructions?: Array<InstructionOrderConstructionRef>
  /**
   * Jumlah entry (instruksi independen) dengan construction yang sama.
   * Hanya berlaku di mode create untuk single construction (tanpa relasi).
   */
  copyCount?: number
}

export const useInstructionOrdersForm = ({
  mode = 'create',
  initialData,
  constructions = [],
  copyCount = 1,
}: UseInstructionOrdersFormOptions = {}) => {
  const router = useRouter()
  const navigate = useNavigate()

  const { createMutation, updateMutation, createManyMutation, isPending } =
    useInstructionOrderMutation()

  const { data: nextWbNo } = useNextWbNo()

  const initialEntries = (() => {
    if (mode === 'edit' && initialData) {
      const rawContent = initialData.instructionContent
      const parsedContent =
        typeof rawContent === 'string'
          ? (() => {
              try {
                return JSON.parse(rawContent)
              } catch {
                return null
              }
            })()
          : rawContent

      return [
        {
          entryId: initialData.id,
          construction: {
            id: initialData.fabricConstruction.id,
            warpingMachine: initialData.fabricConstruction.warpingMachine,
            coneCount: initialData.fabricConstruction.coneCount,
            rollCount: initialData.fabricConstruction.rollCount,
            sectionCount: initialData.fabricConstruction.sectionCount,
            sectionLength: initialData.fabricConstruction.sectionLength,
            creelCount: initialData.fabricConstruction.creelCount ?? 1,
            spareEnds: initialData.fabricConstruction.spareEnds,
            coneLength: initialData.fabricConstruction.coneLength,
            fabricSpec: {
              fabric: {
                name:
                  initialData.fabricConstruction.fabricSpec?.fabric?.name ?? '',
              },
              warpYarn: {
                name:
                  initialData.fabricConstruction.fabricSpec?.warpYarn?.name ??
                  '',
              },
            },
            specSnapshot:
              typeof initialData.fabricConstruction.specSnapshot === 'string'
                ? JSON.parse(initialData.fabricConstruction.specSnapshot)
                : initialData.fabricConstruction.specSnapshot,
          },
          lockedFields: { fabricConstructionId: false },
          formValues: {
            fabricConstructionId: initialData.fabricConstructionId,
            weavingMachineid: initialData.weavingMachineid,
            wbNo: initialData.wbNo,
            instructionContent: {
              cone: parsedContent?.cone || [1],
              section: parsedContent?.section || 1,
              coneWeight: parsedContent?.coneWeight || 0,
              coneSetting: parsedContent?.coneSetting || 0,
              spareEnds: parsedContent?.spareEnds || 0,
              totalEnds: parsedContent?.totalEnds || 0,
              twistMachine: parsedContent?.twistMachine || '',
              rollCount: parsedContent?.rollCount || 0,
              sectionLength: parsedContent?.sectionLength || 0,
            },
            headerRemark: initialData.headerRemark || '',
            warpingRemark: initialData.warpingRemark || '',
            beamingRemark: initialData.beamingRemark || '',
            weavingRemark: initialData.weavingRemark || '',
            instructionDate: initialData.instructionDate ?? undefined,
            warpingDate: initialData.warpingDate ?? undefined,
            beamingDate: initialData.beamingDate ?? undefined,
            weavingDate: initialData.weavingDate ?? undefined,
          },
        },
      ] as Array<InstructionOrderFormEntry>
    }

    return reconcileEntries([], constructions, nextWbNo, copyCount)
  })()

  const [entries, setEntries] =
    useState<Array<InstructionOrderFormEntry>>(initialEntries)

  // Otomatis isi wbNo awal begitu query nextWbNo selesai dimuat pada mode create
  useEffect(() => {
    if (mode !== 'create' || !nextWbNo) return

    setEntries((prev) => {
      if (prev.length === 0) return prev
      const firstWb = prev[0].formValues.wbNo
      if (firstWb && firstWb.trim() !== '') return prev

      return renumberWbNos(prev, nextWbNo)
    })
  }, [nextWbNo, mode])

  // Re-reconcile kalau `constructions` berubah — dipicu container begitu
  // user pilih construction di entry 0 (lihat fabricConstructionId di
  // bawah). Entry yang udah ada & construction-nya sama TETAP dipertahankan
  // (lihat reconcileEntries), jadi field lain yang udah diisi gak ke-reset.
  useEffect(() => {
    if (mode !== 'create') return

    setEntries((prev) =>
      reconcileEntries(prev, constructions, nextWbNo, copyCount),
    )
  }, [constructions, copyCount, mode, nextWbNo])

  /**
   * Update satu entry.
   */
  const updateEntry = useCallback(
    (index: number, values: Partial<InstructionOrderFormValues>) => {
      setEntries((prev) => {
        const prevEntry = prev[index]
        const next = [...prev]
        next[index] = {
          ...next[index],
          formValues: { ...next[index].formValues, ...values },
        }

        // Skenario: Sync wbNo dari Entry 0 ke entry-entry berikutnya.
        // Tiap copy nomor sendiri (base + copyIndex); dalam satu copy yang
        // berisi > 1 entry dibedakan suffix (A, B, C...).
        const newWbNo = values.wbNo
        if (
          mode === 'create' &&
          index === 0 &&
          newWbNo !== undefined &&
          newWbNo !== prevEntry.formValues.wbNo &&
          next.length > 1
        ) {
          const renumbered = renumberWbNos(next, newWbNo)
          for (let i = 1; i < next.length; i++) {
            next[i] = renumbered[i]
          }
        }

        // Skenario Roll Split / Distribution:
        // MO_TS construction (single maupun chained).
        // Mengubah entry[i] mendistribusikan ulang sisa ke entry berikutnya
        // DALAM GRUP construction yang sama. Entry di luar grup tidak tersentuh.
        // Total roll per grup selalu = construction.rollCount.
        const newRollCount = values.instructionContent?.rollCount

        if (
          mode === 'create' &&
          copyCount <= 1 && // copyCount > 1: jumlah roll dikunci sesuai construction
          newRollCount !== undefined &&
          canRollSplit(next, index)
        ) {
          const { start: groupStart, end: groupEnd } = getConstructionGroup(
            next,
            index,
          )
          const totalRoll = next[groupStart].construction.rollCount
          const downstreamCount = groupEnd - index // entry setelah index dalam grup

          // Upstream fixed: jumlah roll dari entry groupStart..index-1
          const upstreamSum = next
            .slice(groupStart, index)
            .reduce(
              (sum, e) =>
                sum + (e.formValues.instructionContent?.rollCount ?? 0),
              0,
            )

          // Budget untuk entry index + semua downstream dalam grup
          const budget = totalRoll - upstreamSum

          // Clamp: minimal 1 per entry (termasuk entry ini sendiri), max = budget - downstreamCount
          const maxForThis = Math.max(1, budget - downstreamCount)
          const clampedRoll = Math.max(1, Math.min(newRollCount, maxForThis))

          // Update roll entry yang di-edit
          next[index] = {
            ...next[index],
            formValues: {
              ...next[index].formValues,
              instructionContent: {
                ...next[index].formValues.instructionContent,
                rollCount: clampedRoll,
              },
            },
          }

          // Redistribusi sisa ke entry downstream dalam grup secara proporsional
          if (downstreamCount > 0) {
            const remainingRoll = budget - clampedRoll
            const distributed = distributeRollCount(
              remainingRoll,
              downstreamCount,
            )
            for (let i = index + 1; i <= groupEnd; i++) {
              next[i] = {
                ...next[i],
                formValues: {
                  ...next[i].formValues,
                  instructionContent: {
                    ...next[i].formValues.instructionContent,
                    rollCount: distributed[i - index - 1],
                  },
                },
              }
            }
          }

          // Jika entry terakhir dalam grup dan masih ada sisa (downstreamCount === 0),
          // spawn form baru dengan sisa roll ketika user menurunkan nilainya
          const prevRoll =
            prevEntry.formValues.instructionContent?.rollCount ?? budget
          if (downstreamCount === 0 && clampedRoll < prevRoll) {
            const leftoverRoll = budget - clampedRoll
            if (leftoverRoll >= 1) {
              const construction = next[index].construction
              const prevContent = next[index].formValues.instructionContent
              const newEntry = makeEntry({
                construction,
                lockedFields: { fabricConstructionId: true },
                rollCount: leftoverRoll,
                section: prevContent?.section,
                sectionLength: 0, // entry lanjutan dalam grup MO_TS
                cone: prevContent?.cone,
                spareEnds: construction.spareEnds,
                coneWeight: prevContent?.coneWeight,
                copyIndex: next[index].copyIndex,
              })

              newEntry.formValues = {
                ...newEntry.formValues,
                instructionDate: next[index].formValues.instructionDate,
                warpingRemark: next[index].formValues.warpingRemark,
                beamingRemark: next[index].formValues.beamingRemark,
                weavingRemark: next[index].formValues.weavingRemark,
                instructionContent: {
                  ...newEntry.formValues.instructionContent,
                  twistMachine: prevContent?.twistMachine,
                  coneSetting: prevContent?.coneSetting,
                  coneWeight: prevContent?.coneWeight,
                },
              }

              // Insert entry baru SETELAH entry terakhir grup (bukan di akhir array)
              const insertPos = groupEnd + 1
              next.splice(insertPos, 0, newEntry)

              const renumbered = renumberWbNos(next, next[0].formValues.wbNo)
              for (let i = 0; i < next.length; i++) {
                next[i] = renumbered[i]
              }
            }
          }
        }

        if (mode === 'create' && next.length > 1) {
          const syncFields = [
            'twistMachine',
            'coneSetting',
            'coneWeight',
          ] as const

          for (const f of syncFields) {
            const oldVal = prevEntry.formValues.instructionContent?.[f]
            const newVal = next[index].formValues.instructionContent?.[f]
            if (newVal !== undefined && newVal !== oldVal) {
              for (let i = 0; i < next.length; i++) {
                if (i === index) continue
                next[i] = {
                  ...next[i],
                  formValues: {
                    ...next[i].formValues,
                    instructionContent: {
                      ...next[i].formValues.instructionContent,
                      [f]: newVal,
                    },
                  },
                }
              }
            }
          }
        }

        if (mode === 'create' && next.length > 1) {
          const oldDate = prevEntry.formValues.instructionDate
          const newDate = next[index].formValues.instructionDate
          if (newDate !== undefined && newDate !== oldDate) {
            for (let i = 0; i < next.length; i++) {
              if (i === index) continue
              next[i] = {
                ...next[i],
                formValues: {
                  ...next[i].formValues,
                  instructionDate: newDate,
                },
              }
            }
          }
        }

        return syncCutmarksForEntries(next)
      })
    },
    [mode, copyCount],
  )

  /**
   * Hapus satu entry jika grup construction-nya punya lebih dari 1 entry.
   * Roll count dari entry yang dihapus akan dialihkan ke entry di dekatnya
   * (entry sebelumnya dalam grup, atau entry pertama dalam grup) agar total
   * roll tetap sama dengan construction.rollCount.
   */
  const removeEntry = useCallback((index: number) => {
    setEntries((prev) => {
      if (prev.length <= 1) return prev

      const { start: groupStart, end: groupEnd } = getConstructionGroup(
        prev,
        index,
      )
      const groupSize = groupEnd - groupStart + 1

      // Hanya bisa hapus kalau grup punya > 1 entry
      if (groupSize <= 1) return prev

      const next = [...prev]
      const removedEntry = next[index]
      const removedRoll =
        removedEntry.formValues.instructionContent?.rollCount ?? 0

      if (index > groupStart) {
        // Tambahkan roll ke entry sebelumnya dalam grup
        const targetIndex = index - 1
        const currentTargetRoll =
          next[targetIndex].formValues.instructionContent?.rollCount ?? 0
        next[targetIndex] = {
          ...next[targetIndex],
          formValues: {
            ...next[targetIndex].formValues,
            instructionContent: {
              ...next[targetIndex].formValues.instructionContent,
              rollCount: currentTargetRoll + removedRoll,
            },
          },
        }
        next.splice(index, 1)
      } else {
        // Entry pertama dalam grup dihapus — roll ke entry berikutnya
        next.splice(index, 1)
        // Setelah splice, entry berikutnya dalam grup sekarang ada di posisi `index`
        const currentTargetRoll =
          next[index].formValues.instructionContent?.rollCount ?? 0
        next[index] = {
          ...next[index],
          lockedFields: {
            ...next[index].lockedFields,
            fabricConstructionId:
              groupStart === 0
                ? false
                : (next[index].lockedFields?.fabricConstructionId ?? true),
          },
          formValues: {
            ...next[index].formValues,
            instructionContent: {
              ...next[index].formValues.instructionContent,
              rollCount: currentTargetRoll + removedRoll,
            },
          },
        }
      }

      if (next.length > 0) {
        const renumbered = renumberWbNos(next, next[0].formValues.wbNo)
        for (let i = 0; i < next.length; i++) {
          next[i] = renumbered[i]
        }
      }

      return syncCutmarksForEntries(next)
    })
  }, [])

  const validateEntries = useCallback(() => {
    const validBasic = entries.every(
      (entry) => instructionOrderFormSchema.safeParse(entry.formValues).success,
    )
    if (!validBasic) return false

    // Validasi batas stretching per construction group
    if (entries.length > 0) {
      let i = 0
      while (i < entries.length) {
        const { start: groupStart, end: groupEnd } = getConstructionGroup(
          entries,
          i,
        )
        const groupEntries = entries.slice(groupStart, groupEnd + 1)
        const first = groupEntries[0].construction

        if (first.cutmarkValue) {
          const details = parseCutmarkDetails(first.cutmarkValue)
          const totalStretchingUsed = groupEntries.reduce(
            (sum, e) =>
              sum + (e.formValues.instructionContent?.stretching ?? 0),
            0,
          )

          if (
            details.testStretchingTotal > 0 &&
            totalStretchingUsed > details.testStretchingTotal
          ) {
            toast.error(
              `Total stretching (${totalStretchingUsed}m) melebihi kapasitas konstruksi (${details.testStretchingTotal}m)!`,
            )
            return false
          }
        }

        i = groupEnd + 1
      }
    }

    return true
  }, [entries])

  const prepareEntryValues = (entry: InstructionOrderFormEntry) => {
    const finalValues = { ...entry.formValues }
    if (entry.construction.warpingMachine === 'BENN_KM') {
      const formSpareEnds = finalValues.instructionContent?.spareEnds ?? 0
      const constSpareEnds = entry.construction.spareEnds
      const coneCount = entry.construction.coneCount

      finalValues.instructionContent = {
        ...finalValues.instructionContent,
        cone: computeSpareEndsCones(formSpareEnds, constSpareEnds, coneCount),
      }
    }
    return finalValues
  }

  const executeCreate = useCallback(async () => {
    const finalEntries = applySectionLengthRule(entries)

    if (finalEntries.length === 1) {
      const entry = finalEntries[0]
      const finalValues = prepareEntryValues(entry)
      await createMutation.mutateAsync({
        ...finalValues,
        fabricConstructionId: entry.construction.id,
      })
    } else {
      // ASUMSI: Api.createManyInstructionOrders perlu diimplementasikan di
      // instructions-order.api.ts (idealnya 1 transaction biar atomic).
      await createManyMutation.mutateAsync({
        entries: finalEntries.map((entry) => ({
          ...prepareEntryValues(entry),
          fabricConstructionId: entry.construction.id,
        })),
      })
    }

    router.invalidate()
    navigate({ to: '/instructions-order' })
  }, [entries, createMutation, createManyMutation, navigate, router])

  const executeUpdate = useCallback(async () => {
    if (!initialData?.id) return
    const entry = entries[0]
    const finalValues = prepareEntryValues(entry)
    await updateMutation.mutateAsync({
      id: initialData.id,
      ...finalValues,
    })

    router.invalidate()
    navigate({ to: '/instructions-order' })
  }, [initialData, entries, updateMutation, navigate, router])

  const handleSubmit = useCallback(async () => {
    if (!validateEntries()) {
      toast.error('Ada entry yang belum valid, cek kembali input.')
      return
    }

    if (mode === 'edit') {
      await executeUpdate()
    } else {
      await executeCreate()
    }
  }, [mode, validateEntries, executeUpdate, executeCreate])

  // True kalau (single construction MO_TS) user sudah mengubah jumlah roll
  // dari default construction (roll-split). Dipakai container untuk
  // menonaktifkan field "Jumlah Entry".
  const isRollModified = (() => {
    if (mode !== 'create' || copyCount > 1) return false
    if (constructions.length !== 1) return false
    const [construction] = constructions
    if (construction.warpingMachine !== 'MO_TS') return false
    if (entries[0]?.construction.id !== construction.id) return false // belum ter-reconcile

    const base = computeBaseConfigs(constructions)
    return (
      entries.length !== base.length ||
      entries.some(
        (e, i) =>
          e.formValues.instructionContent?.rollCount !== base[i].rollCount,
      )
    )
  })()

  return {
    entries,
    isRollModified,
    updateEntry,
    removeEntry,
    handleSubmit,
    executeCreate,
    executeUpdate,
    isPending,
  }
}
