import { useStore } from '@tanstack/react-form'
import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { getNeYarn } from '@/lib/utils'

export const HeaderSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    const yarnType = useStore(form.store, (s) => s.values.yarnType)
    const neYarn = getNeYarn(yarnType)

    return (
      <header className="grid grid-cols-[1fr_2.5fr_1fr] border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
        {/* Top Left: Company */}
        <div className="flex flex-col justify-center font-mono text-xs! border-r border-foreground/60 p-2 sm:p-3 dark:border-zinc-700 print:border-black">
          <div className="flex justify-between items-center gap-1 md:gap-4 px-2 py-0.5 font-bold border-b dark:border-zinc-600 print:border-black">
            <span className="w-full min-w-0 text-center text-primary">
              {neYarn?.toFixed(2)}
            </span>
            <span>NeC</span>
          </div>

          <div className="flex items-center gap-1 px-2 py-0.5 font-bold border-b dark:border-zinc-600 print:border-black">
            <form.AppField name="dtex">
              {(field) => (
                <field.SheetNumber className="text-center" step="0.1" />
              )}
            </form.AppField>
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
            <form.AppField name="warpingMc">
              {(field) => (
                <field.SheetRadioButtonGroup
                  options={[
                    { value: 'benn', label: 'BENN' },
                    { value: 'karl', label: 'KARL' },
                  ]}
                />
              )}
            </form.AppField>
          </div>
        </div>

        {/* Top Right: ST. Box */}
        <div className="flex flex-col items-end justify-center font-mono border-l border-foreground/60 p-2 sm:p-3 dark:border-zinc-700 print:border-black">
          <div className="flex items-center gap-1 border border-foreground/80 px-2 py-0.5  text-xs sm:text-sm dark:border-zinc-600 print:border-black">
            <span>ST.</span>
            <form.AppField name="st">
              {(field) => <field.SheetText className="w-10 text-center" />}
            </form.AppField>
          </div>
        </div>
      </header>
    )
  },
})
