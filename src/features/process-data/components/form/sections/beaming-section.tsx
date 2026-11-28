import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import { BeamingSectionRows } from './beaming-section-rows'
import { BeamingRemarkSection } from './beaming-remark-section'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { SheetDatePicker } from '../../sheet/sheet-components'

export const BeamingSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    return (
      <>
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
            <BeamingSectionRows form={form} />
          </div>
        </section>

        <BeamingRemarkSection form={form} />
      </>
    )
  },
})
