import * as React from 'react'
import { format, isValid, parse } from 'date-fns'
import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { MovementTypeBadge } from '../status-badges'
import { useWeftConsumptionMutation } from '../../hooks/use-weft-consumption'
import { toInputNumber } from '../../helpers/forms'
import type { LedgerRow } from '@/types/WeftConsumption'
import { parseNumberInput, roundTo } from '@/calculations/WeftConsumption'
import { Button } from '@/components/ui/button'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FillDownColumnHeader as ColumnHeader } from '@/components/fill-down-column-header'

type RowDraft = { date: string; cones: string; kg: string; note: string }

const toDraft = (m: LedgerRow): RowDraft => ({
  date: m.date,
  cones: String(m.cones),
  kg: toInputNumber(m.kg, 4),
  note: m.note ?? '',
})

const buildDrafts = (rows: Array<LedgerRow>) =>
  Object.fromEntries(rows.map((m) => [m.id, toDraft(m)]))

const isDraftInvalid = (d: RowDraft) =>
  !d.date || d.cones.trim() === '' || d.kg.trim() === ''

/** Hanya field yang benar-benar berubah dibanding data asli. */
const getChanges = (m: LedgerRow, d: RowDraft) => {
  const changes: {
    date?: string
    cones?: number
    kg?: number
    note?: string | null
  } = {}

  if (d.date !== m.date) changes.date = d.date

  const cones = Math.round(parseNumberInput(d.cones))
  if (cones !== m.cones) changes.cones = cones

  const kg = parseNumberInput(d.kg)
  if (roundTo(kg, 4) !== roundTo(m.kg, 4)) changes.kg = kg

  const note = d.note.trim() || null
  if (note !== (m.note ?? null)) changes.note = note

  return changes
}

type MovementEditDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: Array<LedgerRow>
  onSuccess?: () => void
}

export const MovementEditDialog = ({
  open,
  onOpenChange,
  rows,
  onSuccess,
}: MovementEditDialogProps) => {
  const { updateMovementsMutation } = useWeftConsumptionMutation()
  const [drafts, setDrafts] = React.useState(() => buildDrafts(rows))

  // Reset draft tiap dialog dibuka
  React.useEffect(() => {
    if (open) setDrafts(buildDrafts(rows))
  }, [open, rows])

  const setField = <K extends keyof RowDraft>(
    id: string,
    field: K,
    value: RowDraft[K],
  ) => setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }))

  const changedItems = React.useMemo(
    () =>
      rows.flatMap((m) => {
        const draft = drafts[m.id]
        if (!draft) return []
        const changes = getChanges(m, draft)
        return Object.keys(changes).length > 0 ? [{ id: m.id, ...changes }] : []
      }),
    [rows, drafts],
  )
  const dirtyIds = new Set(changedItems.map((item) => item.id))
  const hasInvalid = rows.some(
    (m) => drafts[m.id] && isDraftInvalid(drafts[m.id]),
  )

  // Salin nilai baris pertama ke semua baris untuk satu kolom
  const handleFillDown = (field: keyof RowDraft) => {
    setDrafts((prev) => {
      const source = rows[0] ? prev[rows[0].id] : undefined
      if (!source) return prev
      const next: Record<string, RowDraft> = {}
      for (const m of rows) {
        next[m.id] = { ...prev[m.id], [field]: source[field] }
      }
      return next
    })
  }

  const canFill = rows.length > 1

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()
    if (changedItems.length === 0) return onOpenChange(false)
    try {
      await updateMovementsMutation.mutateAsync({ items: changedItems })
      onSuccess?.()
      onOpenChange(false)
    } catch {
      // toast error sudah ditangani di onError; dialog tetap terbuka
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col overflow-hidden sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Edit Mutasi ({rows.length} terpilih)</DialogTitle>
          <DialogDescription>
            Ubah tanggal, cone, kg, atau catatan langsung di tabel. Baris yang
            berubah ditandai dan hanya baris itu yang disimpan.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            if (
              e.key === 'Enter' &&
              (e.target as HTMLElement).tagName === 'INPUT'
            ) {
              e.preventDefault()
            }
          }}
          className="flex min-h-0 flex-1 flex-col gap-4 py-4"
        >
          <div className="min-h-0 flex-1 overflow-auto rounded-md border [&>div]:overflow-visible">
            <Table>
              <TableHeader className="bg-background sticky top-0 z-10">
                <TableRow>
                  <TableHead>Tipe</TableHead>
                  <TableHead>Lot</TableHead>
                  <TableHead>
                    <ColumnHeader
                      label="Tanggal"
                      canFill={canFill}
                      onFill={() => handleFillDown('date')}
                    />
                  </TableHead>
                  <TableHead className="w-32">Cone</TableHead>
                  <TableHead className="w-40">Kg</TableHead>
                  <TableHead>Catatan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((m) => {
                  const draft = drafts[m.id]
                  if (!draft) return null
                  const parsed = draft.date
                    ? parse(draft.date, 'yyyy-MM-dd', new Date())
                    : undefined
                  return (
                    <TableRow
                      key={m.id}
                      data-state={dirtyIds.has(m.id) ? 'selected' : undefined}
                    >
                      <TableCell>
                        <MovementTypeBadge type={m.type} />
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-medium">
                        {m.lotNo}
                      </TableCell>
                      <TableCell>
                        <div className="min-w-42.5">
                          <DatePicker
                            id={`date-${m.id}`}
                            value={
                              parsed && isValid(parsed) ? parsed : undefined
                            }
                            onChange={(date) =>
                              setField(
                                m.id,
                                'date',
                                date ? format(date, 'yyyy-MM-dd') : '',
                              )
                            }
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          inputMode="numeric"
                          className="text-right"
                          value={draft.cones}
                          aria-invalid={draft.cones.trim() === ''}
                          onChange={(e) =>
                            setField(
                              m.id,
                              'cones',
                              e.target.value.replace(/\D/g, ''),
                            )
                          }
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          inputMode="decimal"
                          className="text-right"
                          value={draft.kg}
                          aria-invalid={draft.kg.trim() === ''}
                          onChange={(e) => setField(m.id, 'kg', e.target.value)}
                        />
                      </TableCell>
                      <TableCell>
                        <Input
                          className="min-w-40"
                          value={draft.note}
                          onChange={(e) =>
                            setField(m.id, 'note', e.target.value)
                          }
                        />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="mt-4 shrink-0 border-t pt-4 sm:justify-between">
            <p className="text-sm text-muted-foreground self-center">
              {changedItems.length} dari {rows.length} mutasi diubah
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={
                  changedItems.length === 0 ||
                  hasInvalid ||
                  updateMovementsMutation.isPending
                }
              >
                {updateMovementsMutation.isPending
                  ? 'Menyimpan...'
                  : 'Simpan Perubahan'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Dialog edit untuk satu baris, dibuka dari row actions lewat context. */
export const CurrentMovementEditDialog = () => {
  const { open, setOpen, currentMovement } = useWeftConsumptionContext()
  // memo: rows harus stabil, kalau tidak draft ter-reset tiap render
  const rows = React.useMemo(
    () => (currentMovement ? [currentMovement] : []),
    [currentMovement],
  )

  if (open !== 'movement-edit' || rows.length === 0) return null
  return (
    <MovementEditDialog
      open
      rows={rows}
      onOpenChange={(isOpen) => !isOpen && setOpen(null)}
    />
  )
}
