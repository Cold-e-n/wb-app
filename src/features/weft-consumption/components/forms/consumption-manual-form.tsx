import * as React from 'react'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import { emptyManualRow } from '../../helpers/form-schemas'
import { useConsumptionManualForm } from '../../hooks/use-consumption-manual-form'
import { CellInput, FormFooter } from '../../../../components/form-fields'
import {
  formatBale,
  formatCones,
  formatKg,
} from '@/calculations/WeftConsumption'
import { Button } from '@/components/ui/button'
import { Field, FieldError } from '@/components/ui/field'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { YarnCombobox } from '@/components/yarn-combobox'

export const ConsumptionManualForm = ({ onDone }: { onDone: () => void }) => {
  const { form, calculateRow } = useConsumptionManualForm({ onDone })
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const addRow = React.useCallback(() => {
    form.pushFieldValue('rows', emptyManualRow())
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = scrollRef.current
        el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
        const last = form.getFieldValue('rows').length - 1
        document.getElementById(`rows[${last}].yarnId`)?.focus()
      }),
    )
  }, [form])

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.altKey && e.code === 'KeyN') {
        e.preventDefault()
        addRow()
        return
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        form.handleSubmit()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [addRow, form])

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
      onKeyDown={(e) => {
        const target = e.target as HTMLElement
        if (e.key === 'Enter' && target.tagName === 'INPUT') {
          e.preventDefault()
          // Enter di kolom terakhir (lebar sisir) baris terakhir = baris baru
          const last = form.getFieldValue('rows').length - 1
          if (target.id === `rows[${last}].reedWidth`) addRow()
        }
      }}
      className="flex min-h-0 flex-1 flex-col gap-4 py-4"
    >
      <form.Field name="rows" mode="array">
        {(rowsField) => (
          <div className="flex flex-col gap-2">
            <div
              ref={scrollRef}
              className="max-h-[50vh] overflow-auto rounded-md border [&>div]:overflow-visible"
            >
              <Table>
                <TableHeader className="bg-background sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Benang</TableHead>
                    <TableHead>Label</TableHead>
                    <TableHead className="w-28">Pick</TableHead>
                    <TableHead className="w-32">Panjang (m)</TableHead>
                    <TableHead className="w-36">Lebar sisir (inch)</TableHead>
                    <TableHead className="w-36 text-right">Kebutuhan</TableHead>
                    <TableHead className="w-10" />
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {rowsField.state.value.map((_, index) => (
                    <TableRow key={index}>
                      <TableCell className="align-top pt-4 tabular-nums text-muted-foreground">
                        {index + 1}
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].yarnId`}>
                          {(field) => {
                            const isInvalid =
                              field.state.meta.isTouched &&
                              field.state.meta.errors.length > 0
                            return (
                              <Field data-invalid={isInvalid}>
                                <div className="min-w-56">
                                  <YarnCombobox
                                    fieldName={field.name}
                                    value={field.state.value}
                                    onChange={(value) =>
                                      field.handleChange(value)
                                    }
                                  />
                                </div>
                                {isInvalid && (
                                  <FieldError
                                    errors={field.state.meta.errors}
                                  />
                                )}
                              </Field>
                            )
                          }}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].label`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              autoComplete="off"
                              className="min-w-40"
                              placeholder="Contoh: Tes MC weaving"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].pick`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              inputMode="numeric"
                              className="text-right font-mono"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].length`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              inputMode="numeric"
                              className="text-right font-mono"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].reedWidth`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              inputMode="decimal"
                              className="text-right font-mono"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top pt-3 text-right tabular-nums">
                        <form.Subscribe
                          selector={(state) => state.values.rows[index]}
                        >
                          {(row) => {
                            if (!row) return '—'
                            const result = calculateRow(row)
                            if (result.kgRequired <= 0) {
                              return (
                                <span className="text-muted-foreground">—</span>
                              )
                            }
                            return (
                              <div className="flex flex-col items-end">
                                <span className="font-mono">
                                  {formatKg(result.kgRequired)}
                                </span>
                                {result.kgPerCone ? (
                                  <span className="text-xs text-muted-foreground">
                                    ≈ {result.conesRequired} cones
                                  </span>
                                ) : row.yarnId ? (
                                  <span className="text-xs text-destructive">
                                    belum ada stok
                                  </span>
                                ) : null}
                              </div>
                            )
                          }}
                        </form.Subscribe>
                      </TableCell>

                      <TableCell className="align-top">
                        {rowsField.state.value.length > 1 && (
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="size-8"
                            onClick={() => rowsField.removeValue(index)}
                          >
                            <Trash2Icon className="h-4 w-4" />
                            <span className="sr-only">
                              Hapus baris {index + 1}
                            </span>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addRow}
                aria-keyshortcuts="Alt+N"
                title="Tambah baris (Alt+N)"
              >
                <PlusIcon className="h-4 w-4" />
                Tambah baris
                <kbd className="ml-1 hidden rounded border bg-muted px-1 font-mono text-[10px] sm:inline">
                  Alt+N
                </kbd>
              </Button>

              {rowsField.state.meta.errors.length > 0 && (
                <FieldError errors={rowsField.state.meta.errors} />
              )}
            </div>
          </div>
        )}
      </form.Field>

      <div className="flex shrink-0 items-center justify-between gap-4 border-t pt-4">
        <form.Subscribe selector={(state) => state.values.rows}>
          {(rows) => {
            let totalKg = 0
            let totalCones = 0
            for (const row of rows) {
              const result = calculateRow(row)
              totalKg += result.kgRequired
              if (result.kgPerCone) totalCones += result.conesRequired
            }
            return (
              <p className="text-sm text-muted-foreground">
                {rows.length} baris · {formatKg(totalKg)} ·{' '}
                {formatBale(totalKg)} · {formatCones(totalCones)}
              </p>
            )
          }}
        </form.Subscribe>

        <FormFooter form={form} submitLabel="Simpan" onCancel={onDone} />
      </div>
    </form>
  )
}
