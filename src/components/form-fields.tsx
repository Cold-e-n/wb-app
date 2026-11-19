import { useStore } from '@tanstack/react-form'
import { firstError } from '@/features/weft-consumption/helpers/forms'
import type * as React from 'react'
import type { AnyFieldApi, AnyFormApi } from '@tanstack/react-form'

import { Button } from '@/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type SelectOption = { value: string; label: string; disabled?: boolean }

const isInvalid = (field: AnyFieldApi) =>
  field.state.meta.isTouched && !field.state.meta.isValid

type TextFieldProps = {
  field: AnyFieldApi
  label: string
  description?: React.ReactNode
  onValueChange?: (value: string) => void
} & Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'onChange' | 'onBlur' | 'name' | 'id'
>

export const TextField = ({
  field,
  label,
  description,
  onValueChange,
  ...inputProps
}: TextFieldProps) => {
  const invalid = isInvalid(field)
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Input
        id={field.name}
        name={field.name}
        value={field.state.value as string}
        onBlur={field.handleBlur}
        onChange={(e) => {
          field.handleChange(e.target.value)
          onValueChange?.(e.target.value)
        }}
        aria-invalid={invalid}
        {...inputProps}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}

type NumberFieldProps = {
  field: AnyFieldApi
  label: string
  unit?: string
  description?: React.ReactNode
} & Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'onChange' | 'onBlur' | 'name' | 'id' | 'type'
>

/** Field angka; nilai disimpan sebagai number | null ('' -> null). */
export const NumberField = ({
  field,
  label,
  unit,
  description,
  ...inputProps
}: NumberFieldProps) => {
  const invalid = isInvalid(field)
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          id={field.name}
          name={field.name}
          type="number"
          inputMode="decimal"
          step="any"
          value={(field.state.value as number | null) ?? ''}
          onBlur={field.handleBlur}
          onChange={(e) =>
            field.handleChange(
              e.target.value === '' ? null : Number(e.target.value),
            )
          }
          aria-invalid={invalid}
          {...inputProps}
        />
        {unit && <span className="text-xs text-muted-foreground">{unit}</span>}
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}

type SelectFieldProps = {
  field: AnyFieldApi
  label: string
  placeholder?: string
  options: Array<SelectOption>
  description?: React.ReactNode
  onValueChange?: (value: string) => void
}

export const SelectField = ({
  field,
  label,
  placeholder,
  options,
  description,
  onValueChange,
}: SelectFieldProps) => {
  const invalid = isInvalid(field)
  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <Select
        value={field.state.value as string}
        onValueChange={(value) => {
          field.handleChange(value)
          onValueChange?.(value)
        }}
      >
        <SelectTrigger
          id={field.name}
          className="w-full"
          aria-invalid={invalid}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}

export const FormFooter = ({
  form,
  submitLabel,
  onCancel,
}: {
  form: AnyFormApi
  submitLabel: string
  onCancel: () => void
}) => {
  const isSubmitting = useStore(form.store, (state) => state.isSubmitting)
  return (
    <div className="flex justify-end gap-2 pt-2">
      <Button type="button" variant="outline" onClick={onCancel}>
        Batal
      </Button>
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Menyimpan...' : submitLabel}
      </Button>
    </div>
  )
}

export const WarningText = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-amber-700 dark:text-amber-400">{children}</p>
)

export const HintText = ({ children }: { children: React.ReactNode }) => (
  <p className="text-sm text-muted-foreground">{children}</p>
)

export const CellInput = ({
  field,
  digitsOnly,
  ...props
}: {
  field: AnyFieldApi
  digitsOnly?: boolean
} & Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange'>) => {
  const message = field.state.meta.isTouched ? firstError(field) : undefined

  return (
    <div className="space-y-1">
      <Input
        id={field.name}
        name={field.name}
        value={field.state.value as string}
        onBlur={field.handleBlur}
        onChange={(e) =>
          field.handleChange(
            digitsOnly ? e.target.value.replace(/\D/g, '') : e.target.value,
          )
        }
        aria-invalid={!!message}
        {...props}
      />
      {message && <p className="text-xs text-destructive">{message}</p>}
    </div>
  )
}

/** Sel tabel angka; nilai disimpan sebagai number | null ('' -> null). */
export const NumberCellInput = ({
  field,
  ...props
}: {
  field: AnyFieldApi
} & Omit<
  React.ComponentProps<typeof Input>,
  'value' | 'onChange' | 'type'
>) => {
  const message = field.state.meta.isTouched ? firstError(field) : undefined

  return (
    <div className="space-y-1">
      <Input
        id={field.name}
        name={field.name}
        type="number"
        inputMode="decimal"
        step="any"
        value={(field.state.value as number | null) ?? ''}
        onBlur={field.handleBlur}
        onChange={(e) =>
          field.handleChange(
            e.target.value === '' ? null : Number(e.target.value),
          )
        }
        aria-invalid={!!message}
        {...props}
      />
      {message && <p className="text-xs text-destructive">{message}</p>}
    </div>
  )
}

type EvennessFieldProps = {
  field: AnyFieldApi
  label: string
  description?: string
}

/** Input kerataan benang: ketik selisih mm, atau tekan tombol RATA. */
export const EvennessField = ({
  field,
  label,
  description,
}: EvennessFieldProps) => {
  const invalid = field.state.meta.isTouched && !field.state.meta.isValid
  const isRata = (field.state.value as string).toUpperCase() === 'RATA'

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={field.name}>{label}</FieldLabel>
      <div className="flex items-center gap-2">
        <Input
          id={field.name}
          name={field.name}
          value={field.state.value as string}
          placeholder="mis. 1 mm"
          onBlur={field.handleBlur}
          onChange={(e) => field.handleChange(e.target.value)}
          aria-invalid={invalid}
        />
        <Button
          type="button"
          variant={isRata ? 'default' : 'outline'}
          onClick={() => field.handleChange('RATA')}
        >
          RATA
        </Button>
      </div>
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && <FieldError errors={field.state.meta.errors} />}
    </Field>
  )
}
