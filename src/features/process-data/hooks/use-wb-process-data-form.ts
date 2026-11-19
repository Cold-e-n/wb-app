import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  BEAMING_GAP_MINUTES,
  addMinutesToTime,
  calculateDensityDeviation,
  calculateFinishTime,
  createEmptyWarpingProcess,
  resizeSections,
} from '../helpers/wb-process-data'
import { clearDraft } from '../helpers/form-draft'
import { getDtexYarn } from '@/lib/utils'
import type {
  WbProcessData,
  WarpingProcessFormValues,
} from '@/types/WbProcessData'
import { warpingProcessSchema } from '@/types/WbProcessData'
import { useAppForm } from '@/hooks/use-app-form'
import { useNavigate } from '@tanstack/react-router'

type useWbProcessDataFormOptions = {
  mode?: 'create' | 'edit'
  initialData?: WbProcessData
}

const toFormValues = (data?: WbProcessData): WarpingProcessFormValues => {
  if (!data) return createEmptyWarpingProcess()
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { id, ...values } = data
  return values
}

export const useWbProcessDataForm = ({
  mode = 'create',
  initialData,
}: useWbProcessDataFormOptions = {}) => {
  const navigate = useNavigate()

  const syncBeamingStart = (): void => {
    const sections = form.getFieldValue('sections')
    const lastFinish = sections[sections.length - 1]?.finishTime
    if (!lastFinish) return // data section terakhir belum lengkap, biarkan apa adanya

    const startTime = addMinutesToTime(lastFinish, BEAMING_GAP_MINUTES)
    form.setFieldValue('beaming.rows[0].startTime', startTime)

    const length = Number(form.getFieldValue('sectionLength'))
    const speed = Number(form.getFieldValue('beaming.rows[0].speedMpm'))
    const finishTime =
      Number.isFinite(length) && Number.isFinite(speed)
        ? calculateFinishTime(startTime, length, speed)
        : null
    form.setFieldValue('beaming.rows[0].finishTime', finishTime ?? '')
  }

  // TODO: ganti dengan createMutation / updateMutation dari use-process-data.ts
  // setelah serverFn dibuat.
  const executeCreate = async (values: WarpingProcessFormValues) => {
    console.log('create process data', values)
  }
  const executeUpdate = async (values: WarpingProcessFormValues) => {
    console.log('update process data', initialData?.id, values)
  }

  const form = useAppForm({
    defaultValues: toFormValues(initialData),
    validators: { onSubmit: warpingProcessSchema },
    listeners: {
      onChange: ({ formApi, fieldApi }) => {
        // Deviasi density dihitung otomatis dari start & measured density
        if (
          fieldApi.name === 'startDensity' ||
          fieldApi.name === 'measuredDensity'
        ) {
          formApi.setFieldValue(
            'densityDeviation',
            calculateDensityDeviation(
              formApi.getFieldValue('startDensity'),
              formApi.getFieldValue('measuredDensity'),
            ),
          )
        }

        if (fieldApi.name === 'sectionWidth.beamWidthDrum') {
          formApi.setFieldValue(
            'sectionWidth.beamWidth',
            Number(formApi.getFieldValue('sectionWidth.beamWidthDrum')) + 1,
          )
        }

        if (fieldApi.name === 'yarnType') {
          const yt = formApi.getFieldValue('yarnType')
          if (yt) {
            const dtex = getDtexYarn(yt)
            if (dtex > 0) {
              formApi.setFieldValue('dtex', Number(dtex.toFixed(1)))
            }
          }
        }

        if (
          fieldApi.name === 'sectionCount' ||
          fieldApi.name === 'sectionLength'
        ) {
          const total =
            (form.getFieldValue('sectionLength') ?? 1) *
            (form.getFieldValue('sectionCount') ?? 1)
          if (total !== null) form.setFieldValue('totalLength', total)
        }

        if (fieldApi.name === 'beaming.processDate') {
          const beamingDate = form.getFieldValue('beaming.processDate')
          form.setFieldValue('remark.beamNo', format(beamingDate, 'yyMMdd'))
        }

        if (fieldApi.name === 'sectionWidth.beamWidthPanel') {
          const sectionCount = Number(form.getFieldValue('sectionCount'))
          const beamWidth = Number(
            form.getFieldValue('sectionWidth.beamWidthPanel'),
          )

          beamWidth + 200 <= 3000
            ? form.setFieldValue(
                'beaming.rows[0].beamPressingForce',
                beamWidth + 200,
              )
            : form.setFieldValue('beaming.rows[0].beamPressingForce', beamWidth)

          form.setFieldValue('beaming.rows[0].calcPressingForce', beamWidth)
          form.setFieldValue(
            'sectionWidth.panel',
            Number((beamWidth / sectionCount).toFixed(1)),
          )
        }

        const match = fieldApi.name.match(/^sections\[(\d+)\]\.finishTime$/)
        if (match) {
          const lastIndex = formApi.getFieldValue('sections').length - 1
          if (Number(match[1]) === lastIndex) syncBeamingStart()
        }
      },
      onBlur: ({ formApi, fieldApi }) => {
        // Resize baris section saat blur (bukan saat ketik) supaya data tidak terpotong
        if (fieldApi.name === 'sectionCount') {
          formApi.setFieldValue(
            'sections',
            resizeSections(
              formApi.getFieldValue('sections'),
              formApi.getFieldValue('sectionCount'),
            ),
          )
          syncBeamingStart()
        }
      },
    },
    onSubmit: async ({ value }) => {
      if (mode === 'edit') {
        await executeUpdate(value)
      } else {
        await executeCreate(value)
      }
      clearDraft()

      toast.info('Mode dummy: data belum disimpan ke database') // TODO: hapus
      navigate({ to: '/process-data' })
    },
  })

  return { form, executeUpdate }
}
