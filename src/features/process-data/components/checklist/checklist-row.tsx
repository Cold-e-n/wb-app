import { CHECK_COLUMNS } from '../../helpers/checklist-items'
import type { ChecklistItem } from '../../helpers/checklist-items'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'
import { Check, Minus } from 'lucide-react'

export const CHECKLIST_LINE =
  'border-foreground/60 dark:border-zinc-700 print:border-black'

// 1 kolom teks + 5 kolom centang (C1..C5). Harus sama dengan CHECK_COLUMNS.length
export const CHECK_GRID = 'grid grid-cols-[1fr_repeat(5,2.25rem)]'

type ChecklistRowProps = {
  item: ChecklistItem
  data: WarpingProcessFormValues
}

export const ChecklistRow = ({ item, data }: ChecklistRowProps) => {
  const value = item.getValue?.(data) ?? ''

  return (
    <div className={cn(CHECK_GRID, 'min-h-7 border-t', CHECKLIST_LINE)}>
      <div className="flex flex-wrap items-center justify-between shrink-0 gap-x-3 px-2 py-1 text-xs font-bold leading-tight tracking-tight">
        <span>{item.text}</span>
        {value && (
          <span className="whitespace-pre-line font-mono font-semibold text-primary lg:pr-10 print:text-black">
            {value}
          </span>
        )}
      </div>

      {CHECK_COLUMNS.map((col, i) => (
        <div
          key={col}
          className={cn('border-l py-1 text-center', CHECKLIST_LINE)}
        >
          {i === 0 && (
            <div className="flex items-center justify-center">
              {item.checkByValue && !value ? (
                <Minus className="h-4 w-4" />
              ) : (
                <Check className="h-4 w-4" />
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
