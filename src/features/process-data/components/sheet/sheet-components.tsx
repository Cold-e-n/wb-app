import * as React from 'react'
import { format, isValid } from 'date-fns'
import { useEffect, useRef } from 'react'
import type { AnyFieldApi } from '@tanstack/react-form'
import { cn } from '@/lib/utils'
import { firstError } from '@/features/weft-consumption/helpers/forms'
import { DatePicker } from '@/components/ui/date-picker'

export const SheetFrame = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => {
  return (
    <div
      className={cn(
        'w-full border-2 border-foreground/80 bg-card shadow-sm dark:border-zinc-700',
        'print:border-black print:bg-white print:text-black print:shadow-none',
        className,
      )}
    >
      {children}
    </div>
  )
}

export const SheetSectionHeader = ({
  title,
  rightContent,
  className,
}: {
  title: string
  rightContent?: React.ReactNode
  className?: string
}) => {
  return (
    <div
      className={cn(
        'flex items-center justify-between border-y border-foreground/70 bg-muted/40 px-3 py-1 font-bold text-xs uppercase tracking-wider dark:border-zinc-700 dark:bg-muted/20',
        'print:border-black print:bg-neutral-100',
        className,
      )}
    >
      <span>{title}</span>
      {rightContent}
    </div>
  )
}

export const SheetCell = ({
  label,
  unit,
  children,
  className,
  labelClassName,
}: {
  label: string
  unit?: string
  children: React.ReactNode
  className?: string
  labelClassName?: string
}) => {
  return (
    <div
      className={cn(
        'flex min-h-8.5 items-center gap-1.5 px-2 py-1 text-xs',
        className,
      )}
    >
      <span
        className={cn(
          'w-(--sheet-label-w,9rem) shrink-0 text-xs font-bold uppercase leading-tight tracking-tight text-foreground/85 print:text-black',
          labelClassName,
        )}
      >
        {label}
      </span>
      <span>:</span>
      <div className="flex min-w-0 flex-1 items-center gap-1">
        {children}
        {unit && (
          <span className="shrink-0 text-xs font-medium text-muted-foreground print:text-neutral-700">
            {unit}
          </span>
        )}
      </div>
    </div>
  )
}

export const SheetTextInput = ({
  field,
  className,
  type = 'text',
  ...props
}: {
  field: AnyFieldApi
  className?: string
} & Omit<
  React.ComponentProps<'input'>,
  'value' | 'onBlur' | 'name' | 'id'
>) => {
  const error = field.state.meta.isTouched ? firstError(field) : undefined

  return (
    <input
      id={field.name}
      name={field.name}
      type={type}
      value={(field.state.value as string) ?? ''}
      onBlur={field.handleBlur}
      onChange={(e) => field.handleChange(e.target.value)}
      title={error}
      aria-invalid={!!error}
      className={cn(
        'h-7 w-full min-w-0 border-0 bg-transparent px-1.5 py-0.5 font-mono text-xs text-foreground placeholder:text-muted-foreground/50',
        'focus:bg-accent/20 focus:outline-none focus:ring-1 focus:ring-primary rounded-none',
        'aria-invalid:bg-destructive/10 aria-invalid:ring-1 aria-invalid:ring-destructive',
        'text-primary print:text-black',
        className,
      )}
      {...props}
    />
  )
}

export const SheetNumberInput = ({
  field,
  className,
  ...props
}: {
  field: AnyFieldApi
  className?: string
} & Omit<
  React.ComponentProps<'input'>,
  'value' | 'onBlur' | 'name' | 'id' | 'type'
>) => {
  const error = field.state.meta.isTouched ? firstError(field) : undefined

  return (
    <input
      id={field.name}
      name={field.name}
      type="number"
      step="any"
      inputMode="decimal"
      value={(field.state.value as number | null) ?? ''}
      onBlur={field.handleBlur}
      onChange={(e) =>
        field.handleChange(
          e.target.value === '' ? null : Number(e.target.value),
        )
      }
      title={error}
      aria-invalid={!!error}
      className={cn(
        'h-7 w-full min-w-0 border-0 bg-transparent px-1.5 py-0.5 text-foreground placeholder:text-muted-foreground/50 font-mono',
        'focus:bg-accent/20 focus:outline-none focus:ring-1 focus:ring-primary rounded-none',
        'aria-invalid:bg-destructive/10 aria-invalid:ring-1 aria-invalid:ring-destructive',
        'text-primary print:text-black',
        className,
      )}
      {...props}
    />
  )
}

