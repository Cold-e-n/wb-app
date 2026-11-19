import { useState } from 'react'
import { useStore } from '@tanstack/react-form'
import { clearDraft } from '../../helpers/form-draft'
import { useWbProcessDataForm } from '../../hooks/use-wb-process-data-form'
import { cn, getNeYarn } from '@/lib/utils'

import type { WbProcessData } from '@/types/WbProcessData'

import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { WarpingEntryForm } from './entry/warping-entry-form'
import { BeamingEntryForm } from './entry/beaming-entry-form'
import { WbNoOrderSelector } from './wb-no-order-selector'
import { AutoSaveController } from './auto-save-controller'
import {
  SheetFrame,
  SheetSectionHeader,
  SheetCell,
  SheetTextInput,
  SheetNumberInput,
  SheetEvennessInput,
  SheetDatePicker,
  SheetTextarea,
} from './sheet-components'
import { RotateCw } from 'lucide-react'

type ProcessDataFormProps = {
  mode?: 'create' | 'edit'
  initialData?: WbProcessData
}

export const WbProcessDataForm = ({
  mode = 'create',
  initialData,
}: ProcessDataFormProps) => {
  const { form, executeUpdate } = useWbProcessDataForm({ mode, initialData })
  const [resetOpen, setResetOpen] = useState(false)

  const yarnType = useStore(form.store, (s) => s.values.yarnType)
  const neYarn = getNeYarn(yarnType)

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
    >
      <SheetFrame className="[--sheet-label-w:8rem] xl:[--sheet-label-w:9rem] [--section-no-w:6rem]">
        {/* ==================== 1. TOP HEADER ==================== */}
        <header className="grid grid-cols-[1fr_2.5fr_1fr] border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          {/* Top Left: Company */}
          <div className="flex flex-col justify-center font-mono text-xs! border-r border-foreground/60 p-2 sm:p-3 dark:border-zinc-700 print:border-black">
            <div className="flex justify-between items-center gap-1 px-2 py-0.5 font-bold border-b dark:border-zinc-600 print:border-black">
              <span className="w-full min-w-0 text-center text-primary">
                {neYarn?.toFixed(2)}
              </span>
              <span>NeC</span>
            </div>

            <div className="flex items-center gap-1 px-2 py-0.5 font-bold border-b dark:border-zinc-600 print:border-black">
              <form.Field name="dtex">
                {(field) => (
                  <SheetNumberInput field={field} className="text-center" />
                )}
              </form.Field>
              <span>dtex</span>
            </div>
          </div>

          {/* Top Center: Title & Warping MC # */}
          <div className="flex flex-col items-center justify-center p-2 text-center sm:p-3">
            <h1 className="text-sm font-black tracking-wider uppercase sm:text-lg">
              WARPING / BEAMING PROCESS DATA
            </h1>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-xs font-bold uppercase sm:text-sm">
                WARPING MC. # :
              </span>
              <form.Field name="warpingMcNo">
                {(field) => (
                  <input
                    id={field.name}
                    name={field.name}
                    value={(field.state.value as string) ?? ''}
                    onChange={(e) => field.handleChange(e.target.value)}
                    onBlur={field.handleBlur}
                    className="w-24 font-mono text-primary uppercase border-b border-foreground/60 bg-transparent px-1 py-0.5 text-center text-xs font-bold focus:outline-none focus:border-primary sm:w-32 sm:text-sm dark:border-zinc-500"
                  />
                )}
              </form.Field>
            </div>
          </div>

          {/* Top Right: ST. Box & Form Ref */}
          <div className="flex flex-col items-end justify-center font-mono border-l border-foreground/60 p-2 sm:p-3 dark:border-zinc-700 print:border-black">
            <div className="flex items-center gap-1 border border-foreground/80 px-2 py-0.5  text-xs sm:text-sm dark:border-zinc-600 print:border-black">
              <span>ST.</span>
              <form.Field name="st">
                {(field) => (
                  <SheetTextInput field={field} className="w-10 text-center" />
                )}
              </form.Field>
            </div>
          </div>
        </header>

        {/* ==================== 2. DATA UMUM (HEADER TABLE) ==================== */}
        <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
          {/* 2 Kolom Utama (Left & Right) */}
          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-foreground/60 dark:divide-zinc-700 print:divide-black">
            {/* Kolom Kiri: 7 Baris */}
            <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="WB. NO">
                <WbNoOrderSelector form={form} disabled={mode === 'edit'} />
              </SheetCell>

              <SheetCell label="WEAVING MC. #">
                <form.Field name="weavingMcNo">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="FABRIC TYPE">
                <form.Field name="fabricType">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="SPEC">
                <form.Field name="spec">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="YARN TOTAL / CREEL" unit="cones">
                <form.Field name="coneCount">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="LENGTH / BEAM">
                <div className="flex justify-between items-center gap-1.5 w-full">
                  <form.Field name="sectionLength">
                    {(field) => (
                      <SheetNumberInput
                        field={field}
                        className="text-center font-medium"
                      />
                    )}
                  </form.Field>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    m
                  </span>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    x
                  </span>
                  <form.Field name="sectionCount">
                    {(field) => (
                      <SheetNumberInput
                        field={field}
                        className="text-center font-medium"
                      />
                    )}
                  </form.Field>
                  <span className="font-semibold text-muted-foreground print:text-black">
                    Section
                  </span>
                </div>
              </SheetCell>

              <SheetCell label="LENGTH TOTAL END" unit="m">
                <form.Field name="totalLength">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Kolom Kanan: 7 Baris */}
            <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="YARN TYPE">
                <form.Field name="yarnType">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="PROD. CODE OF YARN">
                <form.Field name="yarnProdCode">
                  {(field) => (
                    <SheetTextInput field={field} className="uppercase" />
                  )}
                </form.Field>
              </SheetCell>

              <SheetCell label="ORDER DATE">
                <form.Field name="orderDate">
                  {(field) => <SheetDatePicker field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="PROCESS DATE">
                <form.Field name="processDate">
                  {(field) => <SheetDatePicker field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="INCOMING YARN DATE">
                <form.Field name="incomingYarnDate">
                  {(field) => <SheetDatePicker field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="TWISTING DATE">
                <form.Field name="twistingDate">
                  {(field) => <SheetDatePicker field={field} />}
                </form.Field>
              </SheetCell>

              <SheetCell label="COMB. NO.">
                <form.Field name="combNo">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>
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
                <form.Field key={i} name={`operators[${i}]` as const}>
                  {(field) => (
                    <SheetTextInput
                      field={field}
                      className="text-center uppercase"
                    />
                  )}
                </form.Field>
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
                <form.Field key={i} name={`yarnUsageNotes[${i}]` as const}>
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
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
              <SheetCell label="TOTAL YARN / COMB" unit="Helai">
                <form.Field name="totalYarnPerComb">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>
              <SheetCell label="AWAL (mm)">
                <form.Field name="startEvenness">
                  {(field) => <SheetEvennessInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Row 2: START DENSITY & D1 (m) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="START DENSITY" unit="g/dm³">
                <form.Field name="startDensity">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
              <SheetCell label="D1 (m)" unit="m">
                <form.Field name="d1Length">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Row 3: MEASURED DENSITY & D2 (m) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="MEASURED DENSITY" unit="g/dm³">
                <form.Field name="measuredDensity">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
              <SheetCell label="D2 (m)" unit="m">
                <form.Field name="d2Length">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Row 4: DEVIATION DENSITY % & HARDNESS (Kgf) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="DEVIATION DENSITY %" unit="%">
                <form.Field name="densityDeviation">
                  {(field) => <SheetNumberInput field={field} step="0.1" />}
                </form.Field>
              </SheetCell>
              <SheetCell label="HARDNESS (Kgf)">
                <form.Field name="hardness">
                  {(field) => <SheetTextInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Row 5: COMPACTION FACTOR & AKHIR (mm) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="COMPACTION FACTOR">
                <form.Field name="compactionFactor">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
              <SheetCell label="AKHIR (mm)">
                <form.Field name="endEvenness">
                  {(field) => <SheetEvennessInput field={field} />}
                </form.Field>
              </SheetCell>
            </div>

            {/* Row 6: CREEL TENSION */}
            <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
              <SheetCell label="CREEL TENSION" unit="cN">
                <form.Field name="creelTension">
                  {(field) => <SheetNumberInput field={field} />}
                </form.Field>
              </SheetCell>
              <div className="p-1 text-xs text-muted-foreground flex items-center px-2">
                {/* Space for additional stamping or date */}
              </div>
            </div>

            {/* Row 7: CUT MARK */}
            <SheetCell label="CUT MARK">
              <form.Field name="cutMark">
                {(field) => <SheetTextInput field={field} />}
              </form.Field>
            </SheetCell>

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
                  <form.Field name="axialFeed[0]">
                    {(field) => (
                      <SheetNumberInput field={field} className="md:w-[25%]" />
                    )}
                  </form.Field>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    mm/R
                  </span>
                </div>

                <div className="flex items-center space-x-3 px-2 py-1">
                  <span>2.</span>
                  <form.Field name="axialFeed[1]">
                    {(field) => (
                      <SheetNumberInput field={field} className="md:w-[25%]" />
                    )}
                  </form.Field>
                  <span className="shrink-0 text-xs font-medium text-muted-foreground">
                    mm/R
                  </span>
                </div>
              </div>
            </div>

            {/* Row 9: END DENSITY */}
            <SheetCell
              label="END DENSITY (Ends/cm)"
              unit="/cm"
              className="py-3"
            >
              <form.Field name="endDensity">
                {(field) => (
                  <SheetNumberInput field={field} className="md:w-[28%]" />
                )}
              </form.Field>
            </SheetCell>

            {/* Row 10: SECTION WIDTH */}
            <div className="grid grid-cols-[20%_1fr] divide-x divide-foreground/40 border-t border-foreground/60 dark:divide-zinc-700 dark:border-zinc-700 print:divide-black print:border-black">
              {/* Label kiri */}
              <div className="flex items-center px-2 text-xs font-bold">
                SECTION WIDTH
              </div>

              {/* Input kanan */}
              <div className="grid grid-rows-3 divide-y divide-foreground/40 text-xs dark:divide-zinc-700 print:divide-black">
                {/* PANEL */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <SheetCell label="PANEL" unit="mm">
                    <form.Field name="sectionWidth.panel">
                      {(field) => <SheetNumberInput field={field} />}
                    </form.Field>
                  </SheetCell>
                  <SheetCell label="P" unit="mm" labelClassName="md:w-[25%]">
                    <form.Field name="sectionWidth.beamWidthPanel">
                      {(field) => <SheetNumberInput field={field} readOnly />}
                    </form.Field>
                  </SheetCell>
                </div>

                {/* DRUM */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <SheetCell label="DRUM" unit="mm">
                    <form.Field name="sectionWidth.drum">
                      {(field) => <SheetNumberInput field={field} />}
                    </form.Field>
                  </SheetCell>
                  <SheetCell label="D" unit="mm" labelClassName="md:w-[25%]">
                    <form.Field name="sectionWidth.beamWidthDrum">
                      {(field) => <SheetNumberInput field={field} />}
                    </form.Field>
                  </SheetCell>
                </div>

                {/* GAP */}
                <div className="grid grid-cols-2 divide-x divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                  <SheetCell label="GAP" unit="mm">
                    <form.Field name="sectionWidth.gap">
                      {(field) => <SheetNumberInput field={field} step="0.1" />}
                    </form.Field>
                  </SheetCell>
                  <SheetCell label="B" unit="mm" labelClassName="md:w-[25%]">
                    <form.Field name="sectionWidth.beamWidth">
                      {(field) => <SheetNumberInput field={field} />}
                    </form.Field>
                  </SheetCell>
                </div>
              </div>
            </div>

            {/* Row 11: TOTAL LUSI */}
            <SheetCell label="TOTAL LUSI" unit="Helai">
              <form.Field name="totalEnds">
                {(field) => (
                  <SheetNumberInput field={field} className="md:w-[25%]" />
                )}
              </form.Field>
            </SheetCell>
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
                    value={(field.state.value as string) ?? ''}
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
                    value={(field.state.value as string) ?? ''}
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

      {/* ==================== FOOTER ACTIONS (Sticky Bottom) ==================== */}
      <div className="sticky bottom-0 z-40 -mx-4 flex flex-wrap items-center justify-between gap-4 border-t bg-background/80 p-4 px-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] backdrop-blur-md sm:mx-0 sm:px-4 no-print">
        {mode === 'create' ? (
          <Button
            type="button"
            variant="outline"
            className="text-destructive hover:text-destructive!"
            onClick={() => setResetOpen(true)}
          >
            <RotateCw className="mr-2 h-4 w-4" /> Reset
          </Button>
        ) : (
          <div />
        )}

        <AutoSaveController
          form={form}
          mode={mode}
          onAutoSave={executeUpdate}
        />

        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button
              type="submit"
              disabled={isSubmitting}
              className="font-semibold shadow-sm"
            >
              {isSubmitting
                ? 'Menyimpan...'
                : mode === 'edit'
                  ? 'Simpan Perubahan'
                  : 'Buat Process Data'}
            </Button>
          )}
        </form.Subscribe>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Reset Form"
        desc="Semua data yang sudah diisi akan dihapus."
        cancelBtnText="Batal"
        confirmText="Reset"
        handleConfirm={() => {
          form.reset()
          clearDraft()
          setResetOpen(false)
        }}
      />
    </form>
  )
}
