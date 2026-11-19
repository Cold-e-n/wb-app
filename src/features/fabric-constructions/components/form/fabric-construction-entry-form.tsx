import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '@tanstack/react-form'
import { CheckCircle2 } from 'lucide-react'

import { WarpingEntryForm } from './entry/warping-entry-form'
import { BeamingEntryForm } from './entry/beaming-entry-form'
import type {
  FabricConstructionFormEntry,
  FabricConstructionFormValues,
} from '@/types/FabricConstruction'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'
import type { CutmarkCombination, CutmarkItem } from '@/types/Cutmark'
import { useAppForm } from '@/hooks/use-app-form'

import {
  cn,
  fringeWidth,
  normalizeFabricLength,
  normalizeFabricWidth,
} from '@/lib/utils'
import { generateCutmarkCombinations, parseCutmarkChunks } from '@/lib/cutmark'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { FabricsCombobox } from '@/components/fabrics-combobox'
import { CutMarkCalculator } from '@/components/cutmark-calculator'

interface FabricConstructionFormEntryProps {
  entry: FabricConstructionFormEntry
  index?: number
  onUpdate: (values: FabricConstructionFormValues) => void
  isEditMode: boolean
  fabricSpecs: Array<FabricSpecWithRelation> | undefined
  isSingleEntry: boolean
  showSideBySide: boolean
  /** Jumlah section untuk kain ini dari rencana section parent (mode multi-kain).
   *  undefined selama rencana belum bisa dihitung. */
  sharedSectionCount?: number
  /** Berubah saat struktur multi-kain berubah (jumlah kain, spek, roll, mesin);
   *  dipakai untuk mereset flag manual section. */
  planStructureKey?: string
  /** ID spek kain ke-1, dipakai sebagai acuan default spek untuk kain ke-2 dst. */
  referenceSpecId?: string
}

