import { useStore } from '@tanstack/react-form'
import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { cn } from '@/lib/utils'
import {
  calculateFinishTime,
  getActiveBeamingRowCount,
} from '@/features/process-data/helpers/wb-process-data'

import { Table } from '@/components/ui/table'

type BeamingRow = WarpingProcessFormValues['beaming']['rows'][number]

type BeamingColumn = {
  key: keyof BeamingRow
  type: 'number' | 'text' | 'time'
}

const COLUMNS: ReadonlyArray<BeamingColumn> = [
  { key: 'tension1', type: 'number' },
  { key: 'tension2', type: 'number' },
  { key: 'calcWarpTension', type: 'number' },
  { key: 'beamPressingForce', type: 'number' },
  { key: 'calcPressingForce', type: 'number' },
  { key: 'hardnessL', type: 'text' },
  { key: 'hardnessC', type: 'text' },
  { key: 'hardnessR', type: 'text' },
  { key: 'speedMpm', type: 'number' },
  { key: 'startTime', type: 'time' },
  { key: 'finishTime', type: 'time' },
  { key: 'shotEffect', type: 'number' },
]

const headRow =
  'border-y border-foreground/60 bg-muted/40 font-bold tracking-wider dark:border-zinc-700 dark:bg-muted/20 print:border-black print:bg-neutral-100'
const th =
  'border-r last:border-r-0 border-foreground/60 p-1 text-center dark:border-zinc-700 print:border-black'
const td =
  'border-r last:border-r-0 border-foreground/60 p-0 dark:border-zinc-700 print:border-black'
const noCalendarPicker = '[&::-webkit-calendar-picker-indicator]:hidden'

export const BeamingSectionRows = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,

  render: function Render({ form }) {
    // Hook harus dipanggil di top level Render
    const wbNo = useStore(form.store, (s) => s.values.wbNo)

    const orderCount = getActiveBeamingRowCount(wbNo)

    return (
      <form.Field name="beaming.rows" mode="array">
        {(rowsField) => {
          const rows = rowsField.state.value

          // Hitung ulang finishTime berdasarkan startTime, sectionLength, dan speedMpm
          const updateFinishTime = (index: number) => {
            const startTime = form.getFieldValue(
              `beaming.rows[${index}].startTime` as const,
            )

            const length = Number(form.getFieldValue('sectionLength'))

            const speed = Number(
              form.getFieldValue(`beaming.rows[${index}].speedMpm` as const),
            )

            if (!startTime || length <= 0 || speed <= 0) {
              form.setFieldValue(
                `beaming.rows[${index}].finishTime` as const,
                '',
              )
              return
            }

            const finishTime = calculateFinishTime(startTime, length, speed)

            form.setFieldValue(
              `beaming.rows[${index}].finishTime` as const,
              finishTime ?? '',
            )
          }

          return (
            <div className="space-y-2">
              <div className="overflow-x-auto">
                <Table className="w-full border-collapse text-xs print:text-black">
                  <thead>
                    <tr className={headRow}>
                      <th rowSpan={2} className={cn(th, 'w-10')}>
                        NO.
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-20')}>
                        TENSION 1
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-20')}>
                        TENSION 2
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-25')}>
                        CALCULATE
                        <br />
                        WARP TENSION
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-25')}>
                        BEAM
                        <br />
                        PRESSING FORCE
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-25')}>
                        CALCULATE
                        <br />
                        PRESSING FORCE
                      </th>
                      <th colSpan={3} className={cn(th, 'border-b')}>
                        HARDNESS
                        <br />
                        KgF
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-20')}>
                        SPEED
                        <br />
                        (m/min)
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-21.25')}>
                        START
                        <br />
                        JAM
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-21.25')}>
                        FINISH
                        <br />
                        JAM
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-17.5')}>
                        SHOT
                        <br />
                        EFFECT
                      </th>
                      <th rowSpan={2} className={cn(th, 'min-w-21.25')}>
                        BEAM
                        <br />
                        WIDTH (mm)
                      </th>
                    </tr>
                    <tr className={headRow}>
                      <th className={cn(th, 'min-w-15')}>L</th>
                      <th className={cn(th, 'min-w-15')}>C</th>
                      <th className={cn(th, 'min-w-15 border-r!')}>R</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-foreground/40 dark:divide-zinc-700 print:divide-black">
                    {rows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={14}
                          className="py-4 text-center text-xs italic text-muted-foreground"
                        >
                          Belum ada baris Beaming.
                        </td>
                      </tr>
                    ) : (
                      rows.map((_, i) => {
                        const rowDisabled = i >= orderCount

                        return (
                          <tr
                            key={i}
                            className={cn(
                              'transition-colors hover:bg-muted/30',
                              rowDisabled &&
                                'bg-muted/40 opacity-50 print:opacity-100',
                            )}
                          >
                            <td
                              className={`${td} text-center text-xs font-bold`}
                            >
                              {i + 1}
                            </td>

                            {COLUMNS.map((col) => (
                              <td key={col.key} className={td}>
                                <form.AppField
                                  name={
                                    `beaming.rows[${i}].${col.key}` as const
                                  }
                                >
                                  {(field) =>
                                    col.type === 'number' ? (
                                      <field.SheetNumber
                                        className="text-center"
                                        disabled={rowDisabled}
                                        onChange={(e) => {
                                          field.handleChange(
                                            e.target.value === ''
                                              ? null
                                              : Number(e.target.value),
                                          )

                                          if (col.key === 'speedMpm') {
                                            updateFinishTime(i)
                                          }
                                        }}
                                      />
                                    ) : (
                                      <field.SheetText
                                        type={
                                          rowDisabled && col.type === 'time'
                                            ? 'text'
                                            : col.type
                                        }
                                        className={cn(
                                          'flex items-center justify-center text-center',
                                          noCalendarPicker,
                                        )}
                                        disabled={rowDisabled}
                                        onChange={(e) => {
                                          field.handleChange(e.target.value)

                                          if (col.key === 'startTime') {
                                            updateFinishTime(i)
                                          }
                                        }}
                                      />
                                    )
                                  }
                                </form.AppField>
                              </td>
                            ))}

                            <td className={td}>
                              {!rowDisabled && (
                                <form.AppField name="sectionWidth.beamWidth">
                                  {(field) => (
                                    <field.SheetNumber
                                      className="text-center"
                                      disabled={rowDisabled}
                                    />
                                  )}
                                </form.AppField>
                              )}
                            </td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </Table>
              </div>
            </div>
          )
        }}
      </form.Field>
    )
  },
})
