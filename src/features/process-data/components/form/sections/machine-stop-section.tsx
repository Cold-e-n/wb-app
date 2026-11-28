import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import { SheetFrame, SheetSectionHeader } from '../../sheet/sheet-components'
import { StopLegend } from '../../machine-stop/stop-legend'
import { SectionStopMatrix } from '../../machine-stop/section-stop-matrix'
import { BeamingStopTable } from '../../machine-stop/beaming-stop-table'
import {
  CHANGEOVER_STOP_POINTS,
  WARPING_STOP_POINTS,
} from '../../../helpers/machine-stop-items'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

/**
 * Tab Stop Mesin (lembar Stop Mesin di Workbook2.xlsx).
 * Satu form dengan tab Data Proses, jadi ikut tersimpan lewat submit, draft, dan auto save.
 */
export const MachineStopSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    return (
      <SheetFrame className="print:break-inside-avoid">
        <SheetSectionHeader
          title="(A) Stop mesin berikut keterangan (Warping)"
          className="flex justify-center"
        />
        <StopLegend points={WARPING_STOP_POINTS} />
        <SheetSectionHeader
          title="Warping beam / section"
          className="flex justify-center"
        />
        <SectionStopMatrix
          form={form}
          stopKey="machineStops"
          points={WARPING_STOP_POINTS}
          variant="number"
          showEmptyHint
        />

        <SheetSectionHeader
          title="(B) Stop mesin pergantian beam / section (loss time) berikut keterangannya"
          className="flex justify-center"
        />
        <StopLegend points={CHANGEOVER_STOP_POINTS} />
        <SheetSectionHeader
          title="Warping beam / section"
          className="flex justify-center"
        />
        <SectionStopMatrix
          form={form}
          stopKey="changeoverStops"
          points={CHANGEOVER_STOP_POINTS}
          variant="number"
          showEmptyHint={false}
        />

        <SheetSectionHeader
          title="Stop mesin berikut keterangan (Beaming)"
          className="flex justify-center"
        />
        <BeamingStopTable form={form} />
      </SheetFrame>
    )
  },
})
