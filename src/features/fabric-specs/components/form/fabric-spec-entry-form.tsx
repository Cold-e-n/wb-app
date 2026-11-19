import { useEffect, useRef } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import { useQueryClient } from '@tanstack/react-query'
import { Equal, XIcon } from 'lucide-react'

import { getLatestFabricSpecQueryOptions } from '../../hooks/use-fabric-specs'
import type { FabricSpecFormValues } from '@/types/FabricSpec'
import type { FabricSpecFormEntry } from '../../hooks/use-fabric-specs-form'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
} from '@/components/ui/field'
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from '@/components/ui/input-group'
import { Input } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'

import { ColorsCombobox } from '@/components/colors-combobox'
import { ColorLayoutsCombobox } from '@/components/color-layouts-combobox'
import { FabricsCombobox } from '@/components/fabrics-combobox'
import { YarnCombobox } from '@/components/yarn-combobox'

import { cn } from '@/lib/utils'

interface FabricSpecEntryFormProps {
  entry: FabricSpecFormEntry
  index?: number
  onUpdate: (values: FabricSpecFormValues) => void
  isEditMode: boolean
  colorLayouts?: Array<any>
}

export const FabricSpecEntryForm = ({
  entry,
  index = 0,
  onUpdate,
  isEditMode,
  colorLayouts,
}: FabricSpecEntryFormProps) => {
  const queryClient = useQueryClient()
  const latestFabricIdRef = useRef<string>('')

  const form = useForm({
    defaultValues: entry.formValues,
  })

  const formValues = useStore(form.store, (state) => state.values)
  const lastUpdatedValuesRef = useRef(entry.formValues)

  // Sync to parent
  useEffect(() => {
    if (
      JSON.stringify(formValues) !==
      JSON.stringify(lastUpdatedValuesRef.current)
    ) {
      lastUpdatedValuesRef.current = formValues
      onUpdate(formValues)
    }
  }, [formValues, onUpdate])

  // Sync from parent (in case parent overrides something)
  useEffect(() => {
    lastUpdatedValuesRef.current = entry.formValues
  }, [entry.formValues])

  // Edit mode: getInitialEntries() selalu nebak colorInputType = 'manual'
  // karena gak punya akses ke daftar colorLayouts saat itu. Begitu
  // colorLayouts kepake di sini, cek ulang apakah colorId yang tersimpan
  // sebenarnya adalah id layout, lalu koreksi ke 'layout' kalau cocok.
  // Cuma jalan sekali (guarded oleh ref) biar gak nimpa toggle manual user berikutnya.
  const hasResolvedColorModeRef = useRef(false)

  useEffect(() => {
    if (!isEditMode || hasResolvedColorModeRef.current || !colorLayouts) return

    const hasColorLayout = form.getFieldValue('hasColorLayout')
    if (!hasColorLayout) {
      hasResolvedColorModeRef.current = true
      return
    }

    const colorId =
      form.getFieldValue('manualColorName') || form.getFieldValue('color')
    const isLayout = colorLayouts.some((l) => l.id === colorId)

    if (isLayout) {
      form.setFieldValue('colorInputType', 'layout')
      form.setFieldValue('color', colorId)
    }

    hasResolvedColorModeRef.current = true
  }, [isEditMode, colorLayouts, form])

  return (
    <div className="space-y-4">
      <FieldGroup className="gap-4">
        {/* Pilih Kain */}
        <form.Field
          name="fabricId"
          validators={{
            onBlur: ({ value }) => {
              if (!value || value.trim() === '') {
                return 'Kain harus dipilih'
              }
              return undefined
            },
          }}
        >
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Kain</FieldLabel>
                <FabricsCombobox
                  fieldName={field.name}
                  value={field.state.value}
                  onChange={async (value) => {
                    field.handleChange(value)
                    latestFabricIdRef.current = value

                    if (!isEditMode && value) {
                      try {
                        const latestSpec = await queryClient.fetchQuery(
                          getLatestFabricSpecQueryOptions(value),
                        )

                        if (latestFabricIdRef.current !== value) return

                        if (latestSpec) {
                          form.setFieldValue('width', latestSpec.width)
                          form.setFieldValue('length', latestSpec.length)
                          form.setFieldValue(
                            'warpYarnId',
                            latestSpec.warpYarnId,
                          )
                          form.setFieldValue(
                            'weftYarnId',
                            latestSpec.weftYarnId,
                          )
                          form.setFieldValue('totalEnds', latestSpec.totalEnds)
                          form.setFieldValue('reedWidth', latestSpec.reedWidth)
                          form.setFieldValue('reedNo', latestSpec.reedNo)
                          form.setFieldValue('fringe', latestSpec.fringe ?? 0)
                          form.setFieldValue(
                            'pickPerInch',
                            latestSpec.pickPerInch,
                          )
                          form.setFieldValue(
                            'cutmarkPerRoll',
                            latestSpec.cutmarkPerRoll as FabricSpecFormValues['cutmarkPerRoll'],
                          )

                          // Handle color parsing
                          const safeColor = latestSpec.color ?? '-'
                          const parts = safeColor.split(' ')
                          const colorId = parts[0]
                          const isLayout = colorLayouts?.some(
                            (l) => l.id === colorId,
                          )
                          const isNone = safeColor === '-' || !safeColor
                          const isManual = !isLayout && !isNone

                          form.setFieldValue('hasColorLayout', !isNone)
                          form.setFieldValue(
                            'colorInputType',
                            isLayout ? 'layout' : 'manual',
                          )
                          form.setFieldValue(
                            'colorDescription',
                            parts.slice(1).join(' '),
                          )

                          if (isLayout) {
                            form.setFieldValue('color', colorId)
                          } else if (isManual) {
                            form.setFieldValue('manualColorName', colorId)
                          }
                        }
                      } catch (error) {
                        console.error('Failed to auto-fill fabric spec:', error)
                      }
                    }
                  }}
                />
                {isInvalid && (
                  <FieldError>{field.state.meta.errors.join(', ')}</FieldError>
                )}
              </Field>
            )
          }}
        </form.Field>

        <div className="flex items-center gap-2">
          {/* Lebar */}
          <form.Field
            name="width"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Lebar harus lebih dari 0'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`${field.name}-${index}`}>
                    Lebar
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`${field.name}-${index}`}
                        type="number"
                        min="1"
                        max="10000"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 0 : Number(val))
                        }}
                        placeholder="Masukkan lebar"
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">mm</span>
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

          <div className="mt-8 flex items-center justify-center">
            <XIcon className="h-4 w-4 text-muted-foreground" />
          </div>

          {/* Panjang */}
          <form.Field
            name="length"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Panjang harus lebih dari 0'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`${field.name}-${index}`}>
                    Panjang
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`${field.name}-${index}`}
                        type="number"
                        min="1"
                        max="10000"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 0 : Number(val))
                        }}
                        placeholder="Masukkan panjang"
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

        <div className="grid grid-cols-2 gap-3">
          {/* Lusi */}
          <form.Field
            name="warpYarnId"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value.trim() === '') {
                  return 'Benang Lusi harus dipilih'
                }
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`${field.name}-${index}`}>
                    Lusi
                  </FieldLabel>
                  <YarnCombobox
                    fieldName={`${field.name}-${index}`}
                    value={field.state.value}
                    onChange={(value) => field.handleChange(value)}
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

          {/* Pakan */}
          <form.Field
            name="weftYarnId"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value.trim() === '') {
                  return 'Benang Pakan harus dipilih'
                }
                return undefined
              },
            }}
          >
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched && field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`${field.name}-${index}`}>
                    Pakan
                  </FieldLabel>
                  <YarnCombobox
                    fieldName={`${field.name}-${index}`}
                    value={field.state.value}
                    onChange={(value) => field.handleChange(value)}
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
        </div>

        {/* Cutmark */}
        <div className="space-y-3 rounded-lg border p-3">
          <form.Field name="cutmarkPerRoll">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched &&
                field.state.meta.errors &&
                field.state.meta.errors.length > 0

              return (
                <FieldSet className="gap-3">
                  <FieldLabel>Cutmark per Roll</FieldLabel>

                  <FieldGroup className="gap-2">
                    {field.state.value.map((_, i) => (
                      <div key={i} className="flex items-start gap-1.5">
                        {/* Input Jumlah Roll */}
                        <form.Field name={`cutmarkPerRoll[${i}].roll`}>
                          {(subField) => (
                            <Field className="flex-1">
                              <InputGroup>
                                <InputGroupInput
                                  type="number"
                                  value={subField.state.value}
                                  onChange={(e) =>
                                    subField.handleChange(
                                      Number(e.target.value),
                                    )
                                  }
                                  placeholder="Jumlah Roll"
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-xs">Roll</span>
                                </InputGroupAddon>
                              </InputGroup>
                            </Field>
                          )}
                        </form.Field>

                        <span className="mt-2 text-muted-foreground">
                          <Equal className="h-4 w-4" />
                        </span>

                        {/* Input Panjang per Roll */}
                        <form.Field name={`cutmarkPerRoll[${i}].length`}>
                          {(subField) => (
                            <Field className="flex-2">
                              <InputGroup>
                                <InputGroupInput
                                  type="number"
                                  value={subField.state.value}
                                  onChange={(e) =>
                                    subField.handleChange(
                                      Number(e.target.value),
                                    )
                                  }
                                  placeholder="Panjang"
                                />
                                <InputGroupAddon align="inline-end">
                                  <span className="text-xs">Meter</span>
                                </InputGroupAddon>

                                {/* Tombol Hapus */}
                                {field.state.value.length > 1 && (
                                  <InputGroupAddon align="inline-end">
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="sm"
                                      onClick={() => field.removeValue(i)}
                                    >
                                      <XIcon className="h-4 w-4" />
                                    </Button>
                                  </InputGroupAddon>
                                )}
                              </InputGroup>
                            </Field>
                          )}
                        </form.Field>
                      </div>
                    ))}

                    <Button
                      type="button"
                      variant="outline"
                      className="w-full"
                      disabled={field.state.value.length >= 5}
                      onClick={() => {
                        const currentValues = field.state.value

                        const firstItem = currentValues[0]
                        const lastItem = currentValues[currentValues.length - 1]

                        const nextRoll = (lastItem?.roll ?? 1) + 1
                        const nextLength = lastItem?.length + firstItem?.length

                        field.pushValue({
                          roll: nextRoll,
                          length: nextLength,
                        })
                      }}
                    >
                      Tambah Cutmark
                    </Button>
                  </FieldGroup>

                  <FieldDescription>
                    Jika panjang cutmark berbeda untuk tiap roll, klik tombol
                    "Tambah Cutmark" untuk menambahkan jumlah roll dan cutmark
                    yang sesuai.
                  </FieldDescription>

                  {isInvalid && (
                    <FieldError>
                      {field.state.meta.errors.join(', ')}
                    </FieldError>
                  )}
                </FieldSet>
              )
            }}
          </form.Field>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {/* Jumlah Helai Lusi */}
          <form.Field
            name="totalEnds"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Total helai lusi harus lebih dari 0'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`totalEnds-${index}`}>
                    Jumlah Helai Lusi
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`totalEnds-${index}`}
                        type="number"
                        min="1"
                        max="100000"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 1 : Number(val))
                        }}
                        placeholder="Masukkan jumlah helai"
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">Helai</span>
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

          {/* Pinggiran */}
          <form.Field name="fringe">
            {(field) => {
              const isInvalid =
                field.state.meta.isTouched &&
                field.state.meta.errors &&
                field.state.meta.errors.length > 0

              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`fringe-${index}`}>Pinggiran</FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`fringe-${index}`}
                        type="number"
                        min="0"
                        max="10000"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 0 : Number(val))
                        }}
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">Helai</span>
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

        <div className="grid grid-cols-3 gap-3">
          {/* Lebar Sisir */}
          <form.Field
            name="reedWidth"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Lebar sisir harus lebih dari 0'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`reedWidth-${index}`}>
                    Lebar Sisir
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`reedWidth-${index}`}
                        type="number"
                        min="1.00"
                        max="10000"
                        step="0.01"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          if (val === '') {
                            field.handleChange(0)
                            return
                          }
                          const parsed = parseFloat(val)
                          if (!isNaN(parsed)) {
                            field.handleChange(parsed)
                          }
                        }}
                        placeholder="Masukkan lebar sisir"
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">inch</span>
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

          {/* Nomor Sisir */}
          <form.Field
            name="reedNo"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value.trim() === '') {
                  return 'Nomor sisir harus diisi'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`reedNo-${index}`}>
                    Nomor Sisir
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupAddon align="inline-start">
                        <span className="text-sm">#</span>
                      </InputGroupAddon>

                      <InputGroupInput
                        id={`reedNo-${index}`}
                        type="text"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => field.handleChange(e.target.value)}
                      />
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

          {/* Jumlah Helai Pakan/Inch */}
          <form.Field
            name="pickPerInch"
            validators={{
              onBlur: ({ value }) => {
                if (!value || value <= 0) {
                  return 'Pick per inch harus lebih dari 0'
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
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor={`pickPerInch-${index}`}>
                    Jumlah Helai Pakan/Inch
                  </FieldLabel>
                  <FieldContent>
                    <InputGroup>
                      <InputGroupInput
                        id={`pickPerInch-${index}`}
                        type="number"
                        min="1"
                        max="10000"
                        value={field.state.value}
                        onBlur={field.handleBlur}
                        onChange={(e) => {
                          const val = e.target.value
                          field.handleChange(val === '' ? 1 : Number(val))
                        }}
                        placeholder="Masukkan jumlah helai pakan"
                      />
                      <InputGroupAddon align="inline-end">
                        <span className="text-sm">Helai</span>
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

        {/* Warna */}
        <form.Field name="hasColorLayout">
          {(hasColorField) => (
            <div className="flex flex-col gap-2">
              {/* Checkbox */}
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`hasColorLayout-${index}`}
                  checked={hasColorField.state.value}
                  onCheckedChange={(checked) => {
                    hasColorField.handleChange(!!checked)
                    if (!checked) {
                      form.setFieldValue('color', '-')
                    }
                  }}
                />
                <FieldLabel
                  htmlFor={`hasColorLayout-${index}`}
                  className="mb-0"
                >
                  Benang Warna yang Masuk
                </FieldLabel>
              </div>

              <div
                className={cn(hasColorField.state.value ? 'block' : 'hidden')}
              >
                <div className="space-y-3 rounded-lg border p-3">
                  <form.Field name="colorInputType">
                    {(typeField) => (
                      <>
                        <RadioGroup
                          className="flex gap-3 pb-2 border-b"
                          value={typeField.state.value}
                          onValueChange={(value) =>
                            typeField.handleChange(value as 'manual' | 'layout')
                          }
                        >
                          <label className="flex items-center gap-2 cursor-pointer">
                            <RadioGroupItem value="manual" />
                            <span className="text-sm">Input Manual</span>
                          </label>
                          <label className="flex items-center gap-2 cursor-pointer">
                            <RadioGroupItem value="layout" />
                            <span className="text-sm">Pilih dari Layout</span>
                          </label>
                        </RadioGroup>

                        {/* Conditional input */}
                        {typeField.state.value === 'layout' && colorLayouts ? (
                          <div className="space-y-3">
                            <form.Field
                              name="color"
                              validators={{
                                onBlur: ({ value }) => {
                                  const hasLayout =
                                    form.getFieldValue('hasColorLayout')
                                  const inputType =
                                    form.getFieldValue('colorInputType')

                                  if (hasLayout && inputType === 'layout') {
                                    if (
                                      !value ||
                                      value.trim() === '' ||
                                      value === '-'
                                    ) {
                                      return 'Layout Warna harus dipilih.'
                                    }
                                  }

                                  return undefined
                                },
                              }}
                            >
                              {(field) => {
                                const isInvalid =
                                  field.state.meta.isTouched &&
                                  field.state.meta.errors.length > 0

                                return (
                                  <Field data-invalid={isInvalid}>
                                    <FieldLabel>
                                      Pilih Layout Benang Warna
                                    </FieldLabel>
                                    <ColorLayoutsCombobox
                                      fieldName={`${field.name}-${index}`}
                                      value={field.state.value}
                                      onChange={(value) =>
                                        field.handleChange(value)
                                      }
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

                            <form.Field name="colorDescription">
                              {(descField) => (
                                <Field>
                                  <FieldLabel>Keterangan</FieldLabel>
                                  <Input
                                    placeholder="Misal: 1 helai dari OUT (helai ke-23)"
                                    value={descField.state.value ?? ''}
                                    onChange={(e) =>
                                      descField.handleChange(e.target.value)
                                    }
                                  />
                                </Field>
                              )}
                            </form.Field>
                          </div>
                        ) : typeField.state.value === 'layout' ? (
                          <div>Loading...</div>
                        ) : (
                          <div className="space-y-3">
                            <form.Field
                              name="manualColorName"
                              validators={{
                                onBlur: ({ value }) => {
                                  const hasLayout =
                                    form.getFieldValue('hasColorLayout')
                                  const inputType =
                                    form.getFieldValue('colorInputType')

                                  if (hasLayout && inputType === 'manual') {
                                    if (!value || value.trim() === '') {
                                      return 'Benang Warna harus dipilih.'
                                    }
                                  }

                                  return undefined
                                },
                              }}
                            >
                              {(nameField) => {
                                const isInvalid =
                                  nameField.state.meta.isTouched &&
                                  nameField.state.meta.errors.length > 0

                                return (
                                  <Field data-invalid={isInvalid}>
                                    <FieldLabel>Pilih Warna</FieldLabel>
                                    <ColorsCombobox
                                      value={nameField.state.value}
                                      onChange={(val) =>
                                        nameField.handleChange(val)
                                      }
                                    />
                                    {isInvalid && (
                                      <FieldError>
                                        {nameField.state.meta.errors.join(', ')}
                                      </FieldError>
                                    )}
                                  </Field>
                                )
                              }}
                            </form.Field>

                            <form.Field name="colorDescription">
                              {(descField) => (
                                <Field>
                                  <FieldLabel>Keterangan</FieldLabel>
                                  <Input
                                    placeholder="Misal: 1 helai dari OUT (helai ke-23)"
                                    value={descField.state.value ?? ''}
                                    onChange={(e) =>
                                      descField.handleChange(e.target.value)
                                    }
                                  />
                                </Field>
                              )}
                            </form.Field>
                          </div>
                        )}
                      </>
                    )}
                  </form.Field>
                </div>
              </div>
            </div>
          )}
        </form.Field>
      </FieldGroup>
    </div>
  )
}
