import { useCallback, useEffect, useMemo, useState } from 'react'
import { createId } from '@paralleldrive/cuid2'
import { useNavigate } from '@tanstack/react-router'
import { useFabricConstructionMutation } from './use-fabric-constructions'
import type {
  FabricConstructionFormEntry,
  FabricConstructionFormValues,
  FabricConstructionWithRelation,
} from '@/types/FabricConstruction'
import { useConstructionDraft } from '@/features/fabric-constructions/hooks/use-construction-draft'
import { calculateUsage, parseCutmarkTest } from '@/lib/cutmark'

const MIN_SECTION_COUNT = 1
const MIN_REMAINDER_LENGTH = 2000
const DEFAULT_FORM_VALUES: FabricConstructionFormValues = {
  fabricSpecId: '',
  constructionId: '',
  rollCount: 1,
  warpingMachine: 'BENN_KM',
  coneCount: 1,
  sectionCount: MIN_SECTION_COUNT,
  sectionLength: 0,
  beamWidth: 1.0,
  spareEnds: 5,
  totalEnds: 100,
  beamingLoss: 30,
  totalLength: 0,
  coneLength: 0,
  fabricId: '',
  testTying: 10,
  testStretching: [35],
  cutMarkSequence: [],
  cutmarkValue: '',
  creelCount: 1,
}

export const calculateRemainder = (
  entry: FabricConstructionFormEntry,
): number => {
  const { formValues } = entry
  const startLength = Number(formValues.coneLength || 0)
  if (startLength <= 0) return 0

  if (!formValues.fabricSpecId && !formValues.fabricId) {
    return startLength
  }

  const sectionCount = Number(formValues.sectionCount || 0)
  const sectionLength = Number(formValues.sectionLength || 0)

  let used = Number(formValues.totalLength || 0)
  if (sectionCount > 0 && sectionLength > 0) {
    const computedUsed = calculateUsage(
      sectionLength,
      sectionCount,
      formValues.warpingMachine,
    )
    if (computedUsed > 0) {
      used = computedUsed
    }
  }

  return Math.max(0, startLength - used)
}

export const canAddChild = (entry: FabricConstructionFormEntry): boolean => {
  if (!entry.formValues.fabricSpecId || !entry.formValues.fabricId) {
    return false
  }
  const remainder = calculateRemainder(entry)
  return (
    remainder > (entry.formValues.sectionLength || 0) &&
    remainder >= MIN_REMAINDER_LENGTH
  )
}

export const makeNewEntry = (
  parent: FabricConstructionFormEntry | null,
  initialConeLength: number,
): FabricConstructionFormEntry => {
  const effectiveConeLength = parent
    ? calculateRemainder(parent)
    : initialConeLength

  return {
    constructionId: createId().slice(-7),
    parentConstructionId: parent?.constructionId ?? null,
    effectiveConeLength,
    formValues: {
      ...DEFAULT_FORM_VALUES,
      coneLength: effectiveConeLength,
      sectionLength: 0,
    },
  }
}

type UseFabricConstructionFormOptions = {
  mode?: 'create' | 'edit'
  initialData?: FabricConstructionWithRelation
  parentChain?: Array<FabricConstructionWithRelation>
  childChain?: Array<FabricConstructionWithRelation>
  initialConeLength?: number
}

type ExtendedFormEntry = FabricConstructionFormEntry & { dbId?: string }

const buildInitialEntries = (
  initialData: FabricConstructionWithRelation,
  parentChain: Array<FabricConstructionWithRelation> = [],
  childChain: Array<FabricConstructionWithRelation> = [],
  initialConeLength: number,
): Array<ExtendedFormEntry> => {
  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!initialData) {
    return [makeNewEntry(null, initialConeLength)]
  }

  // GABUNGKAN SEMUA CHAIN MENJADI SATU ARRAY URUTAN FORM
  const fullChain = [...parentChain, initialData, ...childChain]

  return fullChain.map((item) => {
    const parsedTests = item.cutmarkValue
      ? parseCutmarkTest(item.cutmarkValue)
      : {
          testTying: item.warpingMachine === 'BENN_KM' ? 10 : 7,
          testStretching: [35],
        }

    return {
      dbId: item.id, // Simpan ID database asli
      constructionId: item.constructionId,
      parentConstructionId: item.parentConstructionId ?? null,
      effectiveConeLength: item.coneLength ?? initialConeLength,
      formValues: {
        ...DEFAULT_FORM_VALUES,
        ...item,
        fabricId: item.fabricSpec?.fabricId ?? item.fabricId ?? '',
        fabricSpecId: item.fabricSpec?.id ?? item.fabricSpecId ?? '',
        coneCount: Number(item.coneCount),
        totalEnds: Number(item.totalEnds ?? item.fabricSpec.totalEnds ?? 0),
        beamingLoss: Number(item.beamingLoss),
        beamWidth: Number(item.beamWidth),
        testTying: parsedTests.testTying,
        testStretching: parsedTests.testStretching,
      },
    }
  })
}

