import type { CutmarkItem } from '@/types/Cutmark'
import type { DocWeavingReportOptions } from '@/types/InstructionSheet'
import { buildRollLabels } from '@/lib/instruction-sheet'

import { InstructionSection } from '@/components/instruction-sheet/instruction-parts'

export const InstructionWeavingReport = ({
  rollCount = 1,
  cutmarkValue,
  cutmarkPerRoll,
  options = {},
  isDoubleFabric,
  children,
}: {
  rollCount?: number
  cutmarkValue?: string | null
  cutmarkPerRoll?: Array<CutmarkItem>
  options?: DocWeavingReportOptions
  isDoubleFabric?: boolean
  children?: React.ReactNode
}) => {
  const remarkLabel =
    options.remarkLabel === false
      ? null
      : typeof options.remarkLabel === 'string'
        ? options.remarkLabel
        : 'Remark : '
  const rollLabels = buildRollLabels({
    cutmarkValue,
    cutmarkPerRoll,
    rollCount,
    isDoubleFabric,
  })

  return (
    <InstructionSection
      label="Laporan Weaving"
      labelJp="織機記入"
      className="mt-5 print:mt-7"
    >
      <div className="grid grid-cols-[25rem_1fr] lg:grid-cols-[29rem_1fr] print:grid-cols-[26rem_28.5rem] text-[13px] print:text-[15px]">
        <div className="border border-t-0">
          {Array.from({ length: 8 }, (_, i) => (
            <div
              key={i}
              className="flex space-x-1 border-b last:border-b-0 py-1 px-2 text-muted-foreground print:text-black"
            >
              <div className="flex items-center justify-center border w-5 h-5 rounded-full text-[12px]">
                {i + 1}
              </div>
              <div>{rollLabels[i]}</div>
            </div>
          ))}
        </div>

        <div className="border border-l-0 border-t-0">
          <div className="py-1 px-2 text-muted-foreground print:text-black text-[13px] print:text-[15px]">
            {remarkLabel}
          </div>

          <div className="py-1 px-2 print:pr-0">{children}</div>
        </div>
      </div>
    </InstructionSection>
  )
}
