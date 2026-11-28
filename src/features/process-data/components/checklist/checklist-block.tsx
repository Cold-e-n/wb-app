import { CHECK_COLUMNS } from '../../helpers/checklist-items'
import { CHECKLIST_LINE, CHECK_GRID, ChecklistRow } from './checklist-row'
import type { ChecklistItem } from '../../helpers/checklist-items'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'
import { SheetFrame } from '../sheet/sheet-components'

type ChecklistBlockProps = {
  title: string
  fabricName: string
  wbNo: string
  machine: string
  date: string
  operator: string
  items: Array<ChecklistItem>
  data: WarpingProcessFormValues
}

const InfoCell = ({
  label,
  value,
  className,
}: {
  label: string
  value: string
  className?: string
}) => (
  <div
    className={cn(
      'flex min-h-8 items-baseline gap-1.5 px-2 py-1 text-xs',
      className,
    )}
  >
    <span className="font-bold">{label}</span>
    <span className="font-mono font-semibold text-primary print:text-black">
      {value}
    </span>
  </div>
)

export const ChecklistBlock = ({
  title,
  fabricName,
  wbNo,
  machine,
  date,
  operator,
  items,
  data,
}: ChecklistBlockProps) => {
  return (
    <SheetFrame className="print:break-inside-avoid">
      {/* Judul + tanggal */}
      <div className={cn(CHECK_GRID)}>
        <h2 className="px-2 py-2 text-center text-[16px] font-bold">{title}</h2>
        <div
          className={cn(
            'col-span-5 flex items-baseline gap-1.5 border-l px-2 py-1.5 text-xs',
            CHECKLIST_LINE,
          )}
        >
          <span className="font-bold">Tgl:</span>
          <span className="font-mono font-semibold text-primary print:text-black">
            {date}
          </span>
        </div>
      </div>

      {/* Nama kain / WB / MC# + header kolom OK */}
      <div className={cn(CHECK_GRID, 'border-t', CHECKLIST_LINE)}>
        <div className="row-span-2 grid grid-cols-[1.8fr_1fr_1.4fr]">
          <InfoCell label="Nama Kain :" value={fabricName} />
          <InfoCell
            label="WB :"
            value={wbNo}
            className={cn('border-l', CHECKLIST_LINE)}
          />
          <InfoCell
            label="MC# :"
            value={machine}
            className={cn('border-l', CHECKLIST_LINE)}
          />
        </div>

        <div
          className={cn(
            'col-span-5 flex items-center justify-center border-l py-1 text-xs font-bold',
            CHECKLIST_LINE,
          )}
        >
          OK
        </div>

        {CHECK_COLUMNS.map((col) => (
          <div
            key={col}
            className={cn(
              'flex items-center justify-center border-l border-t py-1 text-[10px] font-bold',
              CHECKLIST_LINE,
            )}
          >
            {col}
          </div>
        ))}
      </div>

      {/* Daftar pengecekan */}
      {items.map((item) => (
        <ChecklistRow key={item.text} item={item} data={data} />
      ))}

      {/* Tanda tangan */}
      <div
        className={cn(
          'flex items-center justify-between border-t px-4 md:px-25 py-2 md:py-10',
          CHECKLIST_LINE,
        )}
      >
        <div className="flex flex-col items-center text-xs">
          <span className="font-bold">Tanda Tangan</span>
          <div className="grid grid-cols-1 items-center py-10 font-bold text-[14px] text-primary uppercase font-mono">
            {operator.split('/').map((name, i) => (
              <span key={`op-${i}`}>{name}</span>
            ))}
          </div>
          <span className="grid grid-cols-1 text-center font-semibold">
            (Operator Check List)
          </span>
        </div>
        <div className="flex flex-col items-center text-xs">
          <span className="font-bold">Tanda Tangan</span>
          <div className="h-12 md:h-25" />
          <span className="font-semibold">(Leader/Sub Leader)</span>
        </div>
      </div>
    </SheetFrame>
  )
}
