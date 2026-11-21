import { useWbProcessDataForm } from '../../hooks/use-wb-process-data-form'
import {
  SheetCell,
  SheetDatePicker,
  SheetFrame,
  SheetNumberInput,
  SheetSectionHeader,
  SheetTextInput,
  SheetTextarea,
} from '../sheet/sheet-components'
import { WarpingEntryForm } from './section/warping-entry-form'
import { BeamingEntryForm } from './section/beaming-entry-form'
import { WbNoOrderSelector } from './wb-no-order-selector'
import { FormFooter } from './form-footer'
import { FormHeader } from './form-header'
import type { WbProcessData } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'

type ProcessDataFormProps = {
  mode?: 'create' | 'edit'
  initialData?: WbProcessData
}

export const WbProcessDataForm = ({
  mode = 'create',
  initialData,
}: ProcessDataFormProps) => {
  const { form, executeUpdate } = useWbProcessDataForm({ mode, initialData })

  const shiftGrid =
    'grid grid-cols-[130px_1fr_1fr_1fr] sm:grid-cols-[160px_1fr_1fr_1fr] lg:grid-cols-[235px_1fr_1fr_1fr]'

  return (
    <form
      className="w-full space-y-6 pb-20"
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        void form.handleSubmit()
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          e.preventDefault()
        }
      }}
    >
      <SheetFrame className="[--sheet-label-w:8rem] xl:[--sheet-label-w:9rem] [--section-no-w:6rem]">
        {/* FORM HEADER */}
        <FormHeader form={form} />

        {/* ==================== 2. DATA UMUM (HEADER TABLE) ==================== */}
        <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          {/* 2 Kolom Utama (Left & Right) */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-foreground/60 dark:divide-zinc-700 print:divide-black">
            {/* Kolom Kiri: 7 Baris */}
            <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="WB. NO">
                <WbNoOrderSelector form={form} disabled={mode === 'edit'} />
              </SheetCell>

              <form.AppField name="weavingMcNo">
                {(field) => <field.SheetCellText label="WEAVING MC.#" />}
              </form.AppField>

              <form.AppField name="fabricType">
                {(field) => <field.SheetCellText label="FABRIC TYPE" />}
              </form.AppField>

              <form.AppField name="spec">
                {(field) => <field.SheetCellText label="SPEC" />}
              </form.AppField>

              <form.AppField name="coneCount">
                {(field) => (
                  <field.SheetCellNumber
                    label="YARN TOTAL / CREEL"
                    unit="cones"
                  />
                )}
              </form.AppField>

              <SheetCell label="LENGTH / BEAM">
                <div className="flex justify-between items-center gap-1.5 w-full">
                  <form.AppField name="sectionLength">
                    {(field) => (
                      <field.SheetNumber className="text-center font-medium" />
                    )}
                  </form.AppField>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    m
                  </span>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    x
                  </span>
                  <form.AppField name="sectionCount">
                    {(field) => (
                      <field.SheetNumber className="text-center font-medium" />
                    )}
                  </form.AppField>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    Section
                  </span>
                </div>
              </SheetCell>

              <form.AppField name="totalLength">
                {(field) => (
                  <field.SheetCellNumber label="LENGTH TOTAL END" unit="m" />
                )}
              </form.AppField>
            </div>

            {/* Kolom Kanan: 7 Baris */}
            <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="yarnType">
                {(field) => <field.SheetCellText label="YARN TYPE" />}
              </form.AppField>

              <form.AppField name="yarnProdCode">
                {(field) => (
                  <field.SheetCellText
                    label="PROD. CODE OF YARN"
                    className="uppercase"
                  />
                )}
              </form.AppField>

              <form.AppField name="orderDate">
                {(field) => <field.SheetCellDatePicker label="ORDER DATE" />}
              </form.AppField>

              <form.AppField name="processDate">
                {(field) => <field.SheetCellDatePicker label="PROCESS DATE" />}
              </form.AppField>

              <form.AppField name="incomingYarnDate">
                {(field) => (
                  <field.SheetCellDatePicker label="INCOMING YARN DATE" />
                )}
              </form.AppField>

              <form.AppField name="twistingDate">
                {(field) => <field.SheetCellDatePicker label="TWISTING DATE" />}
              </form.AppField>

              <form.AppField name="combNo">
                {(field) => <field.SheetCellText label="COMB. NO." />}
              </form.AppField>
            </div>
          </div>

          {/* Baris 8: SHIFT (Full Width) */}
          <div
            className={cn(
              shiftGrid,
              'border-t border-foreground/60 text-xs dark:border-zinc-700 print:border-black',
            )}
          >
            <div className="flex items-center px-2 py-1 font-bold uppercase tracking-tight border-r border-foreground/60 dark:border-zinc-700 print:border-black">
              SHIFT :
            </div>
            <div className="flex items-center justify-center border-r border-foreground/60 px-2 py-1 font-semibold text-center text-[11px] dark:border-zinc-700 print:border-black">
              1 (PAGI)
            </div>
            <div className="flex items-center justify-center border-r border-foreground/60 px-2 py-1 font-semibold text-center text-[11px] dark:border-zinc-700 print:border-black">
              2 (SIANG)
            </div>
            <div className="flex items-center justify-center px-2 py-1 font-semibold text-center text-[11px]">
              3 (MALAM)
            </div>
          </div>

          {/* Baris 9: OPERATOR (Full Width) */}
          <div
            className={cn(
              shiftGrid,
              'border-t border-foreground/60 text-xs dark:border-zinc-700 print:border-black',
            )}
          >
            <div className="flex items-center px-2 py-1 font-bold uppercase tracking-tight border-r border-foreground/60 dark:border-zinc-700 print:border-black">
              OPERATOR :
            </div>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  'flex items-center px-1.5 py-0.5',
                  i < 2 &&
                    'border-r border-foreground/60 dark:border-zinc-700 print:border-black',
                )}
              >
                <span className="text-[11px] font-bold text-muted-foreground mr-1">
                  {i + 1}.
                </span>
                <form.AppField key={i} name={`operators[${i}]` as const}>
                  {(field) => (
                    <field.SheetText className="text-center uppercase" />
                  )}
                </form.AppField>
              </div>
            ))}
          </div>

          {/* Baris 10: PEMAKAIAN BENANG (Full Width) */}
          <div
            className={cn(
              shiftGrid,
              'border-t border-foreground/60 text-xs dark:border-zinc-700 print:border-black',
            )}
          >
            <div className="flex items-center px-2 py-1 font-bold uppercase tracking-tight border-r border-foreground/60 dark:border-zinc-700 print:border-black">
              PEMAKAIAN BENANG :
            </div>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className={cn(
                  'flex items-center px-1.5 py-0.5',
                  i < 2 &&
                    'border-r border-foreground/60 dark:border-zinc-700 print:border-black',
                )}
              >
                <form.AppField key={i} name={`yarnUsageNotes[${i}]` as const}>
                  {(field) => <field.SheetText />}
                </form.AppField>
              </div>
            ))}
          </div>
        </section>

        {/* ==================== 3. WARPING PROCESS & SECTIONS TABLE ==================== */}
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
                      <field.SheetCellNumber label="Panel" unit="mm" />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidthPanel">
                    {(field) => (
                      <field.SheetCellNumber label="P" unit="mm" readOnly />
                    )}
                  </form.AppField>
                </div>

                {/* DRUM */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <form.AppField name="sectionWidth.drum">
                    {(field) => (
                      <field.SheetCellNumber label="Drum" unit="mm" />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidthDrum">
                    {(field) => (
                      <field.SheetCellNumber label="B" unit="mm" readOnly />
                    )}
                  </form.AppField>
                </div>

                {/* GAP */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <form.AppField name="sectionWidth.gap">
                    {(field) => (
                      <field.SheetCellNumber label="GAP" unit="mm" step="0.1" />
                    )}
                  </form.AppField>

                  <form.AppField name="sectionWidth.beamWidth">
                    {(field) => <field.SheetCellNumber label="B" unit="mm" />}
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
            <WarpingEntryForm form={form} />
          </div>
        </section>

        {/* ==================== 4. CATATAN (Benang Warna Yang Masuk/Dipakai) ==================== */}
        <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          <SheetSectionHeader
            title="CATATAN (Benang Warna Yang Masuk/Dipakai) :"
            className="py-2"
          />
          <div className="grid grid-cols-1 divide-y divide-foreground/60 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-zinc-700 print:divide-black">
            {/* Kolom kiri: keterangan benang warna */}
            <div className="flex flex-col">
              <form.Field name="colorYarn">
                {(field) => (
                  <SheetTextarea
                    field={field}
                    rows={3}
                    className="min-h-24 flex-1 text-[13px]"
                  />
                )}
              </form.Field>
            </div>

            {/* Kolom kanan: catatan */}
            <div className="flex flex-col">
              <div className="border-b border-foreground/40 bg-muted/20 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground dark:border-zinc-700 print:border-black">
                Keterangan:
              </div>
              <div className="divide-y divide-foreground/40 p-0 dark:divide-zinc-700 print:divide-black">
                <form.Field name="warpNotes">
                  {(field) => (
                    <SheetTextarea
                      field={field}
                      rows={3}
                      className="min-h-24 flex-1 text-[13px]"
                    />
                  )}
                </form.Field>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== 5. BEAMING SECTION ==================== */}
        <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          <div className="grid grid-cols-3 gap-3 sm:gap-6 font-normal normal-case text-xs pt-2 px-2">
            <div className="flex items-center gap-1.5">
              <span className="font-bold uppercase">BEAMING OPERATOR :</span>
              <form.Field name="beaming.operator">
                {(field) => (
                  <input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-6 w-[50%] border-b border-foreground/50 bg-transparent px-1 text-xs focus:outline-none focus:border-primary text-primary uppercase font-mono"
                  />
                )}
              </form.Field>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold uppercase">SHIFT :</span>
              <form.Field name="beaming.shift">
                {(field) => (
                  <input
                    id={field.name}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                    className="h-6 w-[30%] border-b border-foreground/50 bg-transparent px-1 text-xs uppercase text-primary font-mono focus:outline-none focus:border-primary"
                  />
                )}
              </form.Field>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-bold uppercase">PROCESS DATE :</span>
              <form.Field name="beaming.processDate">
                {(field) => (
                  <SheetDatePicker
                    field={field}
                    className="w-[50%]"
                    inputClassName="h-6 border-b border-foreground/50 rounded-none bg-transparent px-1 shadow-none"
                  />
                )}
              </form.Field>
            </div>
          </div>

          <div className="pt-5">
            <BeamingEntryForm form={form} />
          </div>
        </section>

        {/* ==================== 6. REMARK SECTION ==================== */}
        <section>
          <SheetSectionHeader title="REMARK" className="py-2" />

          <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-foreground/60 dark:divide-zinc-700 print:divide-black">
            <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="CUT MARK">
                <form.Field name="cutMark">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="SPEC">
                <form.Field name="spec">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="LEBAR BEAM" unit="mm">
                <form.Field name="sectionWidth.beamWidthPanel">
                  {(field) => (
                    <SheetNumberInput
                      field={field}
                      className="md:w-[10%]"
                      readOnly
                    />
                  )}
                </form.Field>
              </SheetCell>

              <div className="flex flex-col divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                {/* Baris 1 */}
                <div className="grid grid-cols-1 md:grid-cols-2 divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <SheetCell label="BENANG LUSI">
                    <form.Field name="remark.warpYarn">
                      {(field) => <SheetTextInput field={field} />}
                    </form.Field>
                  </SheetCell>

                  <SheetCell label="TOTAL HELAI LUSI" unit="Helai">
                    <form.Field name="totalEnds">
                      {(field) => <SheetNumberInput field={field} />}
                    </form.Field>
                  </SheetCell>
                </div>

                {/* Baris 2 */}
                <div className="grid grid-cols-1 md:grid-cols-2 divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <SheetCell label="BENANG PAKAN">
                    <form.Field name="remark.weftYarn">
                      {(field) => <SheetTextInput field={field} />}
                    </form.Field>
                  </SheetCell>

                  <SheetCell label="NO. BEAM">
                    <form.Field name="remark.beamNo">
                      {(field) => <SheetTextInput field={field} />}
                    </form.Field>
                  </SheetCell>
                </div>
              </div>

              <SheetCell label="COUNTER MANUAL" unit="m">
                <form.Field name="beaming.counterManual">
                  {(field) => (
                    <SheetNumberInput field={field} className="md:w-[10%]" />
                  )}
                </form.Field>
              </SheetCell>

              <SheetCell label="KETERANGAN" className="items-baseline">
                <form.Field name="beaming.beamNotes">
                  {(field) => (
                    <SheetTextarea
                      field={field}
                      rows={3}
                      className="min-h-24 text-[13px]"
                    />
                  )}
                </form.Field>
              </SheetCell>
            </div>
          </div>
        </section>
      </SheetFrame>

      {/* Form Footer */}
      <FormFooter form={form} mode={mode} onAutoSave={executeUpdate} />
    </form>
  )
}
