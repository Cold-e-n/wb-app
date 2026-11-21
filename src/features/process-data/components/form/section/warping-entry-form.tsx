import { useStore } from '@tanstack/react-form'
import { ChevronsDown } from 'lucide-react'
import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import {
  addMinutesToTime,
  calculateFinishTime,
  SECTION_GAP_MINUTES,
} from '@/features/process-data/helpers/wb-process-data'
import { getCutmarkPositions } from '@/lib/cutmark'
import { cn } from '@/lib/utils'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

import {
  SheetNumberInput,
  SheetTextarea,
  SheetTextInput,
} from '../../sheet/sheet-components'

const th =
  'border-r border-foreground/60 px-1.5 py-[10.5px] text-center text-[11px] dark:border-zinc-700 print:border-black'

const td =
  'border-r border-foreground/60 px-0 dark:border-zinc-700 print:border-black'

const noCalendarPicker = '[&::-webkit-calendar-picker-indicator]:hidden'

export const WarpingEntryForm = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,

  render: ({ form }) => {
    const cutmark = useStore(form.store, (s) => s.values.cutMark)
    const cutmarkRows = getCutmarkPositions(cutmark)

    // Menghitung finish time berdasarkan nilai terbaru.
    const updateFinishTime = (index: number): string => {
      const startTime = form.getFieldValue(
        `sections[${index}].startTime` as const,
      )
      const length = Number(form.getFieldValue('sectionLength'))
      const speed = Number(
        form.getFieldValue(`sections[${index}].speedMpm` as const),
      )

      if (
        !startTime ||
        !Number.isFinite(length) ||
        length <= 0 ||
        !Number.isFinite(speed) ||
        speed <= 0
      ) {
        form.setFieldValue(`sections[${index}].finishTime` as const, '')
        return ''
      }

      const finishTime = calculateFinishTime(startTime, length, speed) ?? ''
      form.setFieldValue(`sections[${index}].finishTime` as const, finishTime)
      return finishTime
    }

    // Isi startTime baris-baris setelah `index` dari finishTime baris sebelumnya + jeda
    const cascadeNext = (index: number, finishTime: string) => {
      const total = form.getFieldValue('sections').length
      let prevFinish = finishTime

      for (let i = index + 1; i < total; i++) {
        if (!prevFinish) break // rantai putus: baris di bawahnya dibiarkan apa adanya
        form.setFieldValue(
          `sections[${i}].startTime` as const,
          addMinutesToTime(prevFinish, SECTION_GAP_MINUTES),
        )
        prevFinish = updateFinishTime(i)
      }
    }

    // Hitung ulang finishTime baris `index`, lalu rambatkan ke bawah
    const recalcFrom = (index: number) =>
      cascadeNext(index, updateFinishTime(index))

    // Mengisi semua baris dengan nilai dari baris pertama.
    const fillDown = (key: 'circumferenceMm' | 'speedMpm') => {
      const current = form.getFieldValue('sections')
      const first = current[0]?.[key]

      if (first == null) return

      form.setFieldValue(
        'sections',
        current.map((row, i) => (i === 0 ? row : { ...row, [key]: first })),
      )

      // Hitung ulang finish time jika speed berubah.
      if (key === 'speedMpm') recalcFrom(0)
    }

    const fillDownButton = (key: 'circumferenceMm' | 'speedMpm') => (
      <button
        type="button"
        title="Isi semua baris dengan nilai baris 1"
        onClick={() => fillDown(key)}
        className="no-print inline-flex text-muted-foreground transition-colors hover:text-primary"
      >
        <ChevronsDown className="size-3.5" />
      </button>
    )

    return (
      <form.Field name="sections" mode="array">
        {(sectionsField) => {
          const rows = sectionsField.state.value

          return (
            <div className="flex h-full flex-col">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-xs print:text-black">
                  <thead>
                    <tr className="border-b border-foreground/60 bg-muted/40 font-bold tracking-wider dark:border-zinc-700 dark:bg-muted/20 print:border-black print:bg-neutral-100">
                      <th
                        className={`${th} w-(--section-no-w) min-w-(--section-no-w) max-w-(--section-no-w)`}
                      >
                        NO. SECTION
                      </th>

                      <th className={`${th} w-38`}>
                        <div className="flex items-center justify-center gap-1">
                          CIRCUM FERENCE (mm)
                          {fillDownButton('circumferenceMm')}
                        </div>
                      </th>

                      <th className={`${th} w-35`}>
                        <div className="flex items-center justify-center gap-1">
                          SPEED (m/min)
                          {fillDownButton('speedMpm')}
                        </div>
                      </th>

                      <th className={`${th} w-22.5`}>START JAM</th>
                      <th className={`${th} w-22.5`}>FINISH JAM</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-foreground/40 border-b border-foreground/40 dark:divide-zinc-700 dark:border-zinc-700 print:divide-black">
                    {rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="py-6 text-center text-xs italic text-muted-foreground"
                        >
                          Belum ada section. Isi &quot;Section&quot; pada LENGTH
                          / BEAM di atas.
                        </td>
                      </tr>
                    ) : (
                      rows.map((_, i) => (
                        <tr
                          key={i}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className={`${td} text-center text-xs font-bold`}>
                            {i + 1}
                          </td>

                          <td className={td}>
                            <form.Field
                              name={`sections[${i}].circumferenceMm` as const}
                            >
                              {(f) => (
                                <SheetNumberInput
                                  field={f}
                                  className="text-center"
                                />
                              )}
                            </form.Field>
                          </td>

                          <td className={td}>
                            <form.Field
                              name={`sections[${i}].speedMpm` as const}
                            >
                              {(f) => (
                                <SheetNumberInput
                                  field={f}
                                  className="text-center"
                                  onChange={(e) => {
                                    const value =
                                      e.target.value === ''
                                        ? null
                                        : Number(e.target.value)

                                    f.handleChange(value)

                                    recalcFrom(i)
                                  }}
                                />
                              )}
                            </form.Field>
                          </td>

                          <td className={td}>
                            <form.Field
                              name={`sections[${i}].startTime` as const}
                            >
                              {(f) => (
                                <SheetTextInput
                                  field={f}
                                  type="time"
                                  className={cn(
                                    'flex items-center justify-center text-center',
                                    noCalendarPicker,
                                  )}
                                  onChange={(e) => {
                                    const value = e.target.value

                                    f.handleChange(value)

                                    recalcFrom(i)
                                  }}
                                />
                              )}
                            </form.Field>
                          </td>

                          <td className={td}>
                            <form.Field
                              name={`sections[${i}].finishTime` as const}
                            >
                              {(f) => (
                                <SheetTextInput
                                  field={f}
                                  type="time"
                                  className={cn(
                                    'flex items-center justify-center text-center',
                                    noCalendarPicker,
                                  )}
                                  onChange={(e) => {
                                    f.handleChange(e.target.value)
                                    cascadeNext(i, e.target.value)
                                  }}
                                />
                              )}
                            </form.Field>
                          </td>
                        </tr>
                      ))
                    )}

                    {rows.length > 0 && (
                      <>
                        <tr>
                          <td
                            className={`${td} border-r-0 px-1 py-2 text-center font-bold`}
                          >
                            Cutmark
                          </td>
                        </tr>

                        {cutmarkRows.map((value, i) => (
                          <tr
                            key={`cm-${i}`}
                            className="bg-muted/20 print:bg-transparent"
                          >
                            <td
                              className={`${td} text-center text-[11px] font-bold`}
                            >
                              {i + 1}
                            </td>

                            <td
                              colSpan={4}
                              className="p-1.5 text-center font-mono text-xs text-primary"
                            >
                              {value}m
                            </td>
                          </tr>
                        ))}

                        <tr>
                          <td className={`${td} px-1`} colSpan={5}>
                            <form.Field name="sectionNotes">
                              {(f) => <SheetTextarea field={f} rows={3} />}
                            </form.Field>
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )
        }}
      </form.Field>
    )
  },
})
