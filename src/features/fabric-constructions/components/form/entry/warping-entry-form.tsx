import { useStore } from '@tanstack/react-form'
import type { FabricConstructionFormValues } from '@/types/FabricConstruction'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'
import { withForm } from '@/hooks/use-app-form'
import { calculateWarpYarnBales } from '@/calculations/InstructionOrder'
import { calculateMaxBeamingLoss, calculateTotalLength } from '@/lib/cutmark'
import { cn, getInvertNeYarn } from '@/lib/utils'

import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
} from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const WarpingEntryForm = withForm({
  defaultValues: {} as FabricConstructionFormValues,
  props: {} as {
    isFormDisabled: boolean
    selectedSpec: FabricSpecWithRelation
    onSectionCountChange?: () => void
    onSpareCommit?: (value: number) => void
    isSingleEntry?: boolean
  },
  render: ({
    form,
    isFormDisabled,
    selectedSpec,
    onSectionCountChange,
    onSpareCommit,
    isSingleEntry,
  }) => {
    const {
      warpingMachine,
      coneCount,
      coneLength,
      sectionCount,
      cutMarkSequence,
      beamWidth,
      totalLength,
      beamingLoss,
      totalEnds,
      sectionLength,
    } = useStore(form.store, (state) => state.values)

    const yarn = selectedSpec ? selectedSpec.warpYarn.name : ''
    const invertedNe = getInvertNeYarn(yarn)

    // Batas maksimum beamingLoss supaya totalLength tidak melebihi coneLength
    const rawLength = calculateTotalLength(cutMarkSequence ?? [])
    const referenceSectionCount =
      sectionCount && sectionCount > 0 ? sectionCount : 1
    const maxBeamingLoss = calculateMaxBeamingLoss(
      coneLength,
      rawLength,
      referenceSectionCount,
    )

    const sectionWidth =
      sectionCount > 0 ? (beamWidth / sectionCount).toFixed(2) : '0.00'
    const effectiveBeamingLoss =
      warpingMachine === 'BENN_KM' ? 0 : (beamingLoss ?? 0)
    const warpCapacity =
      coneCount *
      (rawLength + effectiveBeamingLoss) *
      0.0006 *
      (invertedNe ?? 1)
    const beamCapacity =
      selectedSpec && beamWidth > 0
        ? ((totalEnds ?? 1) * sectionLength * 0.0006 * (invertedNe ?? 1)) /
          (beamWidth / 25.4)
        : 0

    const remainder = (coneLength || 0) - (totalLength || 0)
    const warpYarnRequirement = calculateWarpYarnBales(
      rawLength,
      sectionCount * coneCount,
      yarn,
    )

    return (
      <FieldSet
        className={cn(
          'border border-border rounded-xl p-5 bg-card/50 shadow-sm',
          isSingleEntry && 'pt-0',
        )}
        disabled={isFormDisabled}
      >
        {isSingleEntry && <FieldLegend className="px-5">Warping</FieldLegend>}
        <FieldGroup>
          {/* Mesin Warping Tabs */}
          <form.Field name="warpingMachine">
            {(field) => (
              <Field>
                <Tabs
                  value={field.state.value}
                  onValueChange={(value) => {
                    field.handleChange(value)

                    const testTying = value === 'BENN_KM' ? 10 : 7
                    const currentStretching =
                      form.getFieldValue('testStretching')
                    const isStillDefault =
                      currentStretching?.length === 1 &&
                      currentStretching[0] === 35
                    if (isStillDefault) {
                      form.setFieldValue('testStretching', [35])
                    }

                    if (value === 'BENN_KM') {
                      form.setFieldValue('beamingLoss', 0)
                    }

                    form.setFieldValue('testTying', testTying)
                    form.validateField('sectionCount', 'change')
                  }}
                >
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger
                      value="BENN_KM"
                      className="data-active:bg-primary! data-active:text-primary-foreground! text-muted-foreground hover:text-foreground not-data-active:hover:bg-muted transition-colors duration-300 hover:border dark:data-active:border-transparent!"
                    >
                      BENN / KARL
                    </TabsTrigger>
                    <TabsTrigger
                      value="MO_TS"
                      className="data-active:bg-primary! data-active:text-primary-foreground! text-muted-foreground hover:text-foreground not-data-active:hover:bg-muted transition-colors duration-300 hover:border dark:data-active:border-transparent!"
                    >
                      MO / TSUDAKOMA
                    </TabsTrigger>
                  </TabsList>

                  <div
                    className={cn(
                      'grid grid-cols-2 gap-4 mt-2 items-end',
                      isSingleEntry && 'grid-cols-3',
                    )}
                  >
                    {/* Jumlah cones */}
                    <form.Field
                      name="coneCount"
                      validators={{
                        onBlur: ({ value }) => {
                          if (!value || value <= 0) {
                            return 'Jumlah cones harus lebih dari 0'
                          }
                          return undefined
                        },
                      }}
                    >
                      {(subField) => {
                        const isInvalid =
                          subField.state.meta.isTouched &&
                          subField.state.meta.errors &&
                          subField.state.meta.errors.length > 0

                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={subField.name}>
                              Jumlah Cones
                            </FieldLabel>
                            <FieldContent>
                              <InputGroup>
                                <InputGroupInput
                                  id={subField.name}
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={subField.state.value}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    subField.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                  }}
                                  placeholder="Masukkan jumlah cones"
                                  className="font-jetbrains-mono text-primary cursor-not-allowed"
                                  readOnly
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">cones</span>
                                </InputGroupAddon>
                              </InputGroup>
                              {isInvalid && (
                                <FieldError>
                                  {subField.state.meta.errors.join(', ')}
                                </FieldError>
                              )}
                            </FieldContent>
                          </Field>
                        )
                      }}
                    </form.Field>

                    {/* Jumlah Section / Beam */}
                    <form.Field
                      name="sectionCount"
                      validators={{
                        onBlur: ({ value }) => {
                          if (!value || value <= 0) {
                            return 'Jumlah section / beam harus lebih dari 0'
                          }
                          return undefined
                        },
                        onChange: ({ value }) => {
                          const currentMachine =
                            form.getFieldValue('warpingMachine')
                          const max = currentMachine === 'BENN_KM' ? 40 : 15
                          if (value > max) {
                            return `Maksimal ${max} ${currentMachine === 'BENN_KM' ? 'section' : 'beam'}`
                          }
                          return undefined
                        },
                      }}
                    >
                      {(subField) => {
                        const isInvalid =
                          subField.state.meta.isTouched &&
                          subField.state.meta.errors &&
                          subField.state.meta.errors.length > 0

                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={subField.name}>
                              Jumlah{' '}
                              {warpingMachine === 'BENN_KM'
                                ? 'Section'
                                : 'Beam'}
                            </FieldLabel>
                            <FieldContent>
                              <InputGroup>
                                <InputGroupInput
                                  id={subField.name}
                                  type="number"
                                  min="1"
                                  max="10000"
                                  value={subField.state.value}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    subField.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                    onSectionCountChange?.()
                                  }}
                                  placeholder="Masukkan jumlah section / beam"
                                  className={cn(
                                    'font-jetbrains-mono',
                                    !isSingleEntry && 'no-spinner',
                                  )}
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">
                                    {warpingMachine === 'BENN_KM'
                                      ? 'section'
                                      : 'beam'}
                                  </span>
                                </InputGroupAddon>
                              </InputGroup>
                              {isInvalid && (
                                <FieldError>
                                  {subField.state.meta.errors.join(', ')}
                                </FieldError>
                              )}
                            </FieldContent>
                          </Field>
                        )
                      }}
                    </form.Field>

                    {/* Panjang Benang */}
                    <form.Field
                      name="sectionLength"
                      validators={{
                        onBlur: ({ value }) => {
                          if (!value || value <= 0) {
                            return 'Panjang benang harus lebih dari 0'
                          }
                          return undefined
                        },
                      }}
                    >
                      {(subField) => {
                        const isInvalid =
                          subField.state.meta.isTouched &&
                          subField.state.meta.errors &&
                          subField.state.meta.errors.length > 0

                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={subField.name}>
                              Panjang Benang
                            </FieldLabel>
                            <FieldContent>
                              <InputGroup>
                                <InputGroupInput
                                  id={subField.name}
                                  type="number"
                                  min="1"
                                  max="10000"
                                  value={subField.state.value}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    subField.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                  }}
                                  placeholder="Masukkan panjang benang"
                                  className="font-jetbrains-mono text-primary cursor-not-allowed"
                                  readOnly
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">m</span>
                                </InputGroupAddon>
                              </InputGroup>
                              {isInvalid && (
                                <FieldError>
                                  {subField.state.meta.errors.join(', ')}
                                </FieldError>
                              )}
                            </FieldContent>
                          </Field>
                        )
                      }}
                    </form.Field>

                    <form.Field
                      name="spareEnds"
                      validators={{
                        onBlur: ({ value }) => {
                          if (
                            value === undefined ||
                            value === null ||
                            value < 0
                          ) {
                            return 'Spare tidak boleh kurang dari 0'
                          }
                          return undefined
                        },
                      }}
                    >
                      {(subField) => {
                        const isInvalid =
                          subField.state.meta.isTouched &&
                          subField.state.meta.errors &&
                          subField.state.meta.errors.length > 0

                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={subField.name}>
                              Spare
                            </FieldLabel>
                            <FieldContent>
                              <InputGroup>
                                <InputGroupInput
                                  id={subField.name}
                                  type="number"
                                  min="0"
                                  max="10000"
                                  value={subField.state.value}
                                  onBlur={() => {
                                    subField.handleBlur()
                                    onSpareCommit?.(subField.state.value)
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      onSpareCommit?.(subField.state.value)
                                    }
                                  }}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    subField.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                  }}
                                  placeholder="Masukkan jumlah spare"
                                  className="font-jetbrains-mono"
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">Helai</span>
                                </InputGroupAddon>
                              </InputGroup>
                              {isInvalid && (
                                <FieldError>
                                  {subField.state.meta.errors.join(', ')}
                                </FieldError>
                              )}
                            </FieldContent>
                          </Field>
                        )
                      }}
                    </form.Field>

                    {/* Beaming Loss */}
                    {warpingMachine === 'MO_TS' && (
                      <form.Field
                        name="beamingLoss"
                        validators={{
                          onBlur: ({ value }) => {
                            if (!value || value <= 0) {
                              return 'Loss Beaming harus lebih dari 0'
                            }
                            if (maxBeamingLoss > 0 && value > maxBeamingLoss) {
                              return `Loss Beaming maksimal ${maxBeamingLoss}m (total panjang tidak boleh melebihi panjang benang)`
                            }
                            return undefined
                          },
                        }}
                      >
                        {(subField) => {
                          const isInvalid =
                            subField.state.meta.isTouched &&
                            subField.state.meta.errors &&
                            subField.state.meta.errors.length > 0

                          const isAtLimit =
                            maxBeamingLoss > 0 &&
                            (subField.state.value ?? 0) >= maxBeamingLoss

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={subField.name}>
                                Loss Beaming
                                {maxBeamingLoss < 50 && (
                                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                    (maks.{' '}
                                    {maxBeamingLoss.toLocaleString('id-ID')}m)
                                  </span>
                                )}
                              </FieldLabel>
                              <FieldContent>
                                <InputGroup>
                                  <InputGroupInput
                                    id={subField.name}
                                    name={subField.name}
                                    value={
                                      subField.state.value === undefined ||
                                      subField.state.value === null
                                        ? ''
                                        : subField.state.value
                                    }
                                    type="number"
                                    min={1}
                                    max={maxBeamingLoss}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      if (val === '') {
                                        // Allow empty input so user can delete freely
                                        subField.handleChange(undefined as any)
                                        return
                                      }

                                      let numVal = Number(val)
                                      if (isNaN(numVal) || numVal < 0) {
                                        numVal = 0
                                      }

                                      subField.handleChange(numVal)
                                    }}
                                    className={
                                      isAtLimit
                                        ? 'font-jetbrains-mono text-amber-500 focus-visible:ring-amber-500'
                                        : 'font-jetbrains-mono'
                                    }
                                  />
                                  <InputGroupAddon align="inline-end">
                                    <span className="text-sm">m</span>
                                  </InputGroupAddon>
                                </InputGroup>
                                {isInvalid ? (
                                  <FieldError>
                                    {subField.state.meta.errors.join(', ')}
                                  </FieldError>
                                ) : isAtLimit ? (
                                  <span className="text-xs text-amber-500">
                                    Sudah mencapai batas maksimum
                                  </span>
                                ) : null}
                              </FieldContent>
                            </Field>
                          )
                        }}
                      </form.Field>
                    )}

                    {/* Jumlah Creel */}
                    {warpingMachine === 'MO_TS' && (
                      <form.Field name="creelCount">
                        {(subField) => {
                          const isInvalid =
                            subField.state.meta.isTouched &&
                            subField.state.meta.errors &&
                            subField.state.meta.errors.length > 0

                          return (
                            <Field data-invalid={isInvalid}>
                              <FieldLabel htmlFor={subField.name}>
                                Jumlah Creel
                              </FieldLabel>
                              <FieldContent>
                                <InputGroup>
                                  <InputGroupInput
                                    id={subField.name}
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={subField.state.value}
                                    onBlur={subField.handleBlur}
                                    onChange={(e) => {
                                      const val = e.target.value
                                      subField.handleChange(
                                        val === '' ? 1 : Number(val),
                                      )
                                    }}
                                    placeholder="Masukkan jumlah creel"
                                  />
                                  <InputGroupAddon align="inline-end">
                                    <span className="text-sm">creel</span>
                                  </InputGroupAddon>
                                </InputGroup>

                                {isInvalid && (
                                  <FieldError>
                                    {subField.state.meta.errors.join(', ')}
                                  </FieldError>
                                )}
                              </FieldContent>
                            </Field>
                          )
                        }}
                      </form.Field>
                    )}
                  </div>

                  <FieldSeparator className="my-2" />

                  <div
                    className={cn(
                      'grid grid-cols-2 gap-4 items-end',
                      isSingleEntry && 'grid-cols-3',
                    )}
                  >
                    {/* Total panjang yang terpakai */}
                    <form.Field
                      name="totalLength"
                      validators={{
                        onBlur: ({ value }) => {
                          if (!value || value <= 0) {
                            return 'Total panjang yang terpakai harus lebih dari 0'
                          }
                          return undefined
                        },
                      }}
                    >
                      {(subField) => {
                        const isInvalid =
                          subField.state.meta.isTouched &&
                          subField.state.meta.errors &&
                          subField.state.meta.errors.length > 0

                        return (
                          <Field data-invalid={isInvalid}>
                            <FieldLabel htmlFor={subField.name}>
                              Total Panjang Yang Terpakai
                            </FieldLabel>
                            <FieldContent>
                              <InputGroup>
                                <InputGroupInput
                                  id={subField.name}
                                  type="number"
                                  min="1"
                                  max="1000000"
                                  value={subField.state.value}
                                  onBlur={subField.handleBlur}
                                  onChange={(e) => {
                                    const val = e.target.value
                                    subField.handleChange(
                                      val === '' ? 0 : Number(val),
                                    )
                                  }}
                                  placeholder="Masukkan total panjang yang terpakai"
                                  className="bg-background font-jetbrains-mono text-primary cursor-not-allowed"
                                  readOnly
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-sm">m</span>
                                </InputGroupAddon>
                              </InputGroup>
                              {isInvalid && (
                                <FieldError>
                                  {subField.state.meta.errors.join(', ')}
                                </FieldError>
                              )}
                            </FieldContent>
                          </Field>
                        )
                      }}
                    </form.Field>

                    {isSingleEntry && (
                      <div className="rounded-lg space-y-3">
                        <FieldLabel>Sisa Panjang Benang</FieldLabel>
                        <div
                          className={cn(
                            'px-3 py-2 bg-background rounded-lg flex justify-between items-center font-jetbrains-mono text-sm',
                            remainder < 100
                              ? 'text-destructive'
                              : 'text-primary',
                          )}
                        >
                          <span>{remainder}</span>
                          <span>m</span>
                        </div>
                      </div>
                    )}

                    {/* Kapasitas Warp */}
                    {warpingMachine === 'MO_TS' && (
                      <div className="rounded-lg space-y-3">
                        <FieldLabel>Kapasitas Warp</FieldLabel>
                        <div className="px-3 py-2 bg-background rounded-lg flex items-center">
                          <span className="font-jetbrains-mono text-sm text-primary">
                            {warpCapacity != null
                              ? warpCapacity.toFixed(2)
                              : '-'}{' '}
                            KG
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Lebar per Section */}
                    {warpingMachine === 'BENN_KM' && (
                      <div className="rounded-lg space-y-3">
                        <FieldLabel>Lebar per Section</FieldLabel>
                        <div className="px-3 py-2 bg-background rounded-lg flex justify-between items-center font-jetbrains-mono text-sm text-primary">
                          <span>{sectionWidth}</span>
                          <span>mm</span>
                        </div>
                      </div>
                    )}

                    {/* Kapasitas Beam */}
                    <div className="rounded-lg space-y-3">
                      <FieldLabel>Kapasitas Beam</FieldLabel>
                      <div
                        className={cn(
                          'px-3 py-2 bg-background rounded-lg flex justify-between items-center font-jetbrains-mono text-sm',
                          beamCapacity > 10.2
                            ? 'text-destructive'
                            : 'text-primary',
                        )}
                      >
                        <span>{beamCapacity.toFixed(1)}</span>
                        <span>KG/inch</span>
                      </div>
                    </div>

                    {/* Kebutuhan Lusi */}
                    <div className="rounded-lg space-y-3">
                      <FieldLabel>Kebutuhan Lusi</FieldLabel>
                      <div className="px-3 py-2 bg-background rounded-lg flex justify-between items-center font-jetbrains-mono text-sm text-primary">
                        <span>{warpYarnRequirement.toFixed(2)}</span>
                        <span>Bale</span>
                      </div>
                    </div>
                  </div>
                </Tabs>
              </Field>
            )}
          </form.Field>
        </FieldGroup>
      </FieldSet>
    )
  },
})
