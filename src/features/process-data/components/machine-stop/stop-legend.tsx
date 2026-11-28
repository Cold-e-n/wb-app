import { STOP_LINE } from './stop-toggle-cell'
import type { StopPoint } from '../../helpers/machine-stop-items'
import { cn } from '@/lib/utils'

const LEGEND_GRID = 'grid grid-cols-[3.5rem_1fr]'

/** Tabel POINT | KETERANGAN di atas tiap kisi. */
export const StopLegend = ({
  points,
}: {
  points: ReadonlyArray<StopPoint>
}) => (
  <div className="text-xs p-3">
    <div
      className={cn(
        LEGEND_GRID,
        'border-b  bg-muted/20 font-bold print:bg-neutral-100',
        STOP_LINE,
      )}
    >
      <div className="border-l border-t px-2 py-1 text-center">POINT</div>
      <div className={cn('border-x border-t px-2 py-1 text-center', STOP_LINE)}>
        KETERANGAN
      </div>
    </div>

    {points.map((point) => (
      <div key={point.no} className={cn(LEGEND_GRID, 'border-b', STOP_LINE)}>
        <div className="border-l px-2 py-1 text-center font-mono font-bold">
          {point.no}
        </div>
        <div className={cn('border-x px-2 py-1', STOP_LINE)}>{point.text}</div>
      </div>
    ))}
  </div>
)
