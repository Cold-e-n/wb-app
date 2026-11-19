import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { useWeftConsumptionMutation } from '../../hooks/use-weft-consumption'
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

export const MovementDeleteDialog = () => {
  const { open, setOpen, currentMovement } = useWeftConsumptionContext()
  const { deleteMovementMutation } = useWeftConsumptionMutation()

  const handleConfirm = async () => {
    if (!currentMovement) return
    try {
      await deleteMovementMutation.mutateAsync({ id: currentMovement.id })
      setOpen(null)
    } catch {
      // toast error sudah ditangani di onError mutation
    }
  }

  return (
    <AlertDialog
      open={open === 'movement-delete'}
      onOpenChange={(isOpen) => !isOpen && setOpen(null)}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus Mutasi?</AlertDialogTitle>
          <AlertDialogDescription>
            Mutasi lot {currentMovement?.lotNo} tanggal {currentMovement?.date}{' '}
            ({currentMovement?.cones} cone) akan dihapus permanen dan saldo
            dihitung ulang.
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