export const SheetEvennessInput = ({
  field,
  className,
}: {
  field: AnyFieldApi
  className?: string
}) => {
  const error = field.state.meta.isTouched ? firstError(field) : undefined
  const value = (field.state.value as string) ?? ''
  const isRata = value.trim().toUpperCase() === 'RATA'

  return (
    <div className="flex w-full items-center gap-1 font-mono">
      <input
        id={field.name}
        name={field.name}
        value={value}
        onBlur={field.handleBlur}
        onChange={(e) => field.handleChange(e.target.value)}
        title={error}
        aria-invalid={!!error}
        className={cn(
          'h-7 w-full min-w-0 border-0 bg-transparent px-1.5 py-0.5 text-xs text-primary! placeholder:text-muted-foreground/50',
          'focus:bg-accent/20 focus:outline-none focus:ring-1 focus:ring-primary rounded-none',
          'aria-invalid:bg-destructive/10 aria-invalid:ring-1 aria-invalid:ring-destructive',
          'dark:text-zinc-100 print:text-black',
          className,
        )}
      />
      <button
        type="button"
        tabIndex={-1}
        onClick={() => field.handleChange('RATA')}
        className={cn(
          'h-5 px-1.5 text-[10px] font-bold rounded-xs transition-colors shrink-0',
          isRata
            ? 'bg-primary text-primary-foreground'
            : 'border border-foreground/30 hover:bg-muted text-muted-foreground',
          'print:border-black print:text-black',
        )}
      >
        RATA
      </button>
    </div>
  )
}

export const SheetDatePicker = ({
  field,
  className,
  inputClassName,
  id,
}: {
  field: AnyFieldApi
  className?: string
  inputClassName?: string
  id?: string
}) => {
  const valueStr = (field.state.value as string) ?? ''

  let dateValue: Date | undefined = undefined
  if (valueStr) {
    const parts = valueStr.split('-').map(Number)
    if (parts.length === 3 && parts[0] && parts[1] && parts[2]) {
      const parsed = new Date(parts[0], parts[1] - 1, parts[2])
      if (isValid(parsed)) {
        dateValue = parsed
      }
    }
  }

  return (
    <DatePicker
      id={id ?? field.name}
      value={dateValue}
      className={className}
      inputClassName={cn(
        'h-7 w-full text-xs! border-0 bg-transparent! px-1.5 py-0.5 font-mono text-foreground placeholder:text-muted-foreground/50 shadow-none',
        'focus:bg-accent/20 focus:outline-none focus:ring-1 focus:ring-primary rounded-none',
        'aria-invalid:bg-destructive/10 aria-invalid:ring-1 aria-invalid:ring-destructive',
        'text-primary print:text-black',
        inputClassName,
      )}
      onChange={(selectedDate) => {
        if (selectedDate && isValid(selectedDate)) {
          field.handleChange(format(selectedDate, 'yyyy-MM-dd'))
        } else {
          field.handleChange('')
        }
      }}
    />
  )
}

export const SheetTextarea = ({
  field,
  className,
  rows = 3,
  ...props
}: {
  field: AnyFieldApi
  className?: string
} & Omit<
  React.ComponentProps<'textarea'>,
  'value' | 'onChange' | 'onBlur' | 'name' | 'id'
>) => {
  const error = field.state.meta.isTouched ? firstError(field) : undefined
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const value = (field.state.value as string) ?? ''

  useEffect(() => {
    const textarea = textareaRef.current
    if (!textarea) return

    textarea.style.height = 'auto'
    textarea.style.height = `${textarea.scrollHeight}px`
  }, [value])

  return (
    <textarea
      ref={textareaRef}
      id={field.name}
      name={field.name}
      rows={rows}
      value={value}
      onBlur={field.handleBlur}
      onChange={(e) => field.handleChange(e.target.value)}
      title={error}
      aria-invalid={!!error}
      className={cn(
        'w-full min-w-0 resize-none overflow-hidden border-0 bg-transparent px-1.5 py-1 text-xs leading-5 font-mono text-primary placeholder:text-muted-foreground/50',
        'rounded-none focus:bg-accent/20 focus:outline-none focus:ring-1 focus:ring-primary',
        'aria-invalid:bg-destructive/10 aria-invalid:ring-1 aria-invalid:ring-destructive',
        'print:text-black',
        className,
      )}
      {...props}
    />
  )
}

type RadioButtonOption = { value: string; label: string }

type SheetRadioButtonGroupProps = {
  name: string
  value: string
  options: ReadonlyArray<RadioButtonOption>
  onChange: (value: string) => void
  onBlur?: () => void
  disabled?: boolean
  className?: string
}

export const SheetRadioButtonGroup = ({
  name,
  value,
  options,
  onChange,
  onBlur,
  disabled,
  className,
}: SheetRadioButtonGroupProps) => (
  <div
    role="radiogroup"
    className={cn(
      'inline-flex overflow-hidden rounded-md border border-foreground/60 dark:border-zinc-500 print:border-black',
      className,
    )}
  >
    {options.map((opt) => (
      <label
        key={opt.value}
        className={cn(
          'relative cursor-pointer select-none px-3 py-0.5 text-center font-mono text-xs font-bold transition-colors sm:text-sm',
          'border-l border-foreground/60 first:border-l-0 dark:border-zinc-500 print:border-black',
          'hover:bg-muted/60',
          'has-checked:bg-primary has-checked:text-primary-foreground',
          'has-focus-visible::ring-2 has-focus-visible::ring-primary has-focus-visible::ring-inset',
          'has-disabled::cursor-not-allowed has-disabled::opacity-50',
        )}
      >
        <input
          type="radio"
          className="sr-only"
          name={name}
          value={opt.value}
          checked={value === opt.value}
          disabled={disabled}
          onChange={() => onChange(opt.value)}
          onBlur={onBlur}
        />
        {opt.label}
      </label>
    ))}
  </div>
)
