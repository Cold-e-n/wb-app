import { useEffect, useRef } from 'react'
import { useStore } from '@tanstack/react-form'
import type {
  InstructionOrderFormEntry,
  InstructionOrderFormValues,
} from '@/types/InstructionOrder'
import { useAppForm } from '@/hooks/use-app-form'
import { getConeWeight } from '@/lib/utils'
import { parseCutmarkDetails } from '@/calculations/InstructionOrder'

import { instructionOrderFormSchema } from '@/types/InstructionOrder'

import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field'
import { DatePicker } from '@/components/ui/date-picker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Textarea } from '@/components/ui/textarea'
import { FabricConstructionsCombobox } from '@/components/fabric-constructions-combobox'
import { WeavingMachinesCombobox } from '@/components/weaving-machines/weaving-machines-combobox'

interface InstructionOrderEntryFormProps {
  entry: InstructionOrderFormEntry
  index?: number
  mode?: 'create' | 'edit'
  groupSize?: number
  /** True when this entry is part of a roll-split chain (single construction, creel=1) */
  isRollSplitChain?: boolean
  /**
   * Max rolls allowed for this entry in roll-split mode.
   * Computed by parent: budget (totalRoll - upstream sum) - downstreamCount.
   * Undefined = no constraint (creel>1 mode uses its own max logic).
   */
  rollSplitMaxRoll?: number
  /**
   * True saat jumlah entry (copy) > 1: jumlah roll dikunci sesuai construction
   * (readonly), hanya relevan untuk MO_TS karena field roll hanya tampil di sana.
   */
  isRollLocked?: boolean
  onUpdate: (values: InstructionOrderFormValues) => void
}

