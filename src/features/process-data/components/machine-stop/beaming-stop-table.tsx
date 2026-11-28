import { useStore } from '@tanstack/react-form'
import { STOP_LINE, StopToggleCell } from './stop-toggle-cell'
import { withProcessDataAppForm } from '../../hooks/use-process-data-app-form'
import {
  BEAMING_STOP_POINTS,
  setStopCellValue,
  toggleStopCell,
} from '../../helpers/machine-stop-items'
import {
  MAX_ORDER_COUNT,
  getActiveBeamingRowCount,
} from '../../helpers/wb-process-data'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'

// POINT | KETERANGAN | No. | beam 1 | beam 2. Jumlah kolom beam = MAX_ORDER_COUNT (2)
const BEAMING_GRID =
  'grid grid-cols-[3rem_minmax(0,1fr)_3rem_repeat(2,minmax(4.5rem,6rem))]'

const BEAM_INDEXES = Array.from({ length: MAX_ORDER_COUNT }, (_, i) => i)

const head = 'flex items-center justify-center border-b border-r px-1 py-1'

/**
 * Stop mesin beaming: tabel POINT | KETERANGAN | No. + 1 kolom centang per beam.
 * Beam yang bisa diisi mengikuti jumlah order di WB-NO (sama seperti tabel Beaming).
 */
export const BeamingStopTable = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    const rows = useStore(form.store, (s) => s.values.beaming.rows)
    const wbNo = useStore(form.store, (s) => s.values.wbNo)

    const activeCount = getActiveBeamingRowCount(wbNo)
    const wbParts = (wbNo ?? '')
      .split('/')
      .map((part) => part.trim())
      .filter(Boolean)

    const toggle = (rowIndex: number, point: number) => {
      const path = `beaming.rows[${rowIndex}].machineStops` as const
      form.setFieldValue(path, toggleStopCell(form.getFieldValue(path), point))
    }

    const setValue = (
      rowIndex: number,
      point: number,
      value: number | null,
    ) => {
      const path = `beaming.rows[${rowIndex}].machineStops` as const
      form.setFieldValue(
        path,
        setStopCellValue(form.getFieldValue(path), point, value),
      )
    }

    return (
      <div className="overflow-x-auto p-3 text-xs print:text-black">
        <div className="min-w-120">
          <div className={BEAMING_GRID}>
            <div className={cn(head, 'border-l border-t font-bold', STOP_LINE)}>
              POINT
            </div>
            <div className={cn(head, 'border-t font-bold', STOP_LINE)}>
              KETERANGAN
            </div>
            <div className={cn(head, 'border-t font-bold', STOP_LINE)}>No.</div>
            {BEAM_INDEXES.map((i) => (
              <div
                key={i}
                className={cn(
                  head,
                  'flex-col border-t font-bold',
                  i >= activeCount && 'text-muted-foreground/60 invisible',
                  STOP_LINE,
                )}
              >
                <span>BEAM {i + 1}</span>
                {wbParts[i] && (
                  <span className="font-mono text-[10px] font-normal">
                    {wbParts[i]}
                  </span>
                )}
              </div>
            ))}

            {BEAMING_STOP_POINTS.map((point) => (
              <div key={point.no} className="contents">
                <div
                  className={cn(
                    'flex items-center justify-center border-b border-l border-r px-1 py-1 font-mono font-bold',
                    STOP_LINE,
                  )}
                >
                  {point.no}
                </div>
                <div
                  className={cn(
                    'flex items-center border-b border-r px-2 py-1',
                    STOP_LINE,
                  )}
                >
                  {point.text}
                </div>
                <div
                  className={cn(
                    'flex items-center justify-center border-b border-r px-1 py-1 font-mono font-bold',
                    STOP_LINE,
                  )}
                >
                  {point.no}
                </div>
                {BEAM_INDEXES.map((i) => (
                  <StopToggleCell
                    key={i}
                    className="h-full min-h-7"
                    variant={point.variant}
                    marked={String(point.no) in (rows[i]?.machineStops ?? {})}
                    value={rows[i]?.machineStops?.[String(point.no)]}
                    disabled={i >= activeCount || !rows[i]}
                    label={`Beam ${i + 1}, point ${point.no}`}
                    onToggle={() => toggle(i, point.no)}
                    onValueChange={(v) => setValue(i, point.no, v)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  },
})
