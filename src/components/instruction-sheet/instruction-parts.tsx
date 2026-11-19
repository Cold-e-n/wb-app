import { cn } from '@/lib/utils'

export const InstructionWrapper = ({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) => (
  <div
    className={cn(
      'instruction-sheet-frame rounded-lg border border-border bg-card/50 shadow-md w-full mx-auto pl-10 pr-5 lg:pl-30 lg:pr-20 py-15',
      'print:pt-0 print:pb-0 print:m-0 print:border-none print:shadow-none print:bg-transparent print:p-0',
      className,
    )}
  >
    <div className={cn('print-wrap instruction-sheet')}>{children}</div>
  </div>
)

export const InstructionRow = ({
  label,
  labelJp,
  value,
  noBorder,
}: {
  label: string
  labelJp: string
  value?: React.ReactNode
  noBorder?: boolean
}) => (
  <div
    className={cn(
      'grid grid-cols-[14rem_11rem_1fr] lg:grid-cols-[14rem_15rem_1fr] print:grid-cols-[13.5rem_12.5rem_29.5rem] text-[13px] print:text-[17px]',
      noBorder ? 'border-x-0 border-b-0 items-center' : 'border-x border-b',
    )}
  >
    <div
      className={cn(
        'py-1 print:py-0.5 px-2 leading-snug',
        noBorder ? 'border-r-0' : 'border-r',
      )}
    >
      {label}
    </div>
    <div
      className={cn(
        'py-1 print:py-0.5 px-2 text-muted-foreground print:text-black leading-snug',
        noBorder ? 'border-r-0' : 'border-r',
      )}
    >
      {labelJp}
    </div>
    <div className="py-1 print:py-0.5 px-2 leading-snug">{value ?? ''}</div>
  </div>
)

export const InstructionSection = ({
  label,
  labelJp,
  remark,
  className,
  children,
}: {
  label: string
  labelJp: string
  remark?: string
  className?: string
  children: React.ReactNode
}) => (
  <div
    className={cn(
      'mt-2 print:mt-0 overflow-hidden text-[13px] print:text-[17px]',
      className,
    )}
  >
    <div
      className={cn(
        'grid grid-cols-[14rem_11rem_1fr] lg:grid-cols-[14rem_15rem_1fr] border-b',
      )}
    >
      <div className="py-1 px-2">({label})</div>
      <div className="py-1 px-2 text-muted-foreground print:text-black">
        [ {labelJp} ]
      </div>
      <div className="py-1 px-2 print:px-5 font-bold">
        <span
          className={cn(
            ['PIRINGAN BESAR', 'PIRINGAN KECIL'].some((pattern) =>
              remark?.includes(pattern),
            ) &&
              'underline px-3 py-1 bg-blue-200 text-black print:bg-blue-200 [print-color-adjust:exact]',
          )}
        >
          {remark ?? ''}
        </span>
      </div>
    </div>
    {children}
  </div>
)
