import { STOP_LINE, StopToggleCell } from './stop-toggle-cell'
import { STOP_BLOCK_SIZE } from '../../helpers/machine-stop-items'
import type { StopCellVariant } from './stop-toggle-cell'
import type { StopPoint } from '../../helpers/machine-stop-items'
import type { StopCells } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'

export type StopGridColumn = {
  /** Index section (mulai 0) di form; dipakai sebagai id kolom. */
  id: number
  header: string
  disabled: boolean
  /** Isi kotak kolom ini: key = nomor POINT, value = angka atau null (dicentang). */
  selected: StopCells
}

type StopGridProps = {
  points: ReadonlyArray<StopPoint>
  columns: ReadonlyArray<StopGridColumn>
  /** Dipakai untuk label aksesibilitas, mis. "Section". */
  columnLabel: string
  /** Default untuk point yang tidak menentukan `variant` sendiri. Kosong = 'check'. */
  variant?: StopCellVariant
  onToggle: (columnId: number, point: number) => void
  onValueChange?: (
    columnId: number,
    point: number,
    value: number | null,
  ) => void
}

const headCell =
  'flex h-7 items-center justify-center border-b border-r border-t bg-muted/40 text-[11px] font-bold print:bg-neutral-100'

// Semua baris memakai template yang sama (20 kolom), jadi kolom selalu sejajar
// walau blok terakhir lebih pendek; track yang tidak terpakai dibiarkan kosong.
const ROW_STYLE = {
  gridTemplateColumns: `2.5rem repeat(${STOP_BLOCK_SIZE}, minmax(2.25rem, 1fr))`,
}

/**
 * Kisi POINT (baris) x SECTION (kolom) seperti di kertas.
 * Tiap baris adalah grid sendiri supaya item tidak mengalir ke baris lain (auto-placement)
 * saat jumlah kolom kurang dari STOP_BLOCK_SIZE.
 */
export const StopGrid = ({
  points,
  columns,
  columnLabel,
  variant,
  onToggle,
  onValueChange,
}: StopGridProps) => (
  <div className="overflow-x-auto">
    <div className="min-w-max">
      {/* Baris judul. Sudut kiri atas dibiarkan kosong, sama seperti kertas */}
      <div className="grid" style={ROW_STYLE}>
        <div />
        {columns.map((col, colIndex) => (
          <div
            key={col.id}
            className={cn(
              headCell,
              STOP_LINE,
              colIndex === 0 && 'border-l', // header kolom pertama menutup sisi kiri
              col.disabled && 'text-muted-foreground/60 invisible',
            )}
          >
            {col.header}
          </div>
        ))}
      </div>

      {points.map((point, pointIndex) => (
        <div key={point.no} className="grid" style={ROW_STYLE}>
          <div
            className={cn(
              'flex h-7 items-center justify-center border-b border-l border-r font-mono text-xs font-bold',
              STOP_LINE,
              pointIndex === 0 && 'border-t', // label point pertama menutup sisi atas
            )}
          >
            {point.no}
          </div>
          {columns.map((col) => (
            <StopToggleCell
              key={col.id}
              variant={point.variant ?? variant}
              marked={String(point.no) in col.selected}
              value={col.selected[String(point.no)]}
              disabled={col.disabled}
              label={`${columnLabel} ${col.header}, point ${point.no}`}
              onToggle={() => onToggle(col.id, point.no)}
              onValueChange={(v) => onValueChange?.(col.id, point.no, v)}
            />
          ))}
        </div>
      ))}
    </div>
  </div>
)
