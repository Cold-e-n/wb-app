import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

export const WarpingNotesSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    return (
      <section className="border-b-2 border-foreground/80 dark:border-zinc-700 print:border-black">
        <div className="grid grid-cols-1 divide-y divide-foreground/60 md:grid-cols-2 md:divide-x md:divide-y-0 dark:divide-zinc-700 print:divide-black">
          {/* Kolom kiri: keterangan benang warna */}
          <div className="flex flex-col">
            <div className="border-b border-foreground/40 bg-muted/20 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground dark:border-zinc-700 print:border-black">
              CATATAN (BENANG WARNA YANG MASUK/DIPAKAI) :
            </div>

            <form.AppField name="colorYarn">
              {(field) => (
                <field.SheetTextarea
                  rows={3}
                  className="min-h-24 flex-1 text-[13px]"
                />
              )}
            </form.AppField>
          </div>

          {/* Kolom kanan: catatan */}
          <div className="flex flex-col">
            <div className="border-b border-foreground/40 bg-muted/20 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground dark:border-zinc-700 print:border-black">
              Keterangan:
            </div>
            <div className="divide-y divide-foreground/40 p-0 dark:divide-zinc-700 print:divide-black">
              <form.AppField name="warpNotes">
                {(field) => (
                  <field.SheetTextarea
                    rows={3}
                    className="min-h-24 flex-1 text-[13px]"
                  />
                )}
              </form.AppField>
            </div>
          </div>
        </div>
      </section>
    )
  },
})
