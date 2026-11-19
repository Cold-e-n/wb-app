import * as React from 'react'
import { Pencil } from 'lucide-react'
import { MovementEditDialog } from '../dialogs/movement-edit-dialog'
import { useWeftConsumptionMutation } from '../../hooks/use-weft-consumption'
import type { Table } from '@tanstack/react-table'
import type { LedgerRow } from '@/types/WeftConsumption'
import { DataTableBulkActions } from '@/components/data-table/bulk-actions'
import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export const StockCardBulkActions = ({
  table,
}: {
  table: Table<LedgerRow>
}) => {
  const { deleteMovementsMutation } = useWeftConsumptionMutation()
  const [rowsToDelete, setRowsToDelete] =
    React.useState<Array<LedgerRow> | null>(null)
  const [rowsToEdit, setRowsToEdit] = React.useState<Array<LedgerRow>>([])

  const handleDelete = async () => {
    if (!rowsToDelete) return
    try {
      await deleteMovementsMutation.mutateAsync({
        ids: rowsToDelete.map((r) => r.id),
      })
      setRowsToDelete(null)
      table.resetRowSelection()
    } catch {
      // toast error sudah ditangani di onError mutation
    }
  }

  return (
    <>
      <DataTableBulkActions
        table={table}
        onDelete={(rows) => setRowsToDelete(rows)}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() =>
                setRowsToEdit(
                  table
                    .getFilteredSelectedRowModel()
                    .rows.map((r) => r.original),
                )
              }
            >
              <Pencil className="h-4 w-4" />
              <span className="sr-only">Edit terpilih</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Edit mutasi yang dipilih</p>
          </TooltipContent>
        </Tooltip>
      </DataTableBulkActions>

      <AlertDialog
        open={!!rowsToDelete}
        onOpenChange={(isOpen) => !isOpen && setRowsToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {rowsToDelete?.length} Mutasi?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Mutasi yang dipilih dihapus
              permanen dan saldo dihitung ulang.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {rowsToEdit.length > 0 && (
        <MovementEditDialog
          open
          rows={rowsToEdit}
          onOpenChange={(isOpen) => {
            if (!isOpen) {
              setRowsToEdit([])
              table.resetRowSelection()
            }
          }}
          onSuccess={() => table.resetRowSelection()}
        />
      )}
    </>
  )
}
