import { createFormHook } from '@tanstack/react-form'
import { fieldContext, formContext } from '@/lib/form-context'

export const { useAppForm, withForm } = createFormHook({
  fieldComponents: {},
  formComponents: {},
  fieldContext,
  formContext,
})
