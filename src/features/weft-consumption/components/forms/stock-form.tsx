import * as React from 'react'
import { format, isValid, parse } from 'date-fns'
import { PlusIcon, Trash2Icon } from 'lucide-react'
import { emptyStockRow } from '../../helpers/form-schemas'
import { useStockForm } from '../../hooks/use-stock-form'
import {
  CellInput,
  FormFooter,
  SelectField,
  TextField,
} from '../../../../components/form-fields'
import {
  calculateKgPerCone,
  formatBale,
  formatCones,
  formatKg,
  formatKgPerCone,
  parseNumberInput,
} from '@/calculations/WeftConsumption'

import { departmentItems } from '@/lib/departments'

import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Field,
  FieldContent,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { YarnCombobox } from '@/components/yarn-combobox'

export const StockForm = ({ onDone }: { onDone: () => void }) => {
  const { form } = useStockForm({ onDone })
  const scrollRef = React.useRef<HTMLDivElement>(null)

  const addRow = React.useCallback(() => {
    form.pushFieldValue('rows', emptyStockRow())
    // dua frame: tunggu baris baru ter-render sebelum scroll dan fokus
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = scrollRef.current
        el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
        const last = form.getFieldValue('rows').length - 1
        document.getElementById(`rows[${last}].lotNo`)?.focus()
      }),
    )
  }, [form])

  // Shortcut global selama form ter-mount (tidak bergantung pada posisi fokus)
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return
      // Alt+N = tambah lot. e.code (bukan e.key) supaya jalan juga di macOS,
      // di mana Option+N menghasilkan karakter lain.
      if (e.altKey && e.code === 'KeyN') {
        e.preventDefault()
        addRow()
        return
      }
      // Ctrl/Cmd+Enter = simpan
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
        // Enter di input jangan men-submit seluruh tabel secara tidak sengaja
        const target = e.target as HTMLElement
        if (e.key === 'Enter' && target.tagName === 'INPUT') {
          e.preventDefault()
          // Enter di kolom kg baris terakhir = baris baru (alur input cepat)
          const last = form.getFieldValue('rows').length - 1
          if (target.id === `rows[${last}].kg`) addRow()
        }
      }}
      className="flex min-h-0 flex-1 flex-col gap-4 py-4"
    >
      <FieldGroup className="gap-4 sm:grid sm:grid-cols-[1fr_25%_25%]">
        <form.Field name="yarnId">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Benang</FieldLabel>
                <YarnCombobox
                  fieldName={field.name}
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="toLocation">
          {(field) => (
            <SelectField
              field={field}
              label="Departemen"
              placeholder="Pilih departemen"
              options={departmentItems}
            />
          )}
        </form.Field>

        <form.Field name="date">
          {(field) => {
            const parsed = field.state.value
              ? parse(field.state.value, 'yyyy-MM-dd', new Date())
              : undefined

            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0

            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Tanggal</FieldLabel>
                <FieldContent>
                  <DatePicker
                    id={field.name}
                    value={parsed && isValid(parsed) ? parsed : undefined}
                    onChange={(date) =>
                      field.handleChange(date ? format(date, 'yyyy-MM-dd') : '')
                    }
                  />
                </FieldContent>
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="note">
          {(field) => <TextField field={field} label="Catatan" />}
        </form.Field>
      </FieldGroup>

      <form.Field name="rows" mode="array">
        {(rowsField) => (
          <div className="flex flex-col gap-2">
            <div
              ref={scrollRef}
              className="max-h-[40vh] overflow-auto rounded-md border [&>div]:overflow-visible"
            >
              <Table>
                <TableHeader className="bg-background sticky top-0 z-10">
                  <TableRow>
                    <TableHead className="w-10">#</TableHead>
                    <TableHead>Lot</TableHead>
                    <TableHead className="w-32">Cone</TableHead>
                    <TableHead className="w-40">Kg</TableHead>
                    <TableHead className="w-28 text-right">Kg/cone</TableHead>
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
                        <form.Field name={`rows[${index}].lotNo`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              autoComplete="off"
                              placeholder="Contoh: 32-26E"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].cones`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              inputMode="numeric"
                              digitsOnly
                              className="text-right font-mono"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top">
                        <form.Field name={`rows[${index}].kg`}>
                          {(field) => (
                            <CellInput
                              field={field}
                              inputMode="decimal"
                              className="text-right font-mono"
                            />
                          )}
                        </form.Field>
                      </TableCell>

                      <TableCell className="align-top pt-4 text-right tabular-nums text-muted-foreground">
                        <form.Subscribe
                          selector={(state) => state.values.rows[index]}
                        >
                          {(row) => {
                            const cones = Math.round(
                              parseNumberInput(row.cones),
                            )

                            const perCone = calculateKgPerCone(
                              parseNumberInput(row.kg),
                              cones,
                            )

                            return cones > 0 && perCone
                              ? formatKgPerCone(perCone)
                              : '—'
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
                title="Tambah lot (Alt+N)"
              >
                <PlusIcon className="h-4 w-4" />
                Tambah lot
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
            const totalCones = rows.reduce(
              (sum, row) => sum + Math.round(parseNumberInput(row.cones)),
              0,
            )

            const totalKg = rows.reduce(
              (sum, row) => sum + parseNumberInput(row.kg),
              0,
            )

            return (
              <p className="text-sm text-muted-foreground">
                {rows.length} lot · {formatCones(totalCones)} ·{' '}
                {formatKg(totalKg)} · {formatBale(totalKg)}
              </p>
            )
          }}
        </form.Subscribe>

        <FormFooter form={form} submitLabel="Buat" onCancel={onDone} />
      </div>
    </form>
  )
}