export const InstructionOrderEntryForm = ({
  entry,
  index = 0,
  mode = 'create',
  groupSize = 1,
  isRollSplitChain = false,
  rollSplitMaxRoll,
  isRollLocked = false,
  onUpdate,
}: InstructionOrderEntryFormProps) => {
  const form = useAppForm({
    defaultValues: entry.formValues,
    validators: {
      onChange: ({ value }) => {
        const result = instructionOrderFormSchema.safeParse(value)
        if (!result.success) return result.error.issues[0]?.message
        return undefined
      },
    },
  })

  const formValues = useStore(form.store, (state) => state.values)
  const lastUpdatedValuesRef = useRef(entry.formValues)

  const estimatedConeWeight = getConeWeight({
    coneLength: entry.construction.coneLength,
    yarnName: entry.construction.fabricSpec.warpYarn.name,
  })

  // Item stretching sesuai construction (mis. "35m + 40m" -> [35, 40]).
  // Multi-item hanya untuk MO_TS; di luar itu tetap 1 input stretching biasa.
  const constructionStretchingItems = parseCutmarkDetails(
    entry.construction.cutmarkValue,
  ).testStretchingItems
  const hasMultiStretchingItems =
    entry.construction.warpingMachine === 'MO_TS' &&
    constructionStretchingItems.length > 1

  // Sinkronisasi dari Form Lokal ke Parent State (entries array di hook)
  useEffect(() => {
    const isDifferent =
      formValues.fabricConstructionId !==
        lastUpdatedValuesRef.current.fabricConstructionId ||
      formValues.weavingMachineid !==
        lastUpdatedValuesRef.current.weavingMachineid ||
      formValues.wbNo !== lastUpdatedValuesRef.current.wbNo ||
      formValues.headerRemark !== lastUpdatedValuesRef.current.headerRemark ||
      formValues.warpingRemark !== lastUpdatedValuesRef.current.warpingRemark ||
      formValues.beamingRemark !== lastUpdatedValuesRef.current.beamingRemark ||
      formValues.instructionDate !==
        lastUpdatedValuesRef.current.instructionDate ||
      JSON.stringify(formValues.instructionContent) !==
        JSON.stringify(lastUpdatedValuesRef.current.instructionContent)

    if (isDifferent) {
      lastUpdatedValuesRef.current = formValues
      onUpdate(formValues)
    }
  }, [formValues, onUpdate])

  // Sinkronisasi dari Parent State ke Form Lokal — fabricConstructionId
  // bisa berubah dari luar (locked field yang di-broadcast dari
  // hook, lihat updateEntry's cascade), jadi perlu dipush ke form supaya
  // input yang disabled tetap nampilin value terbaru.
  useEffect(() => {
    let changed = false

    if (
      entry.formValues.fabricConstructionId !==
      form.getFieldValue('fabricConstructionId')
    ) {
      form.setFieldValue(
        'fabricConstructionId',
        entry.formValues.fabricConstructionId,
      )
      changed = true
    }

    if (entry.formValues.wbNo !== form.getFieldValue('wbNo')) {
      form.setFieldValue('wbNo', entry.formValues.wbNo)
      changed = true
    }

    if (
      entry.formValues.instructionDate !== form.getFieldValue('instructionDate')
    ) {
      form.setFieldValue('instructionDate', entry.formValues.instructionDate)
      changed = true
    }

    if (
      entry.formValues.instructionContent?.section !==
      form.getFieldValue('instructionContent.section')
    ) {
      form.setFieldValue(
        'instructionContent.section',
        entry.formValues.instructionContent?.section,
      )
      changed = true
    }
    if (
      entry.formValues.instructionContent?.sectionLength !==
      form.getFieldValue('instructionContent.sectionLength')
    ) {
      form.setFieldValue(
        'instructionContent.sectionLength',
        entry.formValues.instructionContent?.sectionLength,
      )
      changed = true
    }
    if (
      entry.formValues.instructionContent?.rollCount !==
      form.getFieldValue('instructionContent.rollCount')
    ) {
      form.setFieldValue(
        'instructionContent.rollCount',
        entry.formValues.instructionContent?.rollCount,
      )
      changed = true
    }

    if (
      JSON.stringify(entry.formValues.instructionContent?.cone) !==
      JSON.stringify(form.getFieldValue('instructionContent.cone'))
    ) {
      form.setFieldValue(
        'instructionContent.cone',
        entry.formValues.instructionContent?.cone,
      )
      changed = true
    }

    if (
      entry.formValues.instructionContent?.twistMachine !==
      form.getFieldValue('instructionContent.twistMachine')
    ) {
      form.setFieldValue(
        'instructionContent.twistMachine',
        entry.formValues.instructionContent?.twistMachine,
      )
      changed = true
    }
    if (
      entry.formValues.instructionContent?.coneSetting !==
      form.getFieldValue('instructionContent.coneSetting')
    ) {
      form.setFieldValue(
        'instructionContent.coneSetting',
        entry.formValues.instructionContent?.coneSetting,
      )
      changed = true
    }
    if (
      entry.formValues.instructionContent?.coneWeight !==
      form.getFieldValue('instructionContent.coneWeight')
    ) {
      form.setFieldValue(
        'instructionContent.coneWeight',
        entry.formValues.instructionContent?.coneWeight,
      )
      changed = true
    }
    if (
      entry.formValues.instructionContent?.spareEnds !==
      form.getFieldValue('instructionContent.spareEnds')
    ) {
      form.setFieldValue(
        'instructionContent.spareEnds',
        entry.formValues.instructionContent?.spareEnds,
      )
      changed = true
    }

    if (
      entry.formValues.instructionContent?.stretching !==
      form.getFieldValue('instructionContent.stretching')
    ) {
      form.setFieldValue(
        'instructionContent.stretching',
        entry.formValues.instructionContent?.stretching,
      )
      changed = true
    }

    if (
      JSON.stringify(entry.formValues.instructionContent?.stretchingItems) !==
      JSON.stringify(form.getFieldValue('instructionContent.stretchingItems'))
    ) {
      form.setFieldValue(
        'instructionContent.stretchingItems',
        entry.formValues.instructionContent?.stretchingItems,
      )
      changed = true
    }

    if (
      entry.formValues.instructionContent?.isStretchingManual !==
      form.getFieldValue('instructionContent.isStretchingManual')
    ) {
      form.setFieldValue(
        'instructionContent.isStretchingManual',
        entry.formValues.instructionContent?.isStretchingManual,
      )
      changed = true
    }

    if (
      entry.formValues.instructionContent?.cutmarkValue !==
      form.getFieldValue('instructionContent.cutmarkValue')
    ) {
      form.setFieldValue(
        'instructionContent.cutmarkValue',
        entry.formValues.instructionContent?.cutmarkValue,
      )
      changed = true
    }

    if (
      entry.formValues.warpingRemark !== form.getFieldValue('warpingRemark')
    ) {
      form.setFieldValue('warpingRemark', entry.formValues.warpingRemark)
      changed = true
    }

    if (
      entry.formValues.beamingRemark !== form.getFieldValue('beamingRemark')
    ) {
      form.setFieldValue('beamingRemark', entry.formValues.beamingRemark)
      changed = true
    }

    // Setelah push dari parent ke form, update ref supaya form→parent sync
    // (effect di atas) TIDAK fire balik dengan stale values yang bisa
    // overwrite cone yang sudah di-recalculate oleh reconcileEntries.
    if (changed) {
      lastUpdatedValuesRef.current = entry.formValues
    }
  }, [
    entry.formValues.fabricConstructionId,
    entry.formValues.wbNo,
    entry.formValues.warpingRemark,
    entry.formValues.beamingRemark,
    entry.formValues.instructionDate,
    entry.formValues.instructionContent?.section,
    entry.formValues.instructionContent?.sectionLength,
    entry.formValues.instructionContent?.rollCount,
    entry.formValues.instructionContent?.cone,
    entry.formValues.instructionContent?.twistMachine,
    entry.formValues.instructionContent?.coneSetting,
    entry.formValues.instructionContent?.coneWeight,
    entry.formValues.instructionContent?.spareEnds,
    entry.formValues.instructionContent?.stretching,
    JSON.stringify(entry.formValues.instructionContent?.stretchingItems),
    entry.formValues.instructionContent?.isStretchingManual,
    entry.formValues.instructionContent?.cutmarkValue,
    form,
  ])

  useEffect(() => {
    if (mode !== 'create') return

    const currentValue = form.getFieldValue('instructionContent.coneWeight')
    const shouldUseEstimate = currentValue === undefined || currentValue === 0

    if (shouldUseEstimate && estimatedConeWeight > 0) {
      form.setFieldValue('instructionContent.coneWeight', estimatedConeWeight)
    }
  }, [estimatedConeWeight, form, mode])

  const isMoTs = entry.construction.warpingMachine === 'MO_TS'
  const isBennKm = entry.construction.warpingMachine === 'BENN_KM'

  return (
    <div className="space-y-4">
      <FieldGroup>
        <div className="flex items-start gap-4">
          <form.Field
            name="fabricConstructionId"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value.trim() === '')
                  return 'Konstruksi harus dipilih'
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid} className="flex-2">
                  <FieldLabel htmlFor={field.name}>
                    Konstruksi Kain *
                  </FieldLabel>
                  <FieldContent>
                    <FabricConstructionsCombobox
                      fieldName={field.name}
                      value={field.state.value}
                      onChange={(val) => field.handleChange(val)}
                      disabled={index !== 0}
                    />
                    {field.state.meta.errors.length > 0 && (
                      <FieldError>
                        {field.state.meta.errors.join(', ')}
                      </FieldError>
                    )}
                  </FieldContent>
                </Field>
              )
            }}
          </form.Field>
        </div>

        <div className="flex items-start gap-4 pt-3">
          <FieldSet className="flex-1 border border-border rounded-xl p-5 pt-0 bg-card/50 shadow-sm">
            <FieldLegend className="px-5">General</FieldLegend>

            <FieldGroup>
              <form.Field name="wbNo">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor="wbNo">Nomor WB *</FieldLabel>
                    <FieldContent>
                      <Input
                        id="wbNo"
                        type="text"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Contoh: 0001 / 0001 A"
                      />
                      {field.state.meta.errors.length > 0 && (
                        <FieldError>
                          {field.state.meta.errors.join(', ')}
                        </FieldError>
                      )}
                    </FieldContent>
                  </Field>
                )}
              </form.Field>

              <form.Field name="weavingMachineid">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor={field.name}>
                      Mesin Weaving *
                    </FieldLabel>
                    <FieldContent>
                      <WeavingMachinesCombobox
                        value={field.state.value}
                        minWidthMm={entry.construction.beamWidth}
                        onChange={(value) => field.handleChange(value)}
                      />
                      {field.state.meta.errors.length > 0 && (
                        <FieldError>
                          {field.state.meta.errors.join(', ')}
                        </FieldError>
                      )}
                    </FieldContent>
                  </Field>
                )}
              </form.Field>

              {isMoTs && entry.construction.rollCount > 1 && (
                <form.Field name="instructionContent.rollCount">
                  {(field) => {
                    // Roll-split chain (creel=1): semua entry editable,
                    // max ditentukan parent agar tidak melebihi budget masing-masing.
                    // Creel >1: hanya entry pertama yang editable.
                    const isEditable =
                      !isRollLocked && (isRollSplitChain ? true : index === 0)

                    const maxRoll = isRollSplitChain
                      ? (rollSplitMaxRoll ?? entry.construction.rollCount)
                      : entry.construction.rollCount - (groupSize - 1)

                    const displayValue =
                      field.state.value == null || field.state.value === 0
                        ? entry.construction.rollCount
                        : field.state.value

                    return (
                      <Field>
                        <FieldLabel htmlFor={field.name}>
                          Jumlah Roll
                        </FieldLabel>
                        <FieldContent>
                          <Input
                            id={field.name}
                            type="number"
                            min={1}
                            max={isEditable ? maxRoll : undefined}
                            value={displayValue}
                            readOnly={!isEditable}
                            onBlur={field.handleBlur}
                            onChange={
                              isEditable
                                ? (e) =>
                                    field.handleChange(Number(e.target.value))
                                : undefined
                            }
                            className="font-jetbrains-mono text-primary"
                          />
                        </FieldContent>
                      </Field>
                    )
                  }}
                </form.Field>
              )}

              <form.Field name="instructionDate">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor={field.name}>
                      Tanggal/Bulan Instruksi *
                    </FieldLabel>
                    <FieldContent>
                      <DatePicker
                        id={field.name}
                        value={field.state.value ?? new Date()}
                        onChange={(date) => field.handleChange(date)}
                      />
                    </FieldContent>
                  </Field>
                )}
              </form.Field>

              <form.Field name="headerRemark">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor={field.name}>Note</FieldLabel>
                    <FieldContent>
                      <Textarea
                        id={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Contoh: Revised"
                      />
                    </FieldContent>
                  </Field>
                )}
              </form.Field>
            </FieldGroup>
          </FieldSet>

          <FieldSet className="flex-2 border border-border rounded-xl p-5 pt-0 bg-card/50 shadow-sm">
            <FieldLegend className="px-5">Warping & Beaming</FieldLegend>

            <FieldGroup>
              <div className="flex items-end gap-5">
                <form.Field name="instructionContent.twistMachine">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.errors.length > 0 &&
                      field.state.meta.isTouched &&
                      field.state.meta.errors

                    return (
                      <Field data-invalid={isInvalid}>
                        <FieldLabel htmlFor={field.name}>
                          Jenis Mesin Twisting
                        </FieldLabel>
                        <FieldContent>
                          <Input
                            id={field.name}
                            name={field.name}
                            value={field.state.value ?? undefined}
                            placeholder="VOLKMANN / MURATEC / COMPACT"
                            onChange={(e) => field.handleChange(e.target.value)}
                          />
                        </FieldContent>
                      </Field>
                    )
                  }}
                </form.Field>

                {entry.formValues.fabricConstructionId && isBennKm && (
                  <form.Field name="instructionContent.spareEnds">
                    {(field) => {
                      const isInvalid =
                        field.state.meta.errors.length > 0 &&
                        field.state.meta.isTouched &&
                        field.state.meta.errors

                      // Compute cone labels
                      const coneLabels: Array<number> = (() => {
                        // if (mode === 'edit') {
                        //   // In edit mode, use saved cone values from database
                        //   return entry.formValues.instructionContent?.cone ?? []
                        // }
                        // In create mode, compute from construction data
                        const coneCount = entry.construction.coneCount
                        const constSpareEnds = entry.construction.spareEnds
                        const formSpareEnds = field.state.value ?? 0
                        const diff = constSpareEnds - formSpareEnds

                        if (diff !== 0) {
                          return [coneCount, coneCount - diff]
                        }
                        return [coneCount]
                      })()

                      return (
                        <Field data-invalid={isInvalid} className="">
                          <FieldLabel htmlFor={field.name}>Spare</FieldLabel>
                          <FieldContent>
                            <div className="flex items-center gap-3">
                              <InputGroup>
                                <InputGroupInput
                                  id={field.name}
                                  type="number"
                                  min="0"
                                  value={field.state.value ?? 0}
                                  onBlur={field.handleBlur}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    field.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                  }}
                                  placeholder="Masukkan spare"
                                  className="font-jetbrains-mono"
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">Helai</span>
                                </InputGroupAddon>
                              </InputGroup>
                              {coneLabels.length > 0 && (
                                <div className="flex flex-col items-center gap-1.5 shrink-0">
                                  {coneLabels.map((cone, i) => (
                                    <span
                                      key={i}
                                      className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-semibold font-jetbrains-mono text-primary ring-1 ring-inset ring-primary/20"
                                    >
                                      {cone} cones
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>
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
                )}
              </div>

              {isMoTs && entry.construction.creelCount > 1 && (
                <div className="flex items-end gap-5">
                  <form.Field name="instructionContent.section">
                    {(field) => {
                      const isInvalid =
                        field.state.meta.errors.length > 0 &&
                        field.state.meta.isTouched &&
                        field.state.meta.errors

                      const displayValue =
                        field.state.value === 0
                          ? entry.construction.rollCount
                          : field.state.value

                      return (
                        <Field data-invalid={isInvalid} className="flex">
                          <FieldLabel htmlFor={field.name}>
                            Jumlah Beam
                          </FieldLabel>
                          <FieldContent>
                            <InputGroup>
                              <InputGroupInput
                                id={field.name}
                                type="number"
                                min="1"
                                value={displayValue}
                                onBlur={field.handleBlur}
                                onChange={(e) => {
                                  field.handleChange(Number(e.target.value))
                                }}
                                placeholder="Masukkan jumlah beam"
                                className="font-jetbrains-mono text-primary"
                                readOnly
                              />
                              <InputGroupAddon align="inline-end">
                                <span className="text-sm">beam</span>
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

                  <form.Field name="instructionContent.sectionLength">
                    {(field) => {
                      const isInvalid =
                        field.state.meta.errors.length > 0 &&
                        field.state.meta.isTouched &&
                        field.state.meta.errors

                      const displayValue =
                        field.state.value === 0
                          ? entry.construction.sectionLength
                          : field.state.value

                      return (
                        <Field data-invalid={isInvalid} className="flex">
                          <FieldLabel htmlFor={field.name}>
                            Panjang Benang
                          </FieldLabel>
                          <FieldContent>
                            <InputGroup>
                              <InputGroupInput
                                id={field.name}
                                type="number"
                                min="0"
                                value={displayValue}
                                onBlur={field.handleBlur}
                                onChange={(e) => {
                                  const val = e.target.value
                                  field.handleChange(
                                    val === '' ? 0 : Number(val),
                                  )
                                }}
                                placeholder="Masukkan panjang benang"
                                className="font-jetbrains-mono text-primary"
                                readOnly
                              />
                              <InputGroupAddon align="inline-end">
                                <span className="text-sm">meter</span>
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
                </div>
              )}

              <div className="flex items-end gap-5">
                <form.Field name="instructionContent.coneSetting">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.errors.length > 0 &&
                      field.state.meta.isTouched &&
                      field.state.meta.errors

                    return (
                      <Field data-invalid={isInvalid} className="flex">
                        <FieldLabel htmlFor={field.name}>
                          Panjang per Cone (Setting)
                        </FieldLabel>
                        <FieldContent>
                          <InputGroup>
                            <InputGroupInput
                              id={field.name}
                              type="number"
                              min="1"
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(e) => {
                                const val = e.target.value
                                field.handleChange(val === '' ? 1 : Number(val))
                              }}
                              placeholder="Masukkan jumlah cones"
                              className="font-jetbrains-mono"
                            />
                            <InputGroupAddon align="inline-end">
                              <span className="text-sm">meter</span>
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

                <form.Field name="instructionContent.coneWeight">
                  {(field) => {
                    const isInvalid =
                      field.state.meta.errors.length > 0 &&
                      field.state.meta.isTouched &&
                      field.state.meta.errors
                    const rawValue =
                      field.state.value === undefined || field.state.value === 0
                        ? estimatedConeWeight
                        : field.state.value
                    // Round to 2 decimal places max for display so we don't have extremely long decimals,
                    // but don't use toFixed(2) which forces trailing zeros and breaks typing (cursor jump).
                    const displayValue = Math.round(rawValue * 100) / 100

                    return (
                      <Field data-invalid={isInvalid} className="flex">
                        <FieldLabel htmlFor={field.name}>
                          Berat per Cone
                        </FieldLabel>
                        <FieldContent>
                          <InputGroup>
                            <InputGroupInput
                              id={field.name}
                              type="number"
                              min="0"
                              step="0.01"
                              value={displayValue}
                              onBlur={field.handleBlur}
                              onChange={(e) => {
                                const val = e.target.value
                                field.handleChange(val === '' ? 0 : Number(val))
                              }}
                              placeholder={
                                estimatedConeWeight > 0
                                  ? `${estimatedConeWeight.toFixed(2)}`
                                  : 'Masukkan jumlah cones'
                              }
                              className="font-jetbrains-mono"
                            />
                            <InputGroupAddon align="inline-end">
                              <span className="text-sm">Kg/C</span>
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
              </div>

              {entry.construction.cutmarkValue &&
                entry.construction.warpingMachine === 'MO_TS' && (
                  <div className="space-y-4 pt-3 pb-2 border-t border-border/70">
                    {/* Ubah ke flex-col agar Cutmark berada di atas secara penuh, atau gunakan items-start */}
                    <div className="flex flex-col gap-5">
                      {/* Cut Mark Formula Display Preview */}
                      <div className="w-full space-y-1.5">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Cutmark
                        </span>
                        <div className="bg-muted/40 border border-border/80 rounded-lg p-3 font-jetbrains-mono text-xs font-semibold text-primary select-all leading-relaxed break-all">
                          {form.getFieldValue(
                            'instructionContent.cutmarkValue',
                          ) ||
                            entry.formValues.instructionContent?.cutmarkValue ||
                            entry.construction.cutmarkValue ||
                            '-'}
                        </div>
                      </div>

                      {/* Stretching Section */}
                      {hasMultiStretchingItems ? (
                        <form.Field name="instructionContent.stretchingItems">
                          {(field) => {
                            const items =
                              field.state.value ??
                              entry.formValues.instructionContent
                                ?.stretchingItems ??
                              []
                            const isManual =
                              formValues.instructionContent
                                ?.isStretchingManual === true

                            return (
                              <div className="w-full space-y-3">
                                <div className="flex items-center justify-between gap-2">
                                  <FieldLabel className="text-sm font-semibold">
                                    Stretching (Akhir)
                                  </FieldLabel>
                                  {isManual && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="h-6 px-2 text-xs"
                                      onClick={() => {
                                        form.setFieldValue(
                                          'instructionContent.isStretchingManual',
                                          false,
                                        )
                                        field.handleChange(undefined)
                                      }}
                                    >
                                      Reset
                                    </Button>
                                  )}
                                </div>

                                {/* Perbaiki grid agar kartu item lebih leluasa dan tidak sempit */}
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                  {constructionStretchingItems.map(
                                    (orig, i) => (
                                      <Field
                                        key={i}
                                        className="bg-muted/20 border border-border/60 rounded-lg p-3 space-y-2"
                                      >
                                        <div className="flex items-center justify-center gap-2">
                                          <FieldLabel
                                            htmlFor={`stretching-item-${i}`}
                                            className="text-xs font-medium text-muted-foreground"
                                          >
                                            Item {i + 1}
                                          </FieldLabel>
                                          <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                            Konstruksi: {orig}m
                                          </span>
                                        </div>

                                        <FieldContent>
                                          <InputGroup>
                                            <InputGroupInput
                                              id={`stretching-item-${i}`}
                                              type="number"
                                              min="0"
                                              value={items[i] ?? ''}
                                              onBlur={field.handleBlur}
                                              onChange={(e) => {
                                                const val = e.target.value
                                                const next = [...items]
                                                next[i] =
                                                  val === '' ? 0 : Number(val)
                                                form.setFieldValue(
                                                  'instructionContent.isStretchingManual',
                                                  true,
                                                )
                                                field.handleChange(next)
                                              }}
                                              className="font-jetbrains-mono font-bold text-primary"
                                            />
                                            <InputGroupAddon align="inline-end">
                                              <span className="text-xs">m</span>
                                            </InputGroupAddon>
                                          </InputGroup>
                                        </FieldContent>
                                      </Field>
                                    ),
                                  )}
                                </div>
                              </div>
                            )
                          }}
                        </form.Field>
                      ) : (
                        <form.Field name="instructionContent.stretching">
                          {(field) => {
                            const displayVal =
                              field.state.value !== undefined
                                ? field.state.value
                                : (entry.formValues.instructionContent
                                    ?.stretching ?? '')

                            return (
                              <Field className="w-full sm:w-44 shrink-0 space-y-1.5">
                                <FieldLabel htmlFor={field.name}>
                                  Stretching (Akhir)
                                </FieldLabel>
                                <FieldContent>
                                  <InputGroup>
                                    <InputGroupInput
                                      id={field.name}
                                      type="number"
                                      min="0"
                                      value={displayVal}
                                      onBlur={field.handleBlur}
                                      onChange={(e) => {
                                        const val = e.target.value
                                        if (val === '') {
                                          form.setFieldValue(
                                            'instructionContent.isStretchingManual',
                                            false,
                                          )
                                          field.handleChange(undefined)
                                        } else {
                                          form.setFieldValue(
                                            'instructionContent.isStretchingManual',
                                            true,
                                          )
                                          field.handleChange(Number(val))
                                        }
                                      }}
                                      className="font-jetbrains-mono font-bold text-primary"
                                    />
                                    <InputGroupAddon align="inline-end">
                                      <span className="text-sm">m</span>
                                    </InputGroupAddon>
                                  </InputGroup>
                                </FieldContent>
                              </Field>
                            )
                          }}
                        </form.Field>
                      )}
                    </div>
                  </div>
                )}

              <form.Field name="warpingRemark">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor={field.name}>Note Warping</FieldLabel>
                    <FieldContent>
                      <Textarea
                        id={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Contoh: PIRINGAN KECIL"
                      />
                    </FieldContent>
                  </Field>
                )}
              </form.Field>

              <form.Field name="beamingRemark">
                {(field) => (
                  <Field data-invalid={field.state.meta.errors.length > 0}>
                    <FieldLabel htmlFor={field.name}>Note Beaming</FieldLabel>
                    <FieldContent>
                      <Textarea
                        id={field.name}
                        value={field.state.value}
                        onChange={(e) => field.handleChange(e.target.value)}
                        placeholder="Contoh: 20m + 50m untuk TEST STRETCHING"
                      />
                    </FieldContent>
                  </Field>
                )}
              </form.Field>
            </FieldGroup>
          </FieldSet>
        </div>
      </FieldGroup>
    </div>
  )
}
