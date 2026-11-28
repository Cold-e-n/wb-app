import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { SheetSectionHeader } from '../../sheet/sheet-components'

export const BeamingRemarkSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    return (
      <section>
        <SheetSectionHeader title="REMARK" className="py-2" />

        <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-foreground/60 dark:divide-zinc-700 print:divide-black">
          <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
            <form.AppField name="cutMark">
              {(field) => <field.SheetCellText label="CUT MARK" />}
            </form.AppField>

            <form.AppField name="spec">
              {(field) => <field.SheetCellText label="SPEC" />}
            </form.AppField>

            <form.AppField name="sectionWidth.beamWidthPanel">
              {(field) => (
                <field.SheetCellNumber
                  label="Lebar Beam"
                  unit="mm"
                  className="md:w-[10%]"
                  readOnly
                />
              )}
            </form.AppField>

            <div className="flex flex-col divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              {/* Baris 1 */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                <form.AppField name="yarnType">
                  {(field) => <field.SheetCellText label="BENANG LUSI" />}
                </form.AppField>

                <form.AppField name="totalEnds">
                  {(field) => (
                    <field.SheetCellNumber
                      label="TOTAL HELAI LUSI"
                      unit="Helai"
                      className="md:w-[25%]"
                    />
                  )}
                </form.AppField>
              </div>

              {/* Baris 2 */}
              <div className="grid grid-cols-1 md:grid-cols-2 divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                <form.AppField name="remark.weftYarn">
                  {(field) => <field.SheetCellText label="BENANG PAKAN" />}
                </form.AppField>

                <form.AppField name="remark.beamNo">
                  {(field) => <field.SheetCellText label="NO. BEAM" />}
                </form.AppField>
              </div>
            </div>

            <form.AppField name="beaming.counterManual">
              {(field) => (
                <field.SheetCellNumber
                  label="COUNTER MANUAL"
                  unit="m"
                  className="md:w-[10%]"
                />
              )}
            </form.AppField>

            <form.AppField name="beaming.beamNotes">
              {(field) => (
                <field.SheetCellTextarea
                  label="Keterangan"
                  cellClassName="items-baseline"
                  rows={3}
                  className="text-[13px] min-w-10"
                />
              )}
            </form.AppField>
          </div>
        </div>
      </section>
    )
  },
})
