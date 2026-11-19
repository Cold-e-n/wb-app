import { useInstructionsOrderContext } from './instructions-order-provider'
import type { InstructionContent } from '@/types/InstructionOrder'
import {
  getBeamWidthInch,
  getWarpingMachineLabel,
  getWeavingMachineLabel,
  isDoubleFabric,
  normalizeFabricWidth,
} from '@/lib/utils'
import { computeDisplayRollCount } from '@/calculations/InstructionOrder'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Separator } from '@/components/ui/separator'

const MetricCard = ({
  label,
  value,
  highlight = false,
}: {
  label: string
  value: React.ReactNode
  highlight?: boolean
}) => (
  <div
    className={`flex flex-col gap-1.5 p-3 rounded-lg border ${highlight ? 'bg-primary/5 border-primary/20' : 'bg-muted/50 border-border/50'}`}
  >
    <div className="flex items-center gap-2 text-muted-foreground">
      <span className="text-xs font-medium">{label}</span>
    </div>
    <div className="text-sm font-semibold font-jetbrains-mono">
      {value ?? '-'}
    </div>
  </div>
)

export const InstructionsOrderSummaryDialog = () => {
  const { open, setOpen, currentRow } = useInstructionsOrderContext()

  const isOpen = open === 'summary'

  if (!currentRow) return null

  const fc = currentRow.fabricConstruction
  const spec = fc.fabricSpec
  const content: InstructionContent | null = (() => {
    if (!currentRow.instructionContent) return null
    if (typeof currentRow.instructionContent === 'string') {
      try {
        return JSON.parse(currentRow.instructionContent)
      } catch {
        return null
      }
    }
    return currentRow.instructionContent
  })()

  const rollCount = content?.rollCount ?? fc.rollCount
  const displayRollCount = computeDisplayRollCount(
    rollCount,
    isDoubleFabric(spec.fabric.name),
  )

  const isBennKm = fc.warpingMachine === 'BENN_KM'

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(openDialog) => !openDialog && setOpen(null)}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <div className="flex items-center justify-between pr-6">
            <DialogTitle className="text-2xl font-bold tracking-tight">
              WB-{currentRow.wbNo}
            </DialogTitle>
          </div>
        </DialogHeader>

        <div className="mt-2 space-y-6">
          {/* Mesin Section */}
          <div className="grid grid-cols-2 gap-4">
            <MetricCard
              label="Mesin Weaving"
              value={`#${getWeavingMachineLabel(currentRow.weavingMachine)}`}
            />
            <MetricCard
              label="Mesin Warping"
              value={getWarpingMachineLabel(fc.warpingMachine)}
            />
          </div>

          <Separator />

          {/* Kain Details Section */}
          <div>
            <div className="bg-muted/30 p-4 rounded-xl border border-border/50">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="text-xs text-muted-foreground block mb-1">
                    Kode Kain
                  </span>
                  <span className="font-semibold text-foreground">
                    {spec.fabric.name.replace('(PICANOL)', '').trim()}
                  </span>
                </div>

                <div>
                  <span className="text-xs text-muted-foreground block mb-1">
                    Spek
                  </span>
                  <span className="font-semibold text-primary font-jetbrains-mono bg-primary/10 px-2 py-0.5 rounded">
                    {normalizeFabricWidth(spec.fabric.name, spec.width)} ×{' '}
                    {spec.length.toLocaleString('en-US')}m × {displayRollCount}R
                  </span>
                </div>

                <div>
                  <span className="text-xs text-muted-foreground block mb-1">
                    Benang Lusi
                  </span>
                  <div className="flex items-center gap-1.5 font-medium">
                    {spec.warpYarn.name || '-'}
                  </div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground block mb-1">
                    Benang Pakan
                  </span>
                  <div className="flex items-center gap-1.5 font-medium">
                    {spec.weftYarn.name || '-'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <Separator />

          {/* Warping Details Section */}
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {content?.cone !== undefined && (
                <MetricCard
                  label="Jumlah Cones"
                  value={
                    Array.isArray(content.cone)
                      ? content.cone.join(' + ') + ' cones'
                      : `${content.cone} cones`
                  }
                />
              )}
              {content?.section !== undefined && (
                <MetricCard
                  label={isBennKm ? 'Jumlah Section' : 'Jumlah Beam'}
                  value={`${content.section} ${isBennKm ? 'section' : 'beam'}`}
                />
              )}
              {content?.sectionLength !== undefined && (
                <MetricCard
                  label="Panjang Benang"
                  value={`${Number(content.sectionLength).toLocaleString('en-US')} m`}
                />
              )}
              <MetricCard
                label="Lebar Beam"
                value={`${Number(getBeamWidthInch(fc))}'' (${fc.beamWidth.toLocaleString('en-Us')} mm)`}
              />
              <MetricCard label="Cut Mark" value={fc.cutmarkValue || '-'} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
