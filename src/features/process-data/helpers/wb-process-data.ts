import { format, isValid } from 'date-fns'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import type {
  BeamingRowValues,
  WarpingProcessFormValues,
  WarpingSectionValues,
} from '@/types/WbProcessData'
import { formatFabricSpec, getWeavingMachineLabel } from '@/lib/utils'

import { MAX_SECTIONS } from '@/types/WbProcessData'

export const DEFAULT_BEAMING_ROW_COUNT = 3
export const SECTION_GAP_MINUTES = 3
export const BEAMING_GAP_MINUTES = 20
export const MAX_ORDER_COUNT = 2

export function createEmptySection(): WarpingSectionValues {
  return {
    circumferenceMm: null,
    speedMpm: null,
    startTime: '',
    finishTime: '',
    machineStops: {},
    changeoverStops: {},
  }
}

export function createEmptyBeamingRow(): BeamingRowValues {
  return {
    tension1: null,
    tension2: null,
    calcWarpTension: null,
    beamPressingForce: null,
    calcPressingForce: null,
    hardnessL: '',
    hardnessC: '',
    hardnessR: '',
    speedMpm: null,
    startTime: '',
    finishTime: '',
    shotEffect: null,
    machineStops: {},
  }
}

export function createEmptyWarpingProcess(): WarpingProcessFormValues {
  return {
    warpingMc: 'benn',
    st: '',
    dtex: null,
    wbNo: '',
    weavingMcNo: '',
    fabricType: '',
    spec: '',
    coneCount: null,
    sectionLength: null,
    sectionCount: null,
    totalLength: null,
    operators: ['', '', ''],
    yarnUsageNotes: ['', '', ''],
    yarnType: '',
    yarnProdCode: '',
    orderDate: '',
    processDate: '',
    incomingYarnDate: '',
    twistingDate: '',
    combNo: '',
    totalYarnPerComb: '',
    startDensity: null,
    measuredDensity: null,
    densityDeviation: null,
    compactionFactor: null,
    startEvenness: '',
    d1Length: null,
    d2Length: null,
    hardness: '',
    endEvenness: '',
    creelTension: null,
    cutMark: '',
    axialFeed: ['', ''],
    endDensity: null,
    sectionWidth: {
      panel: null,
      drum: null,
      gap: null,
      beamWidth: null,
      beamWidthDrum: null,
      beamWidthPanel: null,
    },
    totalEnds: null,
    warpNotes: '',
    colorYarn: '',
    sections: [],
    beaming: {
      operator: '',
      shift: '',
      processDate: '',
      rows: Array.from(
        { length: DEFAULT_BEAMING_ROW_COUNT },
        createEmptyBeamingRow,
      ),
      counterManual: null,
      beamNotes: '',
    },
    remark: {
      weftYarn: '',
      beamNo: '',
    },
  }
}

export function calculateDensityDeviation(
  sd: number | null,
  md: number | null,
): number | null {
  if (sd === null || md === null || sd === 0) return null
  return Number((((md - sd) / sd) * 100).toFixed(2))
}

/** Sesuaikan jumlah baris section dengan sectionCount, data baris yang sudah ada dipertahankan. */
export function resizeSections(
  current: Array<WarpingSectionValues>,
  count: number | null,
): Array<WarpingSectionValues> {
  const target = Math.max(0, Math.min(count ?? 0, MAX_SECTIONS))
  return Array.from(
    { length: target },
    (_, i) => current[i] ?? createEmptySection(),
  )
}

type FormValues = WarpingProcessFormValues

export type ProcessDataPrefill = Partial<
  Pick<
    FormValues,
    | 'wbNo'
    | 'weavingMcNo'
    | 'fabricType'
    | 'spec'
    | 'coneCount'
    | 'sectionLength'
    | 'sectionCount'
    | 'totalLength'
    | 'totalEnds'
    | 'yarnType'
    | 'orderDate'
    | 'cutMark'
  >
> & {
  remark?: Partial<FormValues['remark']>
  sectionWidth?: Partial<FormValues['sectionWidth']>
}

export type ProcessDataPrefillResult = {
  prefill: ProcessDataPrefill
  warnings: Array<string>
}

// Decimal dari Prisma terserialisasi sebagai string, jadi selalu lewat Number()
const num = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '') return null
  const n = Number(v)
  return Number.isNaN(n) ? null : n
}

const joinUnique = (values: Array<string | null | undefined>) =>
  [
    ...new Set(values.map((v) => v?.trim()).filter((v): v is string => !!v)),
  ].join(' / ')

const sum = (values: Array<number>) => values.reduce((a, b) => a + b, 0)

const getCutmark = (order: InstructionOrderWithRelation): string => {
  const fromConstruction = order.fabricConstruction.cutmarkValue
  if (fromConstruction) return String(fromConstruction)
  const content = order.instructionContent
  return typeof content === 'object' && content && 'cutmarkValue' in content
    ? String(content.cutmarkValue ?? '')
    : ''
}

const getTotalEnds = (order: InstructionOrderWithRelation): number | null => {
  const fc = order.fabricConstruction
  const spec = fc?.fabricSpec

  const specTotalEnds = num(spec?.totalEnds)
  if (specTotalEnds === null) return null // data spec belum ada, jangan dihitung

  const content = order.instructionContent
  const contentSpareEnds =
    typeof content === 'object' && content && 'spareEnds' in content
      ? num(content.spareEnds)
      : null

  const spareEnds = contentSpareEnds
    ? contentSpareEnds
    : (num(fc?.spareEnds) ?? 0)
  const fringe = num(spec?.fringe) ?? 0

  return specTotalEnds + spareEnds + fringe
}

