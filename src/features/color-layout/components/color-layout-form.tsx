import { useEffect, useRef } from 'react'
import { useForm, useStore } from '@tanstack/react-form'
import type { ColorLayoutFormValues } from '@/types/ColorLayout'

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Checkbox } from '@/components/ui/checkbox'
import { ColorsCombobox } from '@/components/colors-combobox'
import { FabricsCombobox } from '@/components/fabrics-combobox'

type ColorLayoutEntryFormProps = {
  formValues: ColorLayoutFormValues
  index?: number
  onUpdate: (values: ColorLayoutFormValues) => void
}

/**
 * Pure entry form for a single color layout.
 * Manages its own internal @tanstack/react-form state and syncs
 * changes up to the parent via `onUpdate`.
 */
export const ColorLayoutEntryForm = ({
  formValues,
  index = 0,
  onUpdate,
}: ColorLayoutEntryFormProps) => {
  const form = useForm({
    defaultValues: formValues,
  })

  const values = useStore(form.store, (s) => s.values)
  const lastSyncedRef = useRef(formValues)

  // Sync to parent on every change
  useEffect(() => {
    if (JSON.stringify(values) !== JSON.stringify(lastSyncedRef.current)) {
      lastSyncedRef.current = values
      onUpdate(values)
    }
  }, [values, onUpdate])

  // Sync from parent (if parent overrides)
  useEffect(() => {
    lastSyncedRef.current = formValues
  }, [formValues])

  const isIn = useStore(form.store, (s) => s.values.isIn ?? false)
  const isOut = useStore(form.store, (s) => s.values.isOut ?? false)
  const isEdgeTriple = useStore(
    form.store,
    (s) => s.values.isEdgeTriple ?? false,
  )
  const type = useStore(form.store, (s) => s.values.type)

  return (
    <FieldGroup className="gap-4">
      {/* Pilih Kain */}
      <form.Field
        name="fabric"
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
            <Field data-invalid={isInvalid}>
              <FieldLabel htmlFor={`fabric-${index}`}>Kain *</FieldLabel>
              <FabricsCombobox
                fieldName={`fabric-${index}`}
                value={field.state.value}
                onChange={(value) => field.handleChange(value)}
              />
              {isInvalid && (
                <FieldError>{field.state.meta.errors.join(', ')}</FieldError>
              )}
            </Field>
          )
        }}
      </form.Field>

      {/* Tipe Tabs */}
      <form.Field name="type">
        {(field) => (
          <Field>
            <FieldLabel>Tipe</FieldLabel>
            <Tabs
              value={field.state.value}
              onValueChange={(value) =>
                field.handleChange(value as 'single' | 'double' | 'triple')
              }
              className="w-full"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="single">Single</TabsTrigger>
                <TabsTrigger value="double">Double</TabsTrigger>
                <TabsTrigger value="triple">Triple</TabsTrigger>
              </TabsList>

              {/* Single & Triple */}
              {(type === 'single' || type === 'triple') && (
                <div className="mt-4 space-y-4 rounded-lg border p-4">
                  <form.Field name="color1">
                    {(subField) => (
                      <Field>
                        <FieldLabel>Benang Warna</FieldLabel>
                        <ColorsCombobox
                          value={subField.state.value ?? ''}
                          onChange={(val) => subField.handleChange(val)}
                        />
                      </Field>
                    )}
                  </form.Field>

                  <div className="grid grid-cols-2 gap-4">
                    <form.Field name="colorDistance">
                      {(subField) => (
                        <Field>
                          <FieldLabel>Jarak Warna</FieldLabel>
                          <Input
                            type="number"
                            value={subField.state.value}
                            onChange={(e) =>
                              subField.handleChange(Number(e.target.value))
                            }
                            min={1}
                          />
                        </Field>
                      )}
                    </form.Field>

                    <form.Field name="colorCount">
                      {(subField) => (
                        <Field>
                          <FieldLabel>Jumlah Warna</FieldLabel>
                          <Input
                            type="number"
                            value={subField.state.value}
                            onChange={(e) =>
                              subField.handleChange(Number(e.target.value))
                            }
                            min={1}
                          />
                        </Field>
                      )}
                    </form.Field>
                  </div>
                </div>
              )}

              {/* Double */}
              {type === 'double' && (
                <div className="mt-4 space-y-5 rounded-lg border p-4">
                  <div className="grid grid-cols-2 gap-4">
                    <form.Field name="color1">
                      {(subField) => (
                        <Field>
                          <FieldLabel>Benang Warna 1</FieldLabel>
                          <ColorsCombobox
                            value={subField.state.value ?? ''}
                            onChange={(val) => subField.handleChange(val)}
                          />
                        </Field>
                      )}
                    </form.Field>
                    <form.Field name="color2">
                      {(subField) => (
                        <Field>
                          <FieldLabel>Benang Warna 2</FieldLabel>
                          <ColorsCombobox
                            value={subField.state.value ?? ''}
                            onChange={(val) => subField.handleChange(val)}
                          />
                        </Field>
                      )}
                    </form.Field>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <form.Field name="colorDistance">
                      {(subField) => (
                        <Field>
                          <FieldLabel>
                            Jarak Warna (1 pasang warna ke pasangan lainnya)
                          </FieldLabel>
                          <Input
                            type="number"
                            value={subField.state.value}
                            onChange={(e) =>
                              subField.handleChange(Number(e.target.value))
                            }
                          />
                        </Field>
                      )}
                    </form.Field>

                    <form.Field name="colorPairDistance">
                      {(subField) => (
                        <Field>
                          <FieldLabel>
                            Jarak Warna (warna ke warna dalam satu pasang)
                          </FieldLabel>
                          <Input
                            type="number"
                            value={subField.state.value}
                            onChange={(e) =>
                              subField.handleChange(Number(e.target.value))
                            }
                          />
                        </Field>
                      )}
                    </form.Field>
                  </div>

                  <form.Field name="colorCount">
                    {(subField) => (
                      <Field>
                        <FieldLabel>Jumlah Warna</FieldLabel>
                        <Input
                          type="number"
                          value={subField.state.value}
                          onChange={(e) =>
                            subField.handleChange(Number(e.target.value))
                          }
                        />
                      </Field>
                    )}
                  </form.Field>
                </div>
              )}
            </Tabs>
          </Field>
        )}
      </form.Field>

      {/* IN / OUT / EdgeTriple */}
      <div className="grid grid-cols-3 gap-6 pt-2">
        {/* IN */}
        <div className="flex flex-col gap-2">
          <form.Field name="isIn">
            {(field) => (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`isIn-${index}`}
                  checked={field.state.value ?? false}
                  onCheckedChange={(checked) => field.handleChange(!!checked)}
                />
                <FieldLabel htmlFor={`isIn-${index}`} className="mb-0">
                  IN
                </FieldLabel>
              </div>
            )}
          </form.Field>

          {isIn && (
            <Accordion
              type="single"
              collapsible
              className="w-full"
              defaultValue="in-content"
            >
              <AccordionItem value="in-content" className="border-none">
                <AccordionTrigger className="py-2 text-sm font-medium hover:no-underline">
                  Konfigurasi IN
                </AccordionTrigger>
                <AccordionContent className="space-y-4 px-1 pt-2">
                  <form.Field name="colorInCount">
                    {(field) => (
                      <Field>
                        <FieldLabel>Jumlah Warna</FieldLabel>
                        <Input
                          type="number"
                          value={field.state.value}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          min={1}
                        />
                      </Field>
                    )}
                  </form.Field>

                  <form.Subscribe selector={(s) => s.values.colorInCount}>
                    {(colorInCount) =>
                      Array.from({ length: colorInCount || 1 }).map((_, i) => (
                        <form.Field key={`colorIn-${i}`} name={`colorIn[${i}]`}>
                          {(subField) => (
                            <Field>
                              <FieldLabel>Benang Warna {i + 1}</FieldLabel>
                              <ColorsCombobox
                                value={subField.state.value ?? ''}
                                onChange={(val) => subField.handleChange(val)}
                              />
                            </Field>
                          )}
                        </form.Field>
                      ))
                    }
                  </form.Subscribe>

                  <form.Field name="colorInDistance">
                    {(field) => (
                      <Field>
                        <FieldLabel>Jarak Warna</FieldLabel>
                        <Input
                          type="number"
                          value={field.state.value}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          min={0}
                        />
                      </Field>
                    )}
                  </form.Field>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </div>

        {/* OUT */}
        <div className="flex flex-col gap-2">
          <form.Field name="isOut">
            {(field) => (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`isOut-${index}`}
                  checked={field.state.value ?? false}
                  onCheckedChange={(checked) => field.handleChange(!!checked)}
                />
                <FieldLabel htmlFor={`isOut-${index}`} className="mb-0">
                  OUT
                </FieldLabel>
              </div>
            )}
          </form.Field>

          {isOut && (
            <Accordion
              type="single"
              collapsible
              className="w-full"
              defaultValue="out-content"
            >
              <AccordionItem value="out-content" className="border-none">
                <AccordionTrigger className="py-2 text-sm font-medium hover:no-underline">
                  Konfigurasi OUT
                </AccordionTrigger>
                <AccordionContent className="space-y-4 px-1 pt-2">
                  <form.Field name="colorOutCount">
                    {(field) => (
                      <Field>
                        <FieldLabel>Jumlah Warna</FieldLabel>
                        <Input
                          type="number"
                          value={field.state.value}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          min={1}
                        />
                      </Field>
                    )}
                  </form.Field>

                  <form.Subscribe selector={(s) => s.values.colorOutCount}>
                    {(colorOutCount) =>
                      Array.from({ length: colorOutCount || 1 }).map((_, i) => (
                        <form.Field
                          key={`colorOut-${i}`}
                          name={`colorOut[${i}]`}
                        >
                          {(subField) => (
                            <Field>
                              <FieldLabel>Benang Warna {i + 1}</FieldLabel>
                              <ColorsCombobox
                                value={subField.state.value ?? ''}
                                onChange={(val) => subField.handleChange(val)}
                              />
                            </Field>
                          )}
                        </form.Field>
                      ))
                    }
                  </form.Subscribe>

                  <form.Field name="colorOutDistance">
                    {(field) => (
                      <Field>
                        <FieldLabel>Jarak Warna</FieldLabel>
                        <Input
                          type="number"
                          value={field.state.value}
                          onChange={(e) =>
                            field.handleChange(Number(e.target.value))
                          }
                          min={0}
                        />
                      </Field>
                    )}
                  </form.Field>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          )}
        </div>

        {/* Edge Triple */}
        <div className="flex flex-col gap-2 pt-2">
          <form.Field name="isEdgeTriple">
            {(field) => (
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`isEdgeTriple-${index}`}
                  checked={field.state.value ?? false}
                  onCheckedChange={(checked) => field.handleChange(!!checked)}
                />
                <FieldLabel htmlFor={`isEdgeTriple-${index}`} className="mb-0">
                  Triple (seksi pertama &amp; terakhir)
                </FieldLabel>
              </div>
            )}
          </form.Field>

          {isEdgeTriple && (
            <form.Field name="edgeTripleColor">
              {(subField) => (
                <Field>
                  <FieldLabel>Benang Warna</FieldLabel>
                  <ColorsCombobox
                    value={subField.state.value ?? ''}
                    onChange={(val) => subField.handleChange(val)}
                  />
                </Field>
              )}
            </form.Field>
          )}
        </div>
      </div>
    </FieldGroup>
  )
}

// ---------------------------------------------------------------------------
// Legacy wrapper kept for backward-compat with edit route.
// Edit route still imports ColorLayoutForm; migrate to ColorLayoutEditForm
// once this refactor is complete.
// ---------------------------------------------------------------------------
export { ColorLayoutForm } from './color-layout-edit-form'
