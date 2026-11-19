import { toast } from 'sonner'
import { getStockFormDefaults, stockFormSchema } from '../helpers/form-schemas'
import { toStockMovementInputs } from '../helpers/forms'
import { useWeftConsumptionMutation } from './use-weft-consumption'
import { useDefaultYarn } from './use-default-yarn'
import { useAppForm } from '@/hooks/use-app-form'

export const useStockForm = ({ onDone }: { onDone: () => void }) => {
  const { createMovementsMutation } = useWeftConsumptionMutation()
  const defaultYarn = useDefaultYarn()

  const form = useAppForm({
    defaultValues: getStockFormDefaults({ yarnId: defaultYarn }),
    validators: { onSubmit: stockFormSchema },
    onSubmitInvalid: () =>
      toast.error('Ada isian yang belum valid, cek kembali input.'),
    onSubmit: async ({ value }) => {
      try {
        await createMovementsMutation.mutateAsync({
          items: toStockMovementInputs(value),
        })
        onDone()
      } catch {
        // toast error sudah ditangani di onError mutation; dialog tetap terbuka
      }
    },
  })

  return { form, isPending: createMovementsMutation.isPending }
}