export const useFabricConstructionForm = ({
  mode = 'create',
  initialData,
  parentChain = [],
  childChain = [],
  initialConeLength = 1,
}: UseFabricConstructionFormOptions = {}) => {
  const navigate = useNavigate()
  const { createMutation, updateMutation, createManyMutation, isPending } =
    useFabricConstructionMutation()

  const [entries, setEntries] = useState<Array<ExtendedFormEntry>>(() => {
    if (mode === 'edit' && initialData) {
      return buildInitialEntries(
        initialData,
        parentChain,
        childChain,
        initialConeLength,
      )
    }
    return [makeNewEntry(null, initialConeLength)]
  })

  useEffect(() => {
    if (mode !== 'edit' || !initialData) return

    const nextEntries = buildInitialEntries(
      initialData,
      parentChain,
      childChain,
      initialConeLength,
    )
    setEntries((prev) => {
      // Cek sederhana agar tidak infinite loop
      if (
        prev.length === nextEntries.length &&
        prev[0]?.constructionId === nextEntries[0]?.constructionId &&
        prev[0]?.formValues.fabricSpecId ===
          nextEntries[0]?.formValues.fabricSpecId
      ) {
        return prev
      }
      return nextEntries
    })
  }, [mode, initialData, parentChain, childChain, initialConeLength])

  const [showDraft, setShowDraft] = useState(false)
  const [pendingDraft, setPendingDraft] =
    useState<Array<FabricConstructionFormEntry> | null>(null)

  const { saveDraft, clearDraft } = useConstructionDraft({
    onDraftFound: (draft) => {
      if (mode === 'create') {
        setPendingDraft(draft.entries)
        setShowDraft(true)
      }
    },
  })

  useEffect(() => {
    if (mode !== 'create') return
    if (entries.length > 0) {
      saveDraft(entries)
    }
  }, [entries, mode, saveDraft])

  const restoreDraft = useCallback(() => {
    if (pendingDraft) {
      setEntries(pendingDraft)
    }
    setShowDraft(false)
    setPendingDraft(null)
  }, [pendingDraft])

  const dismissDraft = useCallback(() => {
    clearDraft()
    setShowDraft(false)
    setPendingDraft(null)
  }, [clearDraft])

  const updateEntry = useCallback(
    (index: number, values: Partial<FabricConstructionFormValues>) => {
      setEntries((prev) => {
        // if (
        //   index > 0 &&
        //   values.coneLength !== undefined &&
        //   values.coneLength !== prev[index].formValues.coneLength
        // ) {
        //   console.warn(
        //     'coneLength kain',
        //     index,
        //     'ditimpa dari form lokal',
        //     values.coneLength,
        //   )
        // }

        const next = [...prev]

        // coneLength kain ke-2 dst dimiliki parent (hasil cascade sisa kain
        // sebelumnya). Jangan terima nilai dari form lokal karena bisa basi.
        const { coneLength: incomingConeLength, ...rest } = values
        const ownsConeLength = index === 0
        const nextValues = ownsConeLength ? values : rest

        next[index] = {
          ...next[index],
          formValues: { ...next[index].formValues, ...nextValues },
          effectiveConeLength: ownsConeLength
            ? (incomingConeLength ?? next[index].effectiveConeLength)
            : next[index].effectiveConeLength,
        }

        if (
          next.length > 1 &&
          values.creelCount !== undefined &&
          values.creelCount !== prev[index].formValues.creelCount
        ) {
          const isAllMoTs = next.every(
            (e) => e.formValues.warpingMachine === 'MO_TS',
          )
          if (isAllMoTs) {
            for (let i = 0; i < next.length; i++) {
              if (i !== index) {
                next[i] = {
                  ...next[i],
                  formValues: {
                    ...next[i].formValues,
                    creelCount: values.creelCount,
                  },
                }
              }
            }
          }
        }

        // Cascade sisa coneLength — HANYA ke entry berikutnya (index + 1).
        //
        // Kenapa tidak loop ke semua entry downstream sekaligus: totalLength
        // pada next[index+1], next[index+2], dst BELUM ter-recalculate di sini
        // — itu baru terjadi belakangan di dalam CutMarkCalculator milik
        // masing-masing entry (lewat efek terpisah + onUpdate). Kalau di-loop
        // langsung, calculateRemainder(next[i - 1]) untuk i >= index + 2 akan
        // memakai totalLength yang masih basi/lama, sehingga coneLength entry
        // ke-3 dst bisa salah — terutama kalau entry sebelumnya baru saja
        // kehabisan cone (coneLength turun ke 0).
        //
        // Dengan hanya mencascade satu langkah, next[index] di sini sudah
        // pasti fresh (baru saja di-merge di atas). Entry (index+1) akan
        // menerima coneLength baru, form lokalnya sinkron, CutMarkCalculator-
        // nya menghitung ulang totalLength, lalu componentnya sendiri
        // memanggil onUpdate -> updateEntry(index+1, ...) lagi — yang pada
        // gilirannya akan mencascade ke (index+2) dengan totalLength yang
        // sudah benar. Rantai ini berjalan otomatis untuk entry-entry
        // selanjutnya tanpa perlu di-loop manual di sini.
        if (index + 1 < next.length) {
          const parentRemainder = calculateRemainder(next[index])
          next[index + 1] = {
            ...next[index + 1],
            effectiveConeLength: parentRemainder,
            formValues: {
              ...next[index + 1].formValues,
              coneLength: parentRemainder,
            },
          }
        }

        return next
      })
    },
    [],
  )

  const addEntry = useCallback(() => {
    setEntries((prev) => {
      const lastEntry = prev[prev.length - 1]
      if (!canAddChild(lastEntry)) return prev
      return [...prev, makeNewEntry(lastEntry, initialConeLength)]
    })
  }, [initialConeLength])

  const removeEntry = useCallback((index: number) => {
    if (index === 0) return
    setEntries((prev) => prev.slice(0, index))
  }, [])
  const resetEntries = useCallback(() => {
    setEntries([makeNewEntry(null, initialConeLength)])
  }, [initialConeLength])

  const lastEntry = useMemo(() => entries[entries.length - 1], [entries])
  const canAddMore = useMemo(
    () => mode === 'create' && canAddChild(lastEntry),
    [mode, lastEntry],
  )

  const executeUpdate = useCallback(async () => {
    // Bulk Update menggunakan Promise.all untuk menyimpan SEMUA form yang ter-render
    await Promise.all(
      entries.map(async (entry) => {
        if (entry.dbId) {
          await updateMutation.mutateAsync({
            id: entry.dbId,
            ...entry.formValues,
            constructionId: entry.constructionId,
            coneLength: entry.effectiveConeLength,
          })
        }
      }),
    )
    clearDraft()
    navigate({ to: '/fabric-constructions' })
  }, [entries, updateMutation, clearDraft, navigate])

  const executeCreate = useCallback(async () => {
    if (entries.length === 1) {
      const entry = entries[0]
      await createMutation.mutateAsync({
        ...entry.formValues,
        constructionId: entry.constructionId,
        parentConstructionId: entry.parentConstructionId,
        coneLength: entry.formValues.coneLength,
      })
    } else {
      await createManyMutation.mutateAsync({
        entries: entries.map((entry) => ({
          ...entry.formValues,
          constructionId: entry.constructionId,
          parentConstructionId: entry.parentConstructionId,
          coneLength: entry.formValues.coneLength,
        })),
      })
    }
    clearDraft()
    navigate({ to: '/fabric-constructions' })
  }, [entries, createMutation, createManyMutation, clearDraft, navigate])

  const handleSubmit = useCallback(async () => {
    if (mode === 'edit') {
      await executeUpdate()
    } else {
      await executeCreate()
    }
  }, [mode, executeUpdate, executeCreate])

  return {
    entries,
    updateEntry,
    addEntry,
    removeEntry,
    resetEntries,
    canAddMore,
    handleSubmit,
    executeUpdate,
    needsConfirmation: false, // Dimatikan karena perubahan terlihat real-time di layar
    isPending,
    hasChildren: initialData?.hasChildren ?? false,
    effectedChildren: initialData?.effectedChildren ?? [],
    showDraft,
    restoreDraft,
    dismissDraft,
  }
}