/**
 * Menyusun isian form dari 1-2 instruksi order.
 * - Nilai yang harus sama antar order (cone, panjang/beam, lebar beam):
 *   kalau berbeda dibiarkan kosong dan muncul peringatan.
 * - Nilai yang dijumlahkan: jumlah section, total length, total ends.
 * - Teks (kain, spec, mesin, benang, cut mark): digabung " / " kalau berbeda.
 */
export const getProcessDataPrefill = (
  orders: Array<InstructionOrderWithRelation>,
): ProcessDataPrefillResult => {
  const sorted = [...orders].sort((a, b) => a.wbNo.localeCompare(b.wbNo))
  const warnings: Array<string> = []
  const fcs = sorted.map((o) => o.fabricConstruction)
  const specs = fcs.map((fc) => fc?.fabricSpec)

  const sharedNumber = (label: string, values: Array<number | null>) => {
    const unique = [...new Set(values.filter((v): v is number => v !== null))]
    if (unique.length > 1) {
      warnings.push(`${label} berbeda antar order, isi manual.`)
      return undefined
    }
    return unique[0]
  }

  const coneCount = sharedNumber(
    'Cone Quantity',
    fcs.map((fc) => num(fc?.coneCount)),
  )
  const sectionLength = sharedNumber(
    'Length / Beam',
    fcs.map((fc) => num(fc?.sectionLength)),
  )
  // TODO(satuan): fc.beamWidth dimasukkan apa adanya ke P (mm) dan remark.
  // Kalau ternyata dalam inci, P = inci x 25.4 (143.17" = 3637 mm di form kertas).
  const beamWidth = sharedNumber(
    'Lebar beam',
    fcs.map((fc) => num(fc?.beamWidth)),
  )

  const sectionCount = sum(fcs.map((fc) => num(fc?.sectionCount) ?? 0))
  const totalLength = sum(
    fcs.map(
      (fc) =>
        num(fc?.totalLength) ??
        (num(fc?.sectionLength) ?? 0) * (num(fc?.sectionCount) ?? 0),
    ),
  )
  const totalEnds = sharedNumber('Total helai lusi', sorted.map(getTotalEnds))

  const specStr = joinUnique(
    fcs.map((fc) => (fc ? formatFabricSpec(fc, fc.rollCount ?? 1) : '')),
  )
  const warpYarn = joinUnique(specs.map((s) => s?.warpYarn?.name))
  const weftYarn = joinUnique(specs.map((s) => s?.weftYarn?.name))
  const cutMark = joinUnique(sorted.map(getCutmark))

  // Tanggal instruksi paling awal
  const earliest = sorted
    .map((o) => o.instructionDate)
    .filter((d): d is Date => d != null && isValid(d))
    .sort((a, b) => a.getTime() - b.getTime())[0]

  const prefill: ProcessDataPrefill = {
    wbNo: sorted.map((o) => o.wbNo).join(' / '),
    weavingMcNo: joinUnique(
      sorted.map((o) =>
        o.weavingMachine ? getWeavingMachineLabel(o.weavingMachine) : '',
      ),
    ),
    fabricType: joinUnique(specs.map((s) => s?.fabric?.name)),
    spec: specStr,
    yarnType: warpYarn,
    orderDate: earliest ? format(earliest, 'yyyy-MM-dd') : '',
    cutMark,
    coneCount,
    sectionLength,
    sectionCount: sectionCount || undefined,
    totalLength: totalLength || undefined,
    totalEnds: totalEnds || undefined,
    sectionWidth: { beamWidthPanel: beamWidth },
    remark: {
      weftYarn,
    },
  }

  return { prefill, warnings }
}

/** Ratakan prefill jadi pasangan [namaField, nilai]; nilai kosong dilewati. */
export const flattenPrefill = (
  prefill: ProcessDataPrefill,
): Array<[string, string | number]> => {
  const entries: Array<[string, unknown]> = []
  Object.entries(prefill).forEach(([key, value]) => {
    if (key === 'remark' || key === 'sectionWidth') {
      Object.entries((value ?? {}) as Record<string, unknown>).forEach(
        ([sub, v]) => entries.push([`${key}.${sub}`, v]),
      )
    } else {
      entries.push([key, value])
    }
  })
  return entries.filter(
    ([, v]) => v !== undefined && v !== null && v !== '',
  ) as Array<[string, string | number]>
}

/**
 *
 * @param startTime
 * @param length
 * @param speed
 * @returns
 */
export const calculateFinishTime = (
  startTime: string,
  length: number,
  speed: number,
): string | null => {
  if (!startTime || length <= 0 || speed <= 0) return null

  const [hours, minutes] = startTime.split(':').map(Number)

  const startMinutes = hours * 60 + minutes
  const durationMinutes = Math.ceil(length / (speed * 0.8))
  const finishMinutes = (startMinutes + durationMinutes) % (24 * 60)

  const finishHours = Math.floor(finishMinutes / 60)
  const finishMinute = finishMinutes % 60

  return `${String(finishHours).padStart(2, '0')}:${String(finishMinute).padStart(2, '0')}`
}

/**
 *
 * @param time
 * @param minutes
 * @returns
 */
export const addMinutesToTime = (time: string, minutes: number): string => {
  const [hours, mins] = time.split(':').map(Number)
  const total = (((hours * 60 + mins + minutes) % 1440) + 1440) % 1440
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

/**
 *
 * @param wbNo
 */
export const getActiveBeamingRowCount = (wbNo?: string | null) =>
  Math.max(
    1,
    Math.min(
      (wbNo ?? '')
        .split('/')
        .map((s) => s.trim())
        .filter(Boolean).length,
      MAX_ORDER_COUNT,
    ),
  )