export const FabricConstructionEntryForm = ({
  entry,
  index = 0,
  onUpdate,
  isEditMode,
  fabricSpecs,
  isSingleEntry,
  showSideBySide,
  sharedSectionCount,
  planStructureKey,
  referenceSpecId,
}: FabricConstructionFormEntryProps) => {
  const [selectedFabricId, setSelectedFabricId] = useState<string>(
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    entry.formValues.fabricId ?? '',
  )
  const [accordionValue, setAccordionValue] = useState<string>('')

  // State untuk Kontrol Manual & Reset Kanban
  const [selectedComboId, setSelectedComboId] = useState<string>('')
  const [isManualCombo, setIsManualCombo] = useState<boolean>(false)
  const [kanbanKey, setKanbanKey] = useState<number>(0)

  // Di mode edit, sectionCount dari DB harus dianggap "authoritative" sejak
  // awal — jangan biarkan CutMarkCalculator menimpanya dengan hasil hitung
  // ulang kapasitas maksimum hanya karena belum ada interaksi user.
  // Berupa state (bukan ref) supaya perubahan flag selalu memicu render ulang.
  const [isManualSectionCount, setIsManualSectionCount] =
    useState<boolean>(isEditMode)

  const form = useAppForm({
    defaultValues: entry.formValues,
  })

  const formValues = useStore(form.store, (state) => state.values)
  const {
    rollCount,
    fabricSpecId,
    spareEnds,
    sectionCount,
    creelCount,
    warpingMachine,
  } = formValues

  // Spare yang DIMINTA user (nilai awal 5 atau dari DB). Beda dengan
  // spareEnds di form yang berisi spare EFEKTIF hasil pembulatan coneCount.
  // Dibungkus objek supaya setiap commit (blur/Enter) selalu memicu efek,
  // walau angkanya sama dengan sebelumnya.
  const [spareRequest, setSpareRequest] = useState({ value: spareEnds })

  const lastUpdatedValuesRef = useRef(entry.formValues)
  const initialDbCutmarkRef = useRef(entry.formValues.cutmarkValue)
  const prevRollRef = useRef(rollCount)
  const prevSpecRef = useRef(fabricSpecId)
  // Track coneLength yang terakhir diterima dari parent untuk deteksi perubahan cascade
  const prevParentConeLengthRef = useRef<number>(
    entry.formValues.coneLength ?? 0,
  )
  const isMoTs = warpingMachine === 'MO_TS'

  // Reset flag manual hanya saat STRUKTUR berubah (jumlah kain, spek, roll,
  // mesin) — bukan saat panjang section berubah karena item test diedit.
  // Reset ditunda sampai rencana section tersedia (rencana baru ada setelah
  // semua kain punya sectionLength). Edit manual oleh user membatalkan reset
  // yang tertunda.
  const prevStructureRef = useRef(planStructureKey)
  const pendingPlanResetRef = useRef(false)
  useEffect(() => {
    if (prevStructureRef.current !== planStructureKey) {
      prevStructureRef.current = planStructureKey
      pendingPlanResetRef.current = true
    }
    if (
      pendingPlanResetRef.current &&
      sharedSectionCount !== undefined &&
      !isEditMode
    ) {
      pendingPlanResetRef.current = false
      setIsManualSectionCount(false)
    }
  }, [planStructureKey, sharedSectionCount, isEditMode])

  const handleSectionCountChange = () => {
    pendingPlanResetRef.current = false
    setIsManualSectionCount(true)
  }

  // Sinkronisasi dari Form Lokal ke Parent State
  useEffect(() => {
    if (
      JSON.stringify(formValues) !==
      JSON.stringify(lastUpdatedValuesRef.current)
    ) {
      lastUpdatedValuesRef.current = formValues
      onUpdate(formValues)
    }
  }, [formValues, onUpdate])

  // Update internal ref jika prop dari parent berubah
  useEffect(() => {
    lastUpdatedValuesRef.current = entry.formValues
  }, [entry.formValues])

  // Sinkronisasi dari Parent State ke Form Lokal
  useEffect(() => {
    if (entry.formValues.coneLength !== form.getFieldValue('coneLength')) {
      const newConeLength = entry.formValues.coneLength ?? 0
      const prevConeLength = prevParentConeLengthRef.current

      form.setFieldValue('coneLength', newConeLength)

      // Cone berubah dari kain sebelumnya: hitung ulang section hanya kalau
      // kain ini masih otomatis. Nilai manual dipertahankan dan dibatasi ke
      // kapasitas cone oleh CutMarkCalculator.
      if (newConeLength !== prevConeLength && !isManualSectionCount) {
        form.setFieldValue('sectionCount', 0)
      }

      prevParentConeLengthRef.current = newConeLength
    }
    if (entry.formValues.creelCount !== form.getFieldValue('creelCount')) {
      form.setFieldValue('creelCount', entry.formValues.creelCount)
    }
  }, [
    entry.formValues.coneLength,
    entry.formValues.creelCount,
    form,
    isManualSectionCount,
  ])

  const specsByFabric = useMemo(() => {
    if (!selectedFabricId || !fabricSpecs) return []
    return fabricSpecs.filter((spec) => spec.fabricId === selectedFabricId)
  }, [selectedFabricId, fabricSpecs])

  useEffect(() => {
    if (
      specsByFabric.length === 1 &&
      form.getFieldValue('fabricSpecId') !== specsByFabric[0].id
    ) {
      form.setFieldValue('fabricSpecId', specsByFabric[0].id)
    }
  }, [specsByFabric, form])

  const referenceSpec = useMemo(
    () =>
      referenceSpecId
        ? fabricSpecs?.find((s) => s.id === referenceSpecId)
        : undefined,
    [referenceSpecId, fabricSpecs],
  )

  // Kain ke-2 dst: default spek mengikuti kain ke-1.
  // Prioritas: warpYarn + weftYarn sama, lalu warpYarn sama, lalu biarkan kosong.
  useEffect(() => {
    if (isEditMode || index === 0 || !referenceSpec) return
    // Satu spek saja sudah ditangani efek di atas
    if (specsByFabric.length < 2) return

    // Jangan timpa pilihan yang masih valid untuk kain ini
    const current = form.getFieldValue('fabricSpecId')
    if (current && specsByFabric.some((s) => s.id === current)) return

    const refWarpId = referenceSpec.warpYarn.id
    const refWeftId = referenceSpec.weftYarn.id

    const match = refWarpId
      ? (specsByFabric.find(
          (s) => s.warpYarn.id === refWarpId && s.weftYarn.id === refWeftId,
        ) ?? specsByFabric.find((s) => s.warpYarn.id === refWarpId))
      : undefined

    const next = match?.id ?? ''
    if (current !== next) form.setFieldValue('fabricSpecId', next)
  }, [isEditMode, index, referenceSpec, specsByFabric, form])

  const allowedFabricIds = useMemo(() => {
    // Mode edit tidak difilter, supaya kain yang sudah tersimpan tidak hilang
    if (isEditMode || index === 0 || !referenceSpec || !fabricSpecs) {
      return undefined
    }

    const refWarpId = referenceSpec.warpYarn.id
    if (!refWarpId) return undefined

    const ids = new Set<string>()
    for (const spec of fabricSpecs) {
      if (spec.warpYarn.id === refWarpId) ids.add(spec.fabricId)
    }

    // Kain yang sedang dipilih tetap tampil, supaya tidak hilang dari combobox
    // kalau spek kain ke-1 diganti setelah kain ini dipilih
    if (selectedFabricId) ids.add(selectedFabricId)

    return ids
  }, [isEditMode, index, referenceSpec, fabricSpecs, selectedFabricId])

  const selectedSpec = useMemo(() => {
    if (!fabricSpecId || !specsByFabric) return undefined
    return specsByFabric.find((s) => s.id === fabricSpecId)
  }, [fabricSpecId, specsByFabric])

  const effectiveSpec = useMemo(() => {
    if (!selectedSpec) return undefined

    const snapshot = entry.formValues.specSnapshot
    const useSnapshot =
      isEditMode &&
      !!snapshot &&
      selectedSpec.id === entry.formValues.fabricSpecId

    if (!useSnapshot) {
      return selectedSpec
    }

    return {
      ...selectedSpec,
      cutmarkPerRoll: snapshot.cutmarkPerRoll,
      totalEnds: snapshot.totalEnds,
      reedWidth: snapshot.reedWidth,
      reedNo: snapshot.reedNo,
      fringe: snapshot.fringe,
      pickPerInch: snapshot.pickPerInch,
    }
  }, [
    selectedSpec,
    entry.formValues.specSnapshot,
    entry.formValues.fabricSpecId,
    isEditMode,
  ])

  const fringeVal = useMemo(() => {
    return effectiveSpec?.fringe && effectiveSpec.fringe !== 0
      ? effectiveSpec.fringe
      : 0
  }, [effectiveSpec])

  const isFormDisabled = useMemo(() => {
    if (isEditMode) return false
    return !selectedFabricId || !fabricSpecId
  }, [isEditMode, selectedFabricId, fabricSpecId])

  const combinations = useMemo<Array<CutmarkCombination>>(() => {
    if (!rollCount || !selectedSpec) return []

    const cutmarks = selectedSpec?.cutmarkPerRoll || []
    if (!cutmarks.length) return []
    return generateCutmarkCombinations(rollCount, cutmarks)
  }, [rollCount, selectedSpec])

  // Matcher otomatis untuk Mode Edit (Hanya berjalan sekali saat awal Load)
  useEffect(() => {
    if (
      isEditMode &&
      !isManualCombo &&
      initialDbCutmarkRef.current &&
      combinations.length > 0
    ) {
      const dbChunks = parseCutmarkChunks(initialDbCutmarkRef.current)
      const matched = combinations.find((combo) => {
        if (combo.chunks.length !== dbChunks.length) return false
        const sortedCombo = [...combo.chunks].sort(
          (a, b) => b.length - a.length,
        )
        const sortedDb = [...dbChunks].sort((a, b) => b.length - a.length)
        return sortedCombo.every(
          (c, i) =>
            c.length === sortedDb[i].length && c.count === sortedDb[i].count,
        )
      })
      if (matched) setSelectedComboId(matched.id)
    }
  }, [isEditMode, isManualCombo, combinations])

  // Detektor Pergantian Spek atau Roll Count oleh User
  useEffect(() => {
    if (
      prevRollRef.current !== rollCount ||
      prevSpecRef.current !== fabricSpecId
    ) {
      setSelectedComboId(combinations[0]?.id ?? '')
      setKanbanKey((k) => k + 1) // Reset Kanban secara paksa
      setIsManualSectionCount(false)

      if (isEditMode) {
        setIsManualCombo(true) // Putuskan sambungan dengan teks DB lama
      } else {
        setIsManualCombo(false)
      }
    }
    prevRollRef.current = rollCount
    prevSpecRef.current = fabricSpecId
  }, [rollCount, fabricSpecId, combinations, isEditMode])

  const initialRolls = useMemo(() => {
    // Mode Create ATAU User memilih opsi manual / mengubah jumlah roll
    if (!isEditMode || isManualCombo) {
      if (!rollCount || !selectedSpec) return []
      const cutmarks = selectedSpec?.cutmarkPerRoll || []

      if (!cutmarks.length) {
        return [
          {
            id: 'fallback-roll',
            roll: rollCount,
            length: 1,
            count: 1,
            type: 'roll' as const,
          },
        ]
      }

      const selected =
        combinations.find((c) => c.id === selectedComboId) ?? combinations[0]
      if (!selected) return []

      const result = [...selected.chunks]
      if (selected.remainderRolls > 0) {
        result.push({
          id: 'cutmark-remainder',
          roll: selected.remainderRolls,
          length: 1,
          count: 1,
          type: 'roll' as const,
        })
      }
      return result
    }

    // Mode Edit Awal (Menggunakan DB murni)
    if (isEditMode && initialDbCutmarkRef.current) {
      const cutmarks =
        (selectedSpec?.cutmarkPerRoll as unknown as Array<CutmarkItem>) || []
      const chunks = parseCutmarkChunks(initialDbCutmarkRef.current)

      if (!chunks.length) return []

      return chunks.map((chunk, i) => {
        const specItem = cutmarks.find((cm) => cm.length === chunk.length)
        return {
          id: specItem ? `cutmark-${specItem.roll}` : `cutmark-edit-${i}`,
          roll: specItem?.roll ?? 0,
          length: chunk.length,
          count: chunk.count,
          type: 'roll' as const,
        }
      })
    }

    return []
  }, [
    isEditMode,
    isManualCombo,
    rollCount,
    selectedSpec,
    combinations,
    selectedComboId,
  ])

  useEffect(() => {
    if (effectiveSpec) {
      const targetBeamWidth =
        fringeVal !== 0
          ? Math.round(
              (effectiveSpec.reedWidth +
                0.474 * 2 +
                fringeWidth({
                  fringe: fringeVal,
                  reedNo: effectiveSpec.reedNo,
                }) *
                  2) *
                25.4,
            )
          : Math.round(effectiveSpec.reedWidth * 25.4)

      const isInitialSpecInEditMode =
        isEditMode && effectiveSpec.id === entry.formValues.fabricSpecId

      if (!isInitialSpecInEditMode) {
        if (form.getFieldValue('beamWidth') !== targetBeamWidth) {
          form.setFieldValue('beamWidth', targetBeamWidth)
        }
      }
    }
  }, [
    effectiveSpec,
    form,
    isEditMode,
    entry.formValues.fabricSpecId,
    fringeVal,
  ])

  const skipInitialConeCalculationRef = useRef(isEditMode)
  useEffect(() => {
    if (!selectedSpec) return

    if (
      skipInitialConeCalculationRef.current &&
      isEditMode &&
      selectedSpec.id === entry.formValues.fabricSpecId
    ) {
      skipInitialConeCalculationRef.current = false
      return
    }

    const specTotalEnds = effectiveSpec?.totalEnds ?? selectedSpec.totalEnds
    const currentSectionCount = Math.max(Number(sectionCount || 1), 1)
    const currentCreelCount = creelCount ?? 1

    // Pakai spare yang DIMINTA user (bukan spareEnds efektif di form) supaya
    // tidak terjadi ratchet: spare efektif tidak dipakai lagi sebagai input.
    const rawCones = isMoTs
      ? (specTotalEnds + spareRequest.value + fringeVal) /
        currentSectionCount /
        currentCreelCount
      : (specTotalEnds + spareRequest.value + fringeVal) / currentSectionCount

    // coneCount selalu integer — bulatkan ke atas
    const targetConeCount = Math.ceil(rawCones)

    // Back-calculate spareEnds agar coneCount tepat integer
    const effectiveSpare = isMoTs
      ? targetConeCount * currentSectionCount * currentCreelCount -
        specTotalEnds -
        fringeVal
      : targetConeCount * currentSectionCount - specTotalEnds - fringeVal

    if (form.getFieldValue('coneCount') !== targetConeCount) {
      form.setFieldValue('coneCount', targetConeCount)
    }
    // Guard !== mencegah infinite loop — iterasi ke-2 sudah stable.
    if (form.getFieldValue('spareEnds') !== effectiveSpare) {
      form.setFieldValue('spareEnds', effectiveSpare)
    }

    const newTotalEnds = specTotalEnds + effectiveSpare + fringeVal
    if (form.getFieldValue('totalEnds') !== newTotalEnds) {
      form.setFieldValue('totalEnds', newTotalEnds)
    }
  }, [
    selectedSpec,
    effectiveSpec,
    spareRequest,
    sectionCount,
    form,
    fringeVal,
    creelCount,
    isMoTs,
    isEditMode,
    entry.formValues.fabricSpecId,
  ])

  const handleSpareCommit = (value: number) => {
    setSpareRequest({ value: Math.max(0, value) })
  }

  return (
    <div className="space-y-4">
      <CutMarkCalculator
        form={form}
        initialRolls={initialRolls}
        isManualSectionCount={isManualSectionCount}
        sharedSectionCount={sharedSectionCount}
      />

      {/* ID untuk konstruksi */}
      <form.Field name="constructionId">
        {(field) => <input type="hidden" value={field.state.value} />}
      </form.Field>

      <FieldGroup>
        <div className="flex items-end gap-4">
          <form.Field
            name="fabricId"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value.trim() === '') return 'Kain harus dipilih'
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid} className="flex-3">
                  <FieldLabel htmlFor={field.name}>Kain</FieldLabel>
                  <FabricsCombobox
                    fieldName={field.name}
                    value={selectedFabricId}
                    allowedFabricIds={allowedFabricIds}
                    onChange={(id) => {
                      setSelectedFabricId(id)
                      field.handleChange(id)
                    }}
                  />
                  {isInvalid && (
                    <FieldError>
                      {field.state.meta.errors.join(', ')}
                    </FieldError>
                  )}
                </Field>
              )
            }}
          </form.Field>

          <form.Field
            name="coneLength"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Panjang per cones harus lebih dari 0'
                }
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched &&
                field.state.meta.errors &&
                field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid} className="flex-2">
                  <FieldLabel htmlFor={field.name}>
                    Panjang per cones
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={field.name}
                        type="number"
                        min="1"
                        max="1000000"
                        value={field.state.value ?? 1}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 0 : Number(val))
                        }}
                        placeholder="Masukkan total panjang per cones"
                        className={cn(
                          'font-jetbrains-mono',
                          index > 0 && 'cursor-not-allowed text-primary',
                        )}
                        disabled={!selectedFabricId}
                        readOnly={index > 0}
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">m</span>
                      </InputGroupAddon>
                    </InputGroup>
                    {isInvalid && (
                      <FieldError>
                        {field.state.meta.errors.join(', ')}
                      </FieldError>
                    )}
                  </FieldContent>
                </Field>
              )
            }}
          </form.Field>

          <form.Field
            name="rollCount"
            validators={{
              onBlur: ({ value }) => {
                if (!value) return 'Jumlah Roll harus diisi'
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid} className="flex-1">
                  <FieldLabel htmlFor="rollCount">Roll</FieldLabel>
                  <Input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    min={1}
                    type="number"
                    disabled={!selectedFabricId}
                    onChange={(e) => {
                      const val = e.target.value
                      field.handleChange(val === '' ? 0 : Number(val))
                    }}
                    className="font-jetbrains-mono"
                  />
                </Field>
              )
            }}
          </form.Field>
        </div>

        {selectedFabricId ? (
          <form.Field
            name="fabricSpecId"
            validators={{
              onBlur: ({ value }) =>
                !value ? 'Spek kain harus dipilih' : undefined,
            }}
          >
            {(field) => {
              const specValue = specsByFabric.find(
                (s) => s.id === field.state.value,
              )
              const fabricWidth = normalizeFabricWidth(
                specValue?.fabric.name ?? '',
                specValue?.width ?? 1,
              )
              const fabricLength = normalizeFabricLength(
                specValue?.fabric.name ?? '',
                specValue?.length ?? 1,
              )

              // Spek terpilih selalu di urutan paling atas, sisanya tetap urutan asli
              const sortedSpecs = field.state.value
                ? [...specsByFabric].sort(
                    (a, b) =>
                      Number(b.id === field.state.value) -
                      Number(a.id === field.state.value),
                  )
                : specsByFabric

              return (
                <div className="space-y-3">
                  <Accordion
                    type="single"
                    collapsible
                    value={accordionValue}
                    onValueChange={setAccordionValue}
                    className="w-full border rounded-lg bg-background"
                  >
                    <AccordionItem value="spec-list" className="border-b-0">
                      <AccordionTrigger className="px-4 hover:no-underline py-3">
                        <div className="flex flex-col items-start text-left gap-0.5">
                          <span className="font-semibold">
                            {specValue
                              ? 'Spek Kain Terpilih'
                              : 'Pilih Spek Kain'}
                          </span>
                          {specValue ? (
                            <span className="text-sm text-primary font-jetbrains-mono bg-primary/10 px-2 py-0.5 rounded mt-1">
                              {fabricWidth} x {fabricLength}
                              {specValue.warpYarn.name
                                ? ` | Lusi: ${specValue.warpYarn.name} | Pakan: ${specValue.weftYarn.name}`
                                : ''}
                            </span>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              Klik untuk melihat
                            </span>
                          )}
                        </div>
                      </AccordionTrigger>

                      <AccordionContent className="px-4 pb-4 pt-3 border-t bg-muted/10">
                        <div className="space-y-3">
                          {/* List Compact dengan Scrollbar */}
                          <div className="max-h-60 overflow-y-auto space-y-2 pr-1 scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
                            {sortedSpecs.map((spec) => {
                              const isSelected = field.state.value === spec.id

                              return (
                                <div
                                  key={spec.id}
                                  onClick={() => {
                                    field.handleChange(spec.id)
                                    setTimeout(() => setAccordionValue(''), 250) // Auto close setelah pilih
                                  }}
                                  className={cn(
                                    'group flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-all active:scale-[0.99]',
                                    isSelected
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary/20'
                                      : 'bg-background hover:border-primary/50 hover:shadow-sm',
                                  )}
                                >
                                  <div className="flex flex-col gap-1.5">
                                    <span
                                      className={cn(
                                        'font-bold text-sm',
                                        isSelected
                                          ? 'text-primary'
                                          : 'text-foreground group-hover:text-primary',
                                      )}
                                    >
                                      {spec.width} mm x {spec.length} m
                                    </span>

                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                                      <span className="flex items-center gap-1">
                                        <span className="font-medium text-foreground/70">
                                          Lusi:
                                        </span>{' '}
                                        {spec.warpYarn.name || '-'}
                                      </span>
                                      <span className="w-1 h-1 rounded-full bg-border" />{' '}
                                      {/* Separator dot */}
                                      <span className="flex items-center gap-1">
                                        <span className="font-medium text-foreground/70">
                                          Pakan:
                                        </span>{' '}
                                        {spec.weftYarn.name || '-'}
                                      </span>
                                      <span className="w-1 h-1 rounded-full bg-border" />{' '}
                                      {/* Separator dot */}
                                      <span className="flex items-center gap-1">
                                        <span className="font-medium text-foreground/70">
                                          Sisir:
                                        </span>{' '}
                                        {spec.reedWidth
                                          ? `${spec.reedWidth}"`
                                          : '-'}
                                      </span>
                                      <span className="w-1 h-1 rounded-full bg-border" />{' '}
                                      {/* Separator dot */}
                                      <span className="flex items-center gap-1">
                                        <span className="font-medium text-foreground/70">
                                          Jumlah Helai Lusi:
                                        </span>{' '}
                                        {spec.totalEnds
                                          ? `${spec.totalEnds.toLocaleString('en-Us')} Helai`
                                          : '-'}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="shrink-0 ml-3">
                                    {isSelected ? (
                                      <CheckCircle2 className="h-5 w-5 text-primary animate-in zoom-in" />
                                    ) : (
                                      <div className="h-5 w-5 rounded-full border-2 border-muted-foreground/30 group-hover:border-primary/50 transition-colors" />
                                    )}
                                  </div>
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>

                  {field.state.meta.isTouched &&
                  field.state.meta.errors.length > 0 ? (
                    <span className="text-sm text-destructive">
                      {field.state.meta.errors.join(', ')}
                    </span>
                  ) : null}
                </div>
              )
            }}
          </form.Field>
        ) : null}

        {showSideBySide ? (
          <div className="grid lg:grid-cols-[2fr_3fr] gap-4">
            <WarpingEntryForm
              form={form}
              isFormDisabled={isFormDisabled}
              selectedSpec={selectedSpec as FabricSpecWithRelation}
              isSingleEntry={isSingleEntry}
              onSectionCountChange={handleSectionCountChange}
              onSpareCommit={handleSpareCommit}
            />

            <BeamingEntryForm
              form={form}
              isFormDisabled={isFormDisabled}
              initialRolls={initialRolls}
              selectedSpec={effectiveSpec}
              combinations={combinations}
              selectedComboId={selectedComboId}
              kanbanKey={kanbanKey}
              isSingleEntry={isSingleEntry}
              onComboSelect={(id) => {
                setSelectedComboId(id)
                setIsManualCombo(true)
                setKanbanKey((k) => k + 1) // Triger reset pada papan
              }}
            />
          </div>
        ) : (
          <Tabs defaultValue="warping">
            <TabsList>
              <TabsTrigger value="warping" className="w-full justify-start">
                Warping
              </TabsTrigger>
              <TabsTrigger value="beaming" className="w-full justify-start">
                Beaming
              </TabsTrigger>
            </TabsList>

            <div className="flex-1 min-w-0">
              <TabsContent
                value="warping"
                className="mt-0 data-[state=inactive]:hidden"
                forceMount
              >
                <WarpingEntryForm
                  form={form}
                  isFormDisabled={isFormDisabled}
                  selectedSpec={selectedSpec as FabricSpecWithRelation}
                  isSingleEntry={isSingleEntry}
                  onSectionCountChange={handleSectionCountChange}
                  onSpareCommit={handleSpareCommit}
                />
              </TabsContent>

              <TabsContent
                value="beaming"
                className="mt-0 data-[state=inactive]:hidden"
                forceMount
              >
                <BeamingEntryForm
                  form={form}
                  isFormDisabled={isFormDisabled}
                  initialRolls={initialRolls}
                  selectedSpec={effectiveSpec}
                  combinations={combinations}
                  selectedComboId={selectedComboId}
                  kanbanKey={kanbanKey}
                  isSingleEntry={isSingleEntry}
                  onComboSelect={(id) => {
                    setSelectedComboId(id)
                    setIsManualCombo(true)
                    setKanbanKey((k) => k + 1)
                  }}
                />
              </TabsContent>
            </div>
          </Tabs>
        )}
      </FieldGroup>
    </div>
  )
}
