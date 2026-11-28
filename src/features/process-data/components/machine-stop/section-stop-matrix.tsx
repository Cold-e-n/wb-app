import { useStore } from '@tanstack/react-form'
import { StopGrid } from './stop-grid'
import { withProcessDataAppForm } from '../../hooks/use-process-data-app-form'
import {
  getStopBlocks,
  setStopCellValue,
  toggleStopCell,
} from '../../helpers/machine-stop-items'
import type { StopCellVariant } from './stop-toggle-cell'
import type { StopPoint } from '../../helpers/machine-stop-items'
import type {
  WarpingProcessFormValues,
  WarpingStopKey,
} from '@/types/WbProcessData'

/**
 * Kisi stop mesin per section: (A) machineStops atau (B) changeoverStops.
 * Kolom mengikuti jumlah section di tab Data Proses; kalau section <= 20 sisa kolom
 * sampai 20 dinonaktifkan, kalau lebih blok terakhir berhenti di section terakhir.
 *
 * `variant` menentukan isi semua kotak di kisi ini: 'check' (centang) atau 'number' (angka).
 *
 * Isi kotak tidak dibuat sebagai field per kotak (bisa 100+ field), tapi dibaca dari store
 * dan ditulis lewat setFieldValue ke satu Record per section.
 */
export const SectionStopMatrix = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  props: {
    stopKey: 'machineStops' as WarpingStopKey,
    points: [] as ReadonlyArray<StopPoint>,
    variant: 'check' as StopCellVariant,
    /** Petunjuk "isi jumlah section" cukup ditampilkan sekali per halaman. */
    showEmptyHint: false,
  },
  render: function Render({ form, stopKey, points, variant, showEmptyHint }) {
    const sections = useStore(form.store, (s) => s.values.sections)

    const toggle = (index: number, point: number) => {
      const path = `sections[${index}].${stopKey}` as const
      form.setFieldValue(path, toggleStopCell(form.getFieldValue(path), point))
    }

    const setValue = (index: number, point: number, value: number | null) => {
      const path = `sections[${index}].${stopKey}` as const
      form.setFieldValue(
        path,
        setStopCellValue(form.getFieldValue(path), point, value),
      )
    }

    return (
      <div className="space-y-3 p-3">
        {showEmptyHint && sections.length === 0 && (
          <p className="no-print text-xs text-muted-foreground">
            Isi jumlah section di tab Data Proses untuk mengaktifkan kolom
            section.
          </p>
        )}

        {getStopBlocks(sections.length).map((indexes) => (
          <StopGrid
            key={indexes[0]}
            points={points}
            columnLabel="Section"
            variant={variant}
            columns={indexes.map((index) => ({
              id: index,
              header: String(index + 1),
              disabled: index >= sections.length,
              selected: sections[index]?.[stopKey] ?? {},
            }))}
            onToggle={toggle}
            onValueChange={setValue}
          />
        ))}
      </div>
    )
  },
})
