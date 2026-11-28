import {
  SheetCell,
  SheetDatePicker,
  SheetEvennessInput,
  SheetNumberInput,
  SheetRadioButtonGroup,
  SheetTextInput,
  SheetTextarea,
} from './sheet-components'
import type { ComponentProps } from 'react'
import { useFieldContext } from '@/lib/form-context'

export const SheetTextField = (
  props: Omit<ComponentProps<typeof SheetTextInput>, 'field'>,
) => {
  const field = useFieldContext<string>()
  return <SheetTextInput field={field} {...props} />
}

export const SheetCellTextField = ({
  label,
  unit,
  labelClassName,
  ...props
}: { label: string; unit?: string; labelClassName?: string } & Omit<
  ComponentProps<typeof SheetTextInput>,
  'field'
>) => {
  const field = useFieldContext<string>()
  return (
    <SheetCell label={label} unit={unit} labelClassName={labelClassName}>
      <SheetTextInput field={field} {...props} />
    </SheetCell>
  )
}

export const SheetNumberField = (
  props: Omit<ComponentProps<typeof SheetNumberInput>, 'field'>,
) => {
  const field = useFieldContext<number | null>()
  return <SheetNumberInput field={field} {...props} />
}

export const SheetCellNumberField = ({
  label,
  unit,
  labelClassName,
  ...props
}: { label: string; unit?: string; labelClassName?: string } & Omit<
  ComponentProps<typeof SheetNumberInput>,
  'field'
>) => {
  const field = useFieldContext<number | null>()
  return (
    <SheetCell label={label} unit={unit} labelClassName={labelClassName}>
      <SheetNumberInput field={field} {...props} />
    </SheetCell>
  )
}

export const SheetEvennessField = (
  props: Omit<ComponentProps<typeof SheetEvennessInput>, 'field'>,
) => {
  const field = useFieldContext<string>()
  return <SheetEvennessInput field={field} {...props} />
}

export const SheetCellEvennessField = ({
  label,
  unit,
  labelClassName,
  ...props
}: { label: string; unit?: string; labelClassName?: string } & Omit<
  ComponentProps<typeof SheetEvennessInput>,
  'field'
>) => {
  const field = useFieldContext<string>()
  return (
    <SheetCell label={label} unit={unit} labelClassName={labelClassName}>
      <SheetEvennessInput field={field} {...props} />
    </SheetCell>
  )
}

export const SheetDatePickerField = (
  props: Omit<ComponentProps<typeof SheetDatePicker>, 'field'>,
) => {
  const field = useFieldContext<string>()
  return <SheetDatePicker field={field} {...props} />
}

export const SheetCellDatePickerField = ({
  label,
  unit,
  labelClassName,
  ...props
}: { label: string; unit?: string; labelClassName?: string } & Omit<
  ComponentProps<typeof SheetDatePicker>,
  'field'
>) => {
  const field = useFieldContext<string>()
  return (
    <SheetCell label={label} unit={unit} labelClassName={labelClassName}>
      <SheetDatePicker field={field} {...props} />
    </SheetCell>
  )
}

export const SheetTextareaField = (
  props: Omit<ComponentProps<typeof SheetTextarea>, 'field'>,
) => {
  const field = useFieldContext<string>()
  return <SheetTextarea field={field} {...props} />
}

export const SheetCellTextareaField = ({
  label,
  unit,
  labelClassName,
  cellClassName,
  ...props
}: {
  label: string
  unit?: string
  labelClassName?: string
  cellClassName?: string
} & Omit<ComponentProps<typeof SheetTextarea>, 'field'>) => {
  const field = useFieldContext<string>()
  return (
    <SheetCell
      label={label}
      unit={unit}
      labelClassName={labelClassName}
      className={cellClassName}
    >
      <SheetTextarea field={field} {...props} />
    </SheetCell>
  )
}

type SheetRadioButtonGroupFieldProps = Omit<
  ComponentProps<typeof SheetRadioButtonGroup>,
  'name' | 'value' | 'onChange' | 'onBlur'
>

export const SheetRadioButtonGroupField = (
  props: SheetRadioButtonGroupFieldProps,
) => {
  const field = useFieldContext<string>()

  return (
    <SheetRadioButtonGroup
      name={field.name}
      value={field.state.value}
      onChange={field.handleChange}
      onBlur={field.handleBlur}
      {...props}
    />
  )
}
