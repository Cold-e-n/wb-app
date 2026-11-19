import { useInstructionOrderMutation } from '../hooks/use-instruction-orders'
import { useInstructionsOrderContext } from './instructions-order-provider'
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

export const InstructionsOrderDeleteDialog = () => {
  const { open, setOpen, currentRow } = useInstructionsOrderContext()
  const { deleteMutation } = useInstructionOrderMutation()

  const isOpen = open === 'delete'

  const handleConfirm = async () => {
    if (currentRow?.id) {
      await deleteMutation.mutateAsync({ id: currentRow.id })
      setOpen(null)
    }
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && setOpen(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus Instruksi Order?</AlertDialogTitle>
          <AlertDialogDescription>
            Tindakan ini tidak dapat dibatalkan. Ini akan menghapus data
            instruksi order secara permanen.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
