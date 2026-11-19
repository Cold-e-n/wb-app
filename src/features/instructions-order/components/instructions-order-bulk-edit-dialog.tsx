import * as React from 'react'
import { isSameDay } from 'date-fns'
import { useInstructionOrderMutation } from '../hooks/use-instruction-orders'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { DatePicker } from '@/components/ui/date-picker'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { FillDownColumnHeader as ColumnHeader } from '@/components/fill-down-column-header'
import { WeavingMachinesCombobox } from '@/components/weaving-machines/weaving-machines-combobox'

type RowDraft = {
  weavingMachineid: string
  instructionDate: Date | null
  headerRemark: string
  warpingRemark: string
  beamingRemark: string
  weavingRemark: string
}

type DraftField = keyof RowDraft
type RemarkField =
  | 'headerRemark'
  | 'warpingRemark'
  | 'beamingRemark'
  | 'weavingRemark'

const REMARK_COLUMNS: Array<{
  field: RemarkField
  label: string
  placeholder?: string
}> = [
  {
    field: 'headerRemark',
    label: 'Note (Header)',
    placeholder: 'Contoh: Revised',
  },
  { field: 'warpingRemark', label: 'Remark Warping' },
  { field: 'beamingRemark', label: 'Remark Beaming' },
  { field: 'weavingRemark', label: 'Remark Weaving' },
]

const toDraft = (order: InstructionOrderWithRelation): RowDraft => ({
  weavingMachineid: order.weavingMachineid,
  instructionDate: order.instructionDate
    ? new Date(order.instructionDate)
    : null,
  headerRemark: order.headerRemark ?? '',
  warpingRemark: order.warpingRemark ?? '',
  beamingRemark: order.beamingRemark ?? '',
  weavingRemark: order.weavingRemark ?? '',
})

const buildDrafts = (rows: Array<InstructionOrderWithRelation>) =>
  Object.fromEntries(rows.map((order) => [order.id, toDraft(order)]))

// Bandingkan per hari (bukan per timestamp) supaya memilih ulang tanggal yang
// sama tidak dianggap perubahan.
const isSameDate = (a: Date | null, b: Date | null) =>
  a && b ? isSameDay(a, b) : a === b

/** Hanya field yang benar-benar berubah dibanding data asli. */
const getChanges = (
  order: InstructionOrderWithRelation,
  draft: RowDraft,
): Partial<RowDraft> => {
  const changes: Partial<RowDraft> = {}

  if (
    draft.weavingMachineid &&
    draft.weavingMachineid !== order.weavingMachineid
  ) {
    changes.weavingMachineid = draft.weavingMachineid
  }

  const originalDate = order.instructionDate
    ? new Date(order.instructionDate)
    : null
  if (!isSameDate(draft.instructionDate, originalDate)) {
    changes.instructionDate = draft.instructionDate
  }

  for (const { field } of REMARK_COLUMNS) {
    if (draft[field] !== (order[field] ?? '')) {
      changes[field] = draft[field]
    }
  }

  return changes
}

type BulkEditRowProps = {
  order: InstructionOrderWithRelation
  draft: RowDraft
  isDirty: boolean
  onFieldChange: <K extends DraftField>(
    id: string,
    field: K,
    value: RowDraft[K],
  ) => void
}

const BulkEditRow = React.memo(function BulkEditRow({
  order,
  draft,
  isDirty,
  onFieldChange,
}: BulkEditRowProps) {
  return (
    <TableRow data-state={isDirty ? 'selected' : undefined}>
      <TableCell className="font-medium whitespace-nowrap">
        {order.wbNo}
      </TableCell>
      <TableCell className="whitespace-nowrap">
        {order.fabricConstruction.fabricSpec.fabric?.name ?? '-'}
      </TableCell>
      <TableCell>
        <div className="min-w-4/5">
          <WeavingMachinesCombobox
            value={draft.weavingMachineid}
            fieldName={`weavingMachineid-${order.id}`}
            onChange={(val) => onFieldChange(order.id, 'weavingMachineid', val)}
          />
        </div>
      </TableCell>
      <TableCell>
        <div className="min-w-42.5">
          <DatePicker
            id={`instructionDate-${order.id}`}
            value={draft.instructionDate ?? undefined}
            onChange={(date) =>
              onFieldChange(order.id, 'instructionDate', date ?? null)
            }
          />
        </div>
      </TableCell>
      {REMARK_COLUMNS.map(({ field, placeholder }) => (
        <TableCell key={field}>
          <Input
            className="min-w-40"
            value={draft[field]}
            placeholder={placeholder}
            onChange={(e) => onFieldChange(order.id, field, e.target.value)}
          />
        </TableCell>
      ))}
    </TableRow>
  )
})

type InstructionsOrderBulkEditDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: Array<InstructionOrderWithRelation>
  onSuccess?: () => void
}

export const InstructionsOrderBulkEditDialog = ({
  open,
  onOpenChange,
  rows,
  onSuccess,
}: InstructionsOrderBulkEditDialogProps) => {
  const { updateManyIndividuallyMutation } = useInstructionOrderMutation()

  const [drafts, setDrafts] = React.useState<Record<string, RowDraft>>(() =>
    buildDrafts(rows),
  )

  // Reset draft tiap dialog dibuka
  React.useEffect(() => {
    if (open) setDrafts(buildDrafts(rows))
  }, [open, rows])

  const handleFieldChange = React.useCallback<
    BulkEditRowProps['onFieldChange']
  >((id, field, value) => {
    setDrafts((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }))
  }, [])

  // Salin nilai baris pertama ke semua baris untuk satu kolom
  const handleFillDown = React.useCallback(
    (field: DraftField) => {
      setDrafts((prev) => {
        const source = rows[0] ? prev[rows[0].id] : undefined
        if (!source) return prev
        const next: Record<string, RowDraft> = {}
        for (const order of rows) {
          next[order.id] = { ...prev[order.id], [field]: source[field] }
        }
        return next
      })
    },
    [rows],
  )

  const changedItems = React.useMemo(
    () =>
      rows.flatMap((order) => {
        const draft = drafts[order.id]
        if (!draft) return []
        const changes = getChanges(order, draft)
        return Object.keys(changes).length > 0
          ? [{ id: order.id, ...changes }]
          : []
      }),
    [rows, drafts],
  )

  const dirtyIds = React.useMemo(
    () => new Set(changedItems.map((item) => item.id)),
    [changedItems],
  )

  const isPending = updateManyIndividuallyMutation.isPending
  const canFill = rows.length > 1

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.stopPropagation()

    if (changedItems.length === 0) {
      onOpenChange(false)
      return
    }

    try {
      await updateManyIndividuallyMutation.mutateAsync({ items: changedItems })
      onSuccess?.()
      onOpenChange(false)
    } catch {
      // Toast error sudah ditangani di onError mutation; dialog tetap terbuka
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col overflow-hidden sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle>Edit Instruksi ({rows.length} terpilih)</DialogTitle>
          <DialogDescription>
            Ubah nilai tiap instruksi langsung di tabel. Baris yang berubah
            ditandai dan hanya baris itu yang disimpan. Gunakan ikon di header
            kolom untuk menyalin nilai baris pertama ke semua baris.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            // Cegah Enter di input memicu submit seluruh grid secara tidak sengaja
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
                  <TableHead>No WB</TableHead>
                  <TableHead>Nama Kain</TableHead>
                  <TableHead>
                    <ColumnHeader
                      label="Mesin Weaving"
                      canFill={canFill}
                      onFill={() => handleFillDown('weavingMachineid')}
                    />
                  </TableHead>
                  <TableHead>
                    <ColumnHeader
                      label="Tanggal Instruksi"
                      canFill={canFill}
                      onFill={() => handleFillDown('instructionDate')}
                    />
                  </TableHead>
                  {REMARK_COLUMNS.map(({ field, label }) => (
                    <TableHead key={field}>
                      <ColumnHeader
                        label={label}
                        canFill={canFill}
                        onFill={() => handleFillDown(field)}
                      />
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((order) =>
                  drafts[order.id] ? (
                    <BulkEditRow
                      key={order.id}
                      order={order}
                      draft={drafts[order.id]}
                      isDirty={dirtyIds.has(order.id)}
                      onFieldChange={handleFieldChange}
                    />
                  ) : null,
                )}
              </TableBody>
            </Table>
          </div>

          <DialogFooter className="mt-4 shrink-0 border-t pt-4 sm:justify-between">
            <p className="text-sm text-muted-foreground self-center">
              {changedItems.length} dari {rows.length} instruksi diubah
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
                disabled={changedItems.length === 0 || isPending}
              >
                {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
              </Button>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
