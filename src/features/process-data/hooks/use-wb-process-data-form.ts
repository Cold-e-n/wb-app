import { toast } from 'sonner'
import { createEmptyWarpingProcess } from '../helpers/wb-process-data'
import { clearDraft } from '../helpers/form-draft'
import { blurEffects, changeEffects, runEffects } from '../helpers/form-effect'
import type {
  WbProcessData,
  WarpingProcessFormValues,
} from '@/types/WbProcessData'
import { warpingProcessSchema } from '@/types/WbProcessData'
import { useProcessDataAppForm } from './use-process-data-app-form'
import { useNavigate } from '@tanstack/react-router'

type useWbProcessDataFormOptions = {
  mode?: 'create' | 'edit'
  initialData?: WbProcessData
}

const toFormValues = (data?: WbProcessData): WarpingProcessFormValues => {
  if (!data) return createEmptyWarpingProcess()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, ...values } = data
  return values
}

export const useWbProcessDataForm = ({
  mode = 'create',
  initialData,
}: useWbProcessDataFormOptions = {}) => {
  const navigate = useNavigate()

  // TODO: ganti dengan createMutation / updateMutation dari use-process-data.ts
  // setelah serverFn dibuat.
  const executeCreate = async (values: WarpingProcessFormValues) => {
    console.log('create process data', values)
  }
  const executeUpdate = async (values: WarpingProcessFormValues) => {
    console.log('update process data', initialData?.id, values)
  }

  const form = useProcessDataAppForm({
    defaultValues: toFormValues(initialData),
    validators: { onSubmit: warpingProcessSchema },
    listeners: {
      onChange: ({ formApi, fieldApi }) => {
        runEffects(changeEffects, formApi, fieldApi.name)
      },
      onBlur: ({ formApi, fieldApi }) => {
        runEffects(blurEffects, formApi, fieldApi.name)
      },
    },
    onSubmit: async ({ value }) => {
      if (mode === 'edit') {
        await executeUpdate(value)
      } else {
        await executeCreate(value)
      }
      clearDraft()

      toast.info('Mode dummy: data belum disimpan ke database') // TODO: hapus
      navigate({ to: '/process-data' })
    },
  })

  return { form, executeUpdate }
}
