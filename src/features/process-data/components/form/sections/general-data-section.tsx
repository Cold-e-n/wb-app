import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import { WbNoOrderSelector } from '../wb-no-order-selector'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'
import { SheetCell } from '../../sheet/sheet-components'

const shiftGrid =
  'grid grid-cols-[130px_1fr_1fr_1fr] sm:grid-cols-[160px_1fr_1fr_1fr] lg:grid-cols-[235px_1fr_1fr_1fr]'

export const GeneralDataSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  props: {
    mode: 'create' as 'create' | 'edit',
  },
  render: function Render({ form, mode }) {
    return (
      <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
        {/* 2 Kolom Utama (Left & Right) */}
        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-foreground/60 dark:divide-zinc-700">
          {/* Kolom Kiri: 7 Baris */}
          <div className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
            <SheetCell label="WB. NO">
              <WbNoOrderSelector form={form} disabled={mode === 'edit'} />
            </SheetCell>

            <form.AppField name="weavingMcNo">
              {(field) => (
                <field.SheetCellText
                  label="WEAVING MC.#"
                  className="uppercase"
                />
              )}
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
    )
  },
})
