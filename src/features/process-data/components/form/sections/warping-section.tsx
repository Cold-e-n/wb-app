import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import { WarpingSectionRows } from './warping-section-rows'
import { WarpingNotesSection } from './warping-notes-section'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

export const WarpingSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    return (
      <>
        <section className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-foreground/60 dark:divide-zinc-700 print:divide-black border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          {/* Sisi Kiri: Parameter Warping */}
          <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
            {/* Row 1: TOTAL YARN / COMB & AWAL (mm) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="totalYarnPerComb">
                {(field) => (
                  <field.SheetCellText label="TOTAL YARN / COMB" unit="Helai" />
                )}
              </form.AppField>

              <form.AppField name="startEvenness">
                {(field) => <field.SheetCellEvenness label="AWAL (mm)" />}
              </form.AppField>
            </div>

            {/* Row 2: START DENSITY & D1 (m) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="startDensity">
                {(field) => (
                  <field.SheetCellNumber label="START DENSITY" unit="g/dm³" />
                )}
              </form.AppField>

              <form.AppField name="d1Length">
                {(field) => <field.SheetCellNumber label="D1 (m)" unit="m" />}
              </form.AppField>
            </div>

            {/* Row 3: MEASURED DENSITY & D2 (m) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="measuredDensity">
                {(field) => (
                  <field.SheetCellNumber
                    label="MEASURED DENSITY"
                    unit="g/dm³"
                  />
                )}
              </form.AppField>

              <form.AppField name="d2Length">
                {(field) => <field.SheetCellNumber label="D2 (m)" unit="m" />}
              </form.AppField>
            </div>

            {/* Row 4: DEVIATION DENSITY % & HARDNESS (Kgf) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="densityDeviation">
                {(field) => (
                  <field.SheetCellNumber label="DEVIATION DENSITY %" unit="%" />
                )}
              </form.AppField>

              <form.AppField name="hardness">
                {(field) => <field.SheetCellText label="HARDNESS (Kgf)" />}
              </form.AppField>
            </div>

            {/* Row 5: COMPACTION FACTOR & AKHIR (mm) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="compactionFactor">
                {(field) => <field.SheetCellNumber label="COMPACTION FACTOR" />}
              </form.AppField>

              <form.AppField name="endEvenness">
                {(field) => <field.SheetCellEvenness label="AKHIR (mm)" />}
              </form.AppField>
            </div>

            {/* Row 6: CREEL TENSION */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="creelTension">
                {(field) => (
                  <field.SheetCellNumber label="CREEL TENSION" unit="cN" />
                )}
              </form.AppField>
            </div>

            {/* Row 7: CUT MARK */}
            <form.AppField name="cutMark">
              {(field) => <field.SheetCellText label="CUT MARK" />}
            </form.AppField>

            {/* Row 8: AXIAL FEED (1 & 2) */}
            <div className="grid grid-cols-[20%_1fr] divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              {/* Label kiri */}
              <div className="flex items-center px-2 text-xs font-medium">
                AXIAL FEED
              </div>

              {/* Input kanan */}
              <div className="grid grid-rows-2 divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black text-xs">
                <div className="flex items-center space-x-3 px-2 py-1">
                  <span>1.</span>
                  <form.AppField name="axialFeed[0]">
                    {(field) => <field.SheetNumber className="md:w-[25%]" />}
                  </form.AppField>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    mm/R
                  </span>
                </div>

                <div className="flex items-center space-x-3 px-2 py-1">
                  <span>2.</span>
                  <form.AppField name="axialFeed[1]">
                    {(field) => <field.SheetNumber className="md:w-[25%]" />}
                  </form.AppField>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    mm/R
                  </span>
                </div>
              </div>
            </div>

            {/* Row 9: END DENSITY */}
            <form.AppField name="endDensity">
              {(field) => (
                <field.SheetCellNumber
                  label="END DENSITY"
                  unit="/cm"
                  className="md:w-[28%]"
                />
              )}
            </form.AppField>

            {/* Row 10: SECTION WIDTH */}
            <div className="grid grid-cols-[20%_1fr] divide-x divide-foreground/40 border-t border-foreground/60 dark:divide-zinc-700 dark:border-zinc-700">
              {/* Label kiri */}
              <div className="flex items-center px-2 text-xs font-bold">
                SECTION WIDTH
              </div>

              {/* Input kanan */}
              <div className="grid grid-rows-3 divide-y divide-foreground/40 text-xs dark:divide-zinc-700 print:divide-black">
                {/* PANEL */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <form.AppField name="sectionWidth.panel">
                    {(field) => (
                      <field.SheetCellNumber
                        label="Panel"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                      />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidthPanel">
                    {(field) => (
                      <field.SheetCellNumber
                        label="P"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                        readOnly
                      />
                    )}
                  </form.AppField>
                </div>

                {/* DRUM */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <form.AppField name="sectionWidth.drum">
                    {(field) => (
                      <field.SheetCellNumber
                        label="Drum"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                      />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidthDrum">
                    {(field) => (
                      <field.SheetCellNumber
                        label="D"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                      />
                    )}
                  </form.AppField>
                </div>

                {/* GAP */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <form.AppField name="sectionWidth.gap">
                    {(field) => (
                      <field.SheetCellNumber
                        label="GAP"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                        step="0.1"
                      />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidth">
                    {(field) => (
                      <field.SheetCellNumber
                        label="B"
                        unit="mm"
                        labelClassName="md:w-[25%]"
                      />
                    )}
                  </form.AppField>
                </div>
              </div>
            </div>

            {/* Row 11: TOTAL LUSI */}
            <form.AppField name="totalEnds">
              {(field) => (
                <field.SheetCellNumber
                  label="TOTAL LUSI"
                  unit="Helai"
                  className="md:w-[25%]"
                />
              )}
            </form.AppField>
          </div>

          {/* Sisi Kanan: Tabel Section */}
          <div className="flex flex-col">
            <WarpingSectionRows form={form} />
          </div>
        </section>

        <WarpingNotesSection form={form} />
      </>
    )
  },
})
