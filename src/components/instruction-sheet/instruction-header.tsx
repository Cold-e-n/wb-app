import { format } from 'date-fns'
import { enUS } from 'date-fns/locale'

import type {
  InstructionHeaderOptions,
  InstructionSheetData,
} from '@/types/InstructionSheet'
import { cn, getWeavingMachineLabel } from '@/lib/utils'
import { isInstructionOrder, resolve } from '@/lib/instruction-sheet'

export const InstructionHeader = ({
  data,
  options = {},
}: {
  data: InstructionSheetData
  options?: Exclude<InstructionHeaderOptions, false>
}) => {
  const isOrder = isInstructionOrder(data)
  const fc = isOrder ? data.fabricConstruction : data
  const isBennKm = fc.warpingMachine === 'BENN_KM'

  const instructionNo = resolve(
    options.instructionNo,
    isOrder ? `WB - ${data.wbNo}` : `CONST-${fc.constructionId}`,
  )
  const instructionDate = resolve(
    options.instructionDate,
    format(
      new Date(
        isOrder
          ? data.instructionDate || data.createdAt || new Date()
          : (fc.createdAt ?? new Date()),
      ),
      'dd-MMM-yy',
      {
        locale: enUS,
      },
    ),
  )
  const weavingMachine = resolve(
    options.weavingMachine,
    isOrder ? getWeavingMachineLabel(data.weavingMachine) : '',
  )
  const warpingMachine = resolve(
    options.warpingMachine,
    isBennKm ? 'BENN/KARL' : 'MO/TSUDAKOMA',
  )

  const showTopRow = instructionNo.show || instructionDate.show
  const showMachineRow = weavingMachine.show || warpingMachine.show

  const headerRemarkParts = isOrder ? data.headerRemark?.split('|') : []

  const revisedPart = headerRemarkParts?.find((p) => p.startsWith('REVISED'))
  const hasRevised = !!revisedPart
  const [, revisedNote] = revisedPart?.split(':') ?? []

  const pickUpPart = headerRemarkParts?.find((p) => p.startsWith('NAIK'))
  const hasPickUp = !!pickUpPart

  return (
    <>
      {hasRevised && (
        <span
          className={cn(
            'text-left text-sm p-0 m-0 print:mb-3 font-black',
            'print:text-[#4F81BD] print:text-[18px] print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact] print:[-webkit-text-stroke:0.6px_currentColor]',
          )}
        >
          {revisedNote}
        </span>
      )}

      <div
        className={cn(
          'grid grid-cols-[14rem_1fr_11rem_10rem] lg:grid-cols-[14rem_1fr_15rem_10rem] items-center text-[13px] text-muted-foreground mb-3',
          'print:text-[15px] print:text-black print:mb-5 print:grid-cols-[14rem_17rem_12rem_11.5rem]',
        )}
      >
        <div />

        {hasRevised ? (
          <div className="text-center text-xl font-bold print:text-black">
            REVISED
          </div>
        ) : hasPickUp ? (
          <div className="text-center text-xl print:text-2xl font-bold print:text-black">
            {pickUpPart}
          </div>
        ) : (
          <div />
        )}

        {hasRevised && hasPickUp ? (
          <div className="text-center text-xl print:text-2xl font-bold print:text-black">
            {pickUpPart}
          </div>
        ) : (
          <div />
        )}

        <div className="text-right">F.PR.1</div>
      </div>

      {showTopRow && (
        <div className="print:-mt-5 overflow-hidden text-[13px]">
          {instructionNo.show && (
            <div
              className={cn(
                'grid grid-cols-[14rem_1fr_10rem_10rem] lg:grid-cols-[14rem_1fr_15rem_10rem] print:grid-cols-[13rem_15rem_3rem_12rem_12.5rem]',
              )}
            >
              <div className="py-1 px-2" />
              <div className="py-1 print:pb-0 px-2 text-center print:text-[14px]">
                Instruksi No.（整経指示番号）：
              </div>
              <div className="hidden print:block" />
              <div className="border-b py-1 print:pb-0 px-2 text-[18px] print:text-2xl text-center font-bold print:font-extrabold">
                {instructionNo.value}
              </div>
            </div>
          )}

          {instructionDate.show && (
            <div className="grid grid-cols-[14rem_1fr_10rem_10rem] lg:grid-cols-[14rem_1fr_15rem_10rem] print:grid-cols-[13rem_15rem_3rem_12rem_12.5rem]">
              <div className="py-1 px-2" />
              <div className="py-1 print:pb-0 px-2 text-center print:text-[14px]">
                Tanggal/Bulan Instruksi（指図月日）:
              </div>
              <div className="hidden print:block" />
              <div className="border-b py-1 print:pb-0 px-2 text-center print:text-[15px]">
                {instructionDate.value}
              </div>
            </div>
          )}
        </div>
      )}

      {showMachineRow && (
        <div className="mt-2 print:mt-0 overflow-hidden text-[13px] print:text-[15px]">
          <div className="grid grid-cols-[14rem_1fr_11rem_10rem] items-center lg:grid-cols-[14rem_1fr_15rem_10rem] print:grid-cols-[14rem_17rem_12rem_12.5rem]">
            {weavingMachine.show ? (
              <>
                <div className="py-1 px-2">Weaving Mesin No.（織機番号）：</div>
                <div
                  className={cn(
                    'border-b py-1 print:pb-0 px-2 text-[18px] print:text-2xl text-center font-bold',
                  )}
                >
                  #{weavingMachine.value}
                </div>
              </>
            ) : (
              <div className="col-span-2 border-r py-1 px-2" />
            )}
            {warpingMachine.show ? (
              <>
                <div className="py-1 text-center text-nowrap">
                  Warping/Beaming Mesin：
                </div>
                <div className="border-b py-1 print:pb-0 px-0 print:px-0 text-center print:text-xl">
                  {warpingMachine.value}
                </div>
              </>
            ) : (
              <div className="col-span-2 py-1 px-2" />
            )}
          </div>
        </div>
      )}
    </>
  )
}
