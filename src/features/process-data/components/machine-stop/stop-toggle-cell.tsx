import { Check } from 'lucide-react'
import type { StopCellVariant } from '../../helpers/machine-stop-items'
import { cn } from '@/lib/utils'

// Tipenya didefinisikan di helper (dipakai StopPoint); di-export ulang supaya import lama tetap jalan
export type { StopCellVariant }

export const STOP_LINE =
  'border-foreground/60 dark:border-zinc-700 print:border-black'

type StopToggleCellProps = {
  variant?: StopCellVariant
  /** Kotak terisi (dicentang, atau berisi angka). */
  marked: boolean
  /** Hanya dipakai variant "number". */
  value?: number | null
  disabled?: boolean
  label: string
  onToggle: () => void
  onValueChange?: (value: number | null) => void
  className?: string
}

const base = 'h-7 w-full border-b border-r text-primary print:text-black'
const focusCls =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-inset'
// invisible (bukan hidden): kotak tetap menempati slot grid, jadi baris lain tidak bergeser.
const disabledCls =
  'disabled:cursor-not-allowed disabled:bg-muted/40 dark:disabled:bg-muted/20 print:disabled:bg-transparent'

/** Satu kotak di kisi Stop Mesin: tombol centang atau input angka. */
export const StopToggleCell = ({
  variant = 'check',
  marked,
  value,
  disabled,
  label,
  onToggle,
  onValueChange,
  className,
}: StopToggleCellProps) => {
  if (variant === 'number') {
    return (
      <input
        type="number"
        inputMode="decimal"
        min={0}
        aria-label={label}
        disabled={disabled}
        value={value ?? ''}
        onChange={(e) =>
          onValueChange?.(e.target.value === '' ? null : Number(e.target.value))
        }
        className={cn(
          base,
          STOP_LINE,
          // <input> punya lebar bawaan (~20 karakter) yang ikut menentukan lebar track 1fr.
          // w-0 + min-w-full membuat lebarnya murni mengikuti track, sama seperti tombol.
          'w-0 min-w-full bg-transparent px-0 text-center font-mono text-xs hover:bg-accent/30',
          '[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
          focusCls,
          disabledCls,
          className,
          disabled && 'invisible',
        )}
      />
    )
  }

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={marked}
      aria-label={label}
      disabled={disabled}
      onClick={onToggle}
      className={cn(
        base,
        STOP_LINE,
        'flex items-center justify-center transition-colors hover:bg-accent/30',
        focusCls,
        disabledCls,
        className,
        disabled && 'invisible',
      )}
    >
      {marked && <Check className="size-4" aria-hidden />}
    </button>
  )
}