import { getNeYarn } from '@/lib/utils'
import type { QuantityUnit } from '@/types/WeftConsumption'

/** Faktor tarikan terhadap sectionLength (global). */
export const WEFT_LENGTH_FACTOR = 0.93
/** 1 bale = 400 lbs = 181,44 kg. */
export const KG_PER_BALE = 181.44

const METER_PER_YARD = 0.9144
const YARD_PER_LB_PER_NE = 840
const LB_PER_KG = 2.2046

/**
 * Pengecualian Ne yang sama dengan yang di-hardcode di `getConeWeight`.
 * Dipakai supaya hitungan kebutuhan tidak membaca "150/1-48 ..." sebagai Ne 150.
 */
const NE_OVERRIDES: Record<string, number> = {
  '150/1-48 PE MUTU GADING TEX': 34.4,
}

/** Ne benang pakan dari nama benang (null jika tidak terbaca). */
export const getWeftYarnNe = (yarnName: string): number | null =>
  NE_OVERRIDES[yarnName] ?? getNeYarn(yarnName)

/** Membulatkan ke atas, dengan guard supaya 71.0000001 tidak jadi 72. */
const ceilClean = (value: number) => Math.ceil(Number(value.toFixed(6)))

export const roundTo = (value: number, digits = 3) => {
  const factor = 10 ** digits
  return Math.round(value * factor) / factor
}

/** Tarikan (m) dari sectionLength construction. */
export const calculateWeftLength = (sectionLength: number) =>
  Math.ceil(sectionLength * WEFT_LENGTH_FACTOR)

/** Kebutuhan benang pakan (kg): (pick × (tarikan / 0,9144) × lebar sisir) / (840 × Ne) / 2,2046. */
export const calculateWeftRequirementKg = ({
  pick,
  reedWidth,
  length,
  ne,
}: {
  pick: number
  reedWidth: number
  length: number
  ne: number | null
}) => {
  if (!pick || !reedWidth || !length || !ne) return 0
  const lbs =
    (pick * (length / METER_PER_YARD) * reedWidth) / (YARD_PER_LB_PER_NE * ne)
  return lbs / LB_PER_KG
}

/** Cone dibulatkan ke atas. */
export const calculateConesFromKg = (kg: number, kgPerCone: number | null) => {
  if (!kgPerCone || kg <= 0) return 0
  return ceilClean(kg / kgPerCone)
}

export const calculateConesPerBale = (kgPerCone: number | null) => {
  if (!kgPerCone) return null
  return ceilClean(KG_PER_BALE / kgPerCone)
}

export const calculateKgPerCone = (totalKg: number, totalCones: number) =>
  totalCones > 0 ? totalKg / totalCones : null

const integerFormat = new Intl.NumberFormat('id-ID', {
  maximumFractionDigits: 0,
})
const kgFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
})
const kgPerConeFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 3,
  maximumFractionDigits: 3,
})
const baleFormat = new Intl.NumberFormat('id-ID', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 4,
})

export const formatCones = (cones: number) =>
  `${integerFormat.format(cones)} cones`
export const formatSignedCones = (cones: number) =>
  `${cones > 0 ? '+' : cones < 0 ? '−' : ''}${integerFormat.format(Math.abs(cones))}`
export const formatKg = (kg: number) => `${kgFormat.format(kg)} kg`
export const formatSignedKg = (kg: number) =>
  `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${kgFormat.format(Math.abs(kg))}`
export const formatKgPerCone = (value: number | null) =>
  value ? kgPerConeFormat.format(value) : '—'

/** "2 B 45 C"; jika cone per bale tidak diketahui atau kurang dari 1 bale, "45 C". */
export const formatBaleCone = (cones: number, conesPerBale: number | null) => {
  const sign = cones < 0 ? '−' : ''
  const abs = Math.abs(cones)
  if (!conesPerBale || abs < conesPerBale) return `${sign}${abs} cones`
  const bales = Math.floor(abs / conesPerBale)
  const rest = abs % conesPerBale
  return rest === 0
    ? `${sign}${bales} Bale`
    : `${sign}${bales} Bale ${rest} cones`
}
export const formatBale = (kg: number) => {
  const sign = kg < 0 ? '-' : ''
  return `${sign}${baleFormat.format(Math.abs(kg) / KG_PER_BALE)} Bale`
}
export const formatSignedBale = (kg: number) =>
  `${kg > 0 ? '+' : kg < 0 ? '−' : ''}${kgFormat.format(Math.abs(kg) / KG_PER_BALE)}`

export const formatQuantity = (
  cones: number,
  unit: QuantityUnit,
  conesPerBale: number | null,
) =>
  unit === 'bale' ? formatBaleCone(cones, conesPerBale) : formatCones(cones)

/** Membaca input angka bergaya Indonesia ("296,6") jadi number. */
export const parseNumberInput = (value: string) => {
  const parsed = Number(value.trim().replace(',', '.'))
  return Number.isFinite(parsed) ? parsed : 0
}
