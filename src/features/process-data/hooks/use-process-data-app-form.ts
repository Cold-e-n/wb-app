import { createFormHook } from '@tanstack/react-form'
import {
  SheetCellDatePickerField,
  SheetCellEvennessField,
  SheetCellNumberField,
  SheetCellTextField,
  SheetCellTextareaField,
  SheetDatePickerField,
  SheetEvennessField,
  SheetNumberField,
  SheetRadioButtonGroupField,
  SheetTextField,
  SheetTextareaField,
} from '../components/sheet/sheet-fields'
import { fieldContext, formContext } from '@/lib/form-context'

export const {
  useAppForm: useProcessDataAppForm,
  withForm: withProcessDataAppForm,
} = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: {
    SheetCellText: SheetCellTextField,
    SheetCellNumber: SheetCellNumberField,
    SheetCellDatePicker: SheetCellDatePickerField,
    SheetCellEvenness: SheetCellEvennessField,
    SheetCellTextarea: SheetCellTextareaField,
    SheetNumber: SheetNumberField,
    SheetRadioButtonGroup: SheetRadioButtonGroupField,
    SheetText: SheetTextField,
    SheetTextarea: SheetTextareaField,
    SheetDatePicker: SheetDatePickerField,
    SheetEvenness: SheetEvennessField,
  },
  formComponents: {},
})
