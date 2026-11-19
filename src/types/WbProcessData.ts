import { z } from 'zod'

export const MAX_SECTIONS = 100

const numberOrNull = z.number().nullable()
const timeString = z
  .string()
  .regex(/^(([01]\d|2[0-3]):[0-5]\d)?$/, 'Format jam HH:mm')
const evennessString = z
  .string()
  .regex(
    /^(RATA|\d+([.,]\d+)?\s?(mm)?)?$/i,
    'Isi RATA atau angka dalam mm, mis. 1 mm',
  )

export const warpingSectionSchema = z.object({
  circumferenceMm: numberOrNull,
  speedMpm: numberOrNull,
  startTime: timeString,
  finishTime: timeString,
})

export const beamingRowSchema = z.object({
  tension1: numberOrNull,
  tension2: numberOrNull,
  calcWarpTension: numberOrNull,
  beamPressingForce: numberOrNull,
  calcPressingForce: numberOrNull,
  hardnessL: z.string(),
  hardnessC: z.string(),
  hardnessR: z.string(),
  speedMpm: numberOrNull,
  startTime: timeString,
  finishTime: timeString,
  shotEffect: numberOrNull,
  beamWidth: numberOrNull,
})

export const warpingProcessSchema = z.object({
  // Header
  warpingMcNo: z.string(),
  st: z.string(),
  dtex: numberOrNull,
  wbNo: z.string().trim().min(1, 'WB-NO wajib diisi'),
  weavingMcNo: z.string(),
  fabricType: z.string(),
  spec: z.string(),
  coneCount: numberOrNull,
  sectionLength: numberOrNull,
  sectionCount: z.number().int().min(0).max(MAX_SECTIONS).nullable(),
  totalLength: numberOrNull,
  operators: z.array(z.string()).length(3),
  yarnUsageNotes: z.array(z.string()).length(3),
  yarnType: z.string(),
  yarnProdCode: z.string(),
  orderDate: z.string(), // yyyy-MM-dd, '' kalau kosong
  processDate: z.string(),
  incomingYarnDate: z.string().optional(),
  twistingDate: z.string().optional(),
  combNo: z.string().optional(),

  // Parameter proses (kolom kiri)
  totalYarnPerComb: z.string(),
  startDensity: numberOrNull,
  measuredDensity: numberOrNull,
  densityDeviation: numberOrNull,
  compactionFactor: numberOrNull,
  startEvenness: evennessString,
  d1Length: numberOrNull,
  d2Length: numberOrNull,
  hardness: z.string(),
  endEvenness: evennessString,
  creelTension: numberOrNull,
  cutMark: z.string(),
  axialFeed: z.array(z.string()).length(2),
  endDensity: numberOrNull,
  sectionWidth: z.object({
    panel: numberOrNull,
    drum: numberOrNull,
    gap: numberOrNull,
    beamWidthPanel: numberOrNull,
    beamWidthDrum: numberOrNull,
    beamWidth: numberOrNull,
  }),
  totalEnds: numberOrNull,
  warpNotes: z.string(),
  colorYarn: z.string().optional(),

  // Tabel section (kolom kanan)
  sections: z.array(warpingSectionSchema),
  sectionNotes: z.string().optional(),

  // Beaming
  beaming: z.object({
    operator: z.string(),
    shift: z.string(),
    processDate: z.string(),
    rows: z.array(beamingRowSchema),
    counterManual: numberOrNull,
    beamNotes: z.string().optional(),
  }),

  // Remark
  remark: z.object({
    warpYarn: z.string(),
    weftYarn: z.string(),
    beamNo: z.string(),
  }),
})

export type WarpingSectionValues = z.infer<typeof warpingSectionSchema>
export type BeamingRowValues = z.infer<typeof beamingRowSchema>
export type WarpingProcessFormValues = z.infer<typeof warpingProcessSchema>
export type WbProcessData = WarpingProcessFormValues & { id: string }
