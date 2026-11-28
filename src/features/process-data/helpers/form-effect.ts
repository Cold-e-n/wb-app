import { getDtexYarn } from '@/lib/utils'
import {
  BEAMING_GAP_MINUTES,
  addMinutesToTime,
  calculateDensityDeviation,
  calculateFinishTime,
  getActiveBeamingRowCount,
  resizeSections,
} from './wb-process-data'
import type { AnyFormApi } from '@tanstack/react-form'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

/** Satu aturan sinkron: dijalankan di tiap perubahan/blur, memeriksa fieldName sendiri. */
export type FormEffect = (formApi: AnyFormApi, fieldName: string) => void

type Values = WarpingProcessFormValues

const get = <T>(formApi: AnyFormApi, name: string) =>
  formApi.getFieldValue(name) as T

const TENSION1_BY_MACHINE: Record<string, number> = {
  benn: 1200,
  karl: 700,
}

const PRESSING_FORCE_OFFSET = 200
const PRESSING_FORCE_LIMIT = 3000

const syncDensityDeviation: FormEffect = (formApi, name) => {
  if (name !== 'startDensity' && name !== 'measuredDensity') return
  formApi.setFieldValue(
    'densityDeviation',
    calculateDensityDeviation(
      get<number | null>(formApi, 'startDensity'),
      get<number | null>(formApi, 'measuredDensity'),
    ),
  )
}

const syncDtex: FormEffect = (formApi, name) => {
  if (name !== 'yarnType') return
  const yarnType = get<string>(formApi, 'yarnType')
  if (!yarnType) return
  const dtex = getDtexYarn(yarnType)
  if (dtex > 0) formApi.setFieldValue('dtex', Number(dtex.toFixed(1)))
}

const syncSectionDrumWidth: FormEffect = (formApi, name) => {
  if (name !== 'sectionWidth.panel' && name !== 'sectionWidth.gap') return

  const sectionWidth = Number(get(formApi, 'sectionWidth.panel'))
  const sectionGap = Number(get(formApi, 'sectionWidth.gap'))

  formApi.setFieldValue(
    'sectionWidth.drum',
    Number(sectionWidth - sectionGap).toFixed(1),
  )
}

const syncBeamWidth: FormEffect = (formApi, name) => {
  if (name !== 'sectionWidth.beamWidthDrum') return
  formApi.setFieldValue(
    'sectionWidth.beamWidth',
    Number(get(formApi, 'sectionWidth.beamWidthDrum')) + 1,
  )
}

const syncTotalLength: FormEffect = (formApi, name) => {
  if (name !== 'sectionLength' && name !== 'sectionCount') return
  const length = get<number | null>(formApi, 'sectionLength')
  const count = get<number | null>(formApi, 'sectionCount')
  formApi.setFieldValue(
    'totalLength',
    length && count ? Number((length * count).toFixed(2)) : null,
  )
}

const syncBeamNo: FormEffect = (formApi, name) => {
  if (name !== 'beaming.processDate') return
  const date = get<string>(formApi, 'beaming.processDate')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return
  formApi.setFieldValue('remark.beamNo', date.replaceAll('-', '').slice(2))
}

const syncBeamingPressing: FormEffect = (formApi, name) => {
  if (name !== 'sectionWidth.beamWidthPanel') return
  const beamWidth = Number(get(formApi, 'sectionWidth.beamWidthPanel'))
  const sectionCount = Number(get(formApi, 'sectionCount'))

  formApi.setFieldValue(
    'beaming.rows[0].beamPressingForce',
    beamWidth + PRESSING_FORCE_OFFSET <= PRESSING_FORCE_LIMIT
      ? beamWidth + PRESSING_FORCE_OFFSET
      : beamWidth,
  )
  formApi.setFieldValue('beaming.rows[0].calcPressingForce', beamWidth)
  formApi.setFieldValue(
    'sectionWidth.panel',
    sectionCount > 0 ? Number((beamWidth / sectionCount).toFixed(1)) : null,
  )
}

const recalcBeamingStart = (formApi: AnyFormApi) => {
  const sections = get<Values['sections']>(formApi, 'sections')
  const lastFinish = sections[sections.length - 1]?.finishTime
  if (!lastFinish) return // data section terakhir belum lengkap, biarkan apa adanya

  const startTime = addMinutesToTime(lastFinish, BEAMING_GAP_MINUTES)
  formApi.setFieldValue('beaming.rows[0].startTime', startTime)

  const length = Number(get(formApi, 'sectionLength'))
  const speed = Number(get(formApi, 'beaming.rows[0].speedMpm'))
  const finishTime =
    Number.isFinite(length) && Number.isFinite(speed)
      ? calculateFinishTime(startTime, length, speed)
      : null
  formApi.setFieldValue('beaming.rows[0].finishTime', finishTime ?? '')
}

const syncBeamingStartOnLastSection: FormEffect = (formApi, name) => {
  const match = name.match(/^sections\[(\d+)\]\.finishTime$/)
  if (!match) return
  const lastIndex = get<Values['sections']>(formApi, 'sections').length - 1
  if (Number(match[1]) === lastIndex) recalcBeamingStart(formApi)
}

const syncBeamingTension1: FormEffect = (formApi, name) => {
  if (name !== 'warpingMc' && name !== 'wbNo') return

  const tension1 = TENSION1_BY_MACHINE[get<string>(formApi, 'warpingMc')]
  if (tension1 === undefined) return

  const rowCount = get<Values['beaming']['rows']>(
    formApi,
    'beaming.rows',
  ).length
  const activeCount = Math.min(
    getActiveBeamingRowCount(get<string>(formApi, 'wbNo')),
    rowCount,
  )
  const overwrite = name === 'warpingMc'

  for (let i = 0; i < activeCount; i++) {
    const path = `beaming.rows[${i}].tension1`

    if (!overwrite && get<number | null>(formApi, path) !== null) continue
    formApi.setFieldValue(path, tension1)
  }
}

const resizeSectionsOnBlur: FormEffect = (formApi, name) => {
  if (name !== 'sectionCount') return
  formApi.setFieldValue(
    'sections',
    resizeSections(
      get<Values['sections']>(formApi, 'sections'),
      get<number | null>(formApi, 'sectionCount'),
    ),
  )
  recalcBeamingStart(formApi)
}

export const changeEffects: ReadonlyArray<FormEffect> = [
  syncDensityDeviation,
  syncBeamWidth,
  syncDtex,
  syncSectionDrumWidth,
  syncTotalLength,
  syncBeamNo,
  syncBeamingPressing,
  syncBeamingStartOnLastSection,
  syncBeamingTension1,
]

export const blurEffects: ReadonlyArray<FormEffect> = [resizeSectionsOnBlur]

export const runEffects = (
  effects: ReadonlyArray<FormEffect>,
  formApi: AnyFormApi,
  fieldName: string,
) => {
  for (const effect of effects) effect(formApi, fieldName)
}
