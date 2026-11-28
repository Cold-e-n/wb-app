import { format, isValid, parseISO } from 'date-fns'
import { getActiveBeamingRowCount } from './wb-process-data'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

/**
 * Definisi baris checklist (F.PR.WP.3-R0).
 * Satu sumber data: nilai yang tertulis di lembar SELALU diturunkan dari
 * WbProcessData, jadi tidak ada salinan yang bisa tidak sinkron.
 * getValue mengembalikan '' kalau datanya belum lengkap -> baris dibiarkan kosong.
 */
export type ChecklistItem = {
  text: string
  getValue?: (data: WarpingProcessFormValues) => string
  /** true: ikon di kolom C1 mengikuti nilai (Check kalau terisi, Minus kalau kosong). */
  checkByValue?: boolean
}

/** Kolom centang di kertas: C1..C5. Kalau diubah, sesuaikan CHECK_GRID di checklist-row.tsx. */
export const CHECK_COLUMNS = ['C1', 'C2', 'C3', 'C4', 'C5'] as const

const present = (v: unknown): v is string | number =>
  v !== null && v !== undefined && String(v).trim() !== ''

const singleLine = (value: string) =>
  value.replace(/\s*[\r\n]+\s*/g, ' ').trim()

/** Gabungkan bagian yang terisi; kalau ada yang wajib tapi kosong, hasilnya ''. */
const compose = (
  parts: Array<string | number | null | undefined>,
  format_: (p: Array<string>) => string,
): string => {
  if (!parts.every(present)) return ''
  return format_(parts.map(String))
}

const withUnit = (v: unknown, unit: string) =>
  present(v) ? `${v} ${unit}` : ''

/** 'yyyy-MM-dd' -> '29.06.26' (format tanggal di lembar kertas). */
export const formatSheetDate = (value?: string | null): string => {
  if (!value) return ''
  const d = parseISO(value)
  return isValid(d) ? format(d, 'dd-MMM-yy') : ''
}

const unique = (values: Array<string>) => [...new Set(values)]

/** Operator warping: 1-3 nama (per shift), nama kembar digabung, dipisah " / ". */
export const getWarpingOperator = (data: WarpingProcessFormValues): string =>
  unique(data.operators.map((name) => name.trim()).filter(Boolean)).join('/')

export const getBeamingOperator = (data: WarpingProcessFormValues): string =>
  data.beaming.operator.trim()

/** Hardness beaming per baris aktif: "65 - 70" kalau L/C/R sama, selain itu digabung " / ". */
const getBeamingHardness = (data: WarpingProcessFormValues): string => {
  const activeCount = getActiveBeamingRowCount(data.wbNo)
  return `± ${data.beaming.rows
    .slice(0, activeCount)
    .map((row) =>
      unique(
        [row.hardnessL, row.hardnessC, row.hardnessR]
          .map((v) => v.trim())
          .filter(Boolean),
      ).join(' / '),
    )
    .filter(Boolean)
    .join(' | ')}`
}

export const WARPING_CHECKLIST: Array<ChecklistItem> = [
  {
    text: 'Pastikan pemasangan benang di creel sudah benar sesuai yang di instruksikan',
    getValue: (d) => withUnit(d.coneCount, 'C'),
  },
  {
    text: 'Cek kondisi pengunci pintu creel dan pastikan sudah terkunci semua',
  },
  {
    text: 'Pastikan pengiriman jenis lot benang tidak ada masalah',
    getValue: (d) =>
      present(d.yarnType)
        ? [d.yarnType, present(d.yarnProdCode) ? `Lot: ${d.yarnProdCode}` : '']
            .filter(Boolean)
            .join('  ')
        : '',
  },
  {
    text: 'Pastikan jumlah helai di beam / drum sesuai dengan instruksi',
    getValue: (d) => withUnit(d.totalEnds?.toLocaleString('en-US'), 'Helai'),
  },
  {
    text: 'Pastikan kondisi benang di beam / drum baik (Tidak belang) dengan menggunakan lampu ultraviolet',
  },
  {
    text: 'Kondisi benang di beam / drum dilihat dengan kasat mata baik (Tidak Belang)',
  },
  {
    text: 'Cek semua counter meter sebelum proses dan pastikan semua benar sesuai instruksi',
    getValue: (d) => withUnit(d.sectionLength?.toLocaleString('en-US'), 'm'),
  },
  {
    text: 'Pastikan semua pemakaian tension sesuai dengan proses control standar',
    getValue: (d) => withUnit(d.creelTension, 'cN'),
  },
  {
    text: 'Cek setting di komputer / counter harus sesuai dengan instruksi & proses control standar',
  },
  {
    text: 'Pastikan deviasi dari start density ( staple fiber + 15% to - 15%, Filamen + 10% to - 10%)',
    getValue: (d) => withUnit(d.densityDeviation, '%'),
  },
  {
    text: 'Cek lebar GAP per seksi dengan benar sesuai dengan proses control standar (Benn)',
    getValue: (d) => withUnit(d.sectionWidth.panel, 'mm'),
  },
  { text: 'Cek kondisi press roll harus bersih dan normal' },
  {
    text: 'Jumlah beam yang ditarik harus sesuai dengan instruksi',
    getValue: (d) => withUnit(d.sectionCount, 'section'),
  },
  {
    text: 'Benang warna yang masuk harus sesuai dengan instruksi dan data',
    getValue: (d) => singleLine(d.colorYarn ?? ''),
    checkByValue: true,
  },
  { text: 'Kondisi Beam Harus Selalu Bersih Dan tidak ada masalah' },
  {
    text: 'Pengukuran Hardness/Beam (IN, CENTRE, OUT)',
    getValue: (d) => withUnit(d.hardness.trim(), ' / Drum'),
    checkByValue: true,
  },
  { text: 'Dan pastikan semua hasil produksi baik dan tidak ada masalah' },
]

export const BEAMING_CHECKLIST: Array<ChecklistItem> = [
  { text: 'Cek posisi arah (Benang) Beam di beam stand' },
  {
    text: 'Cek sisir yang akan dipakai apakah sudah sesuai dengan jumlah helai benang & lebar beam',
  },
  {
    text: 'Cek posisi benang warna harus sesuai dengan data',
    getValue: (d) => singleLine(d.colorYarn ?? ''),
    checkByValue: true,
  },
  {
    text: 'Cek semua counter meter sebelum proses dan pastikan semua benar',
    getValue: (d) => withUnit(d.sectionLength?.toLocaleString('en-US'), 'm'),
  },
  { text: 'Pastikan setting data komputer semua sudah benar (Beam)' },
  {
    text: 'Cek lebar beam sesuai dengan instruksi',
    getValue: (d) => withUnit(d.sectionWidth.beamWidthPanel, 'mm'),
  },
  {
    text: 'Pastikan semua pemakaian tension sesuai dengan proses control standar',
  },
  { text: 'Cek kondisi beam kosong sebelum dipakai :' },
  { text: '1. Kondisi pinggiran IN & OUT harus baik (tidak benjol)' },
  {
    text: '2. Jarak antara gear ke pinggiran beam (+/- Besar 1,5cm & Kecil 3cm)',
  },
  { text: '3. Jarak antara cincin ke pinggiran beam (+/- 5mm)' },
  {
    text: '4. Pastikan penggunaan AS/Roll beam dan pinggiran beam sudah benar',
    getValue: (d) =>
      d.weavingMcNo
        .trim()
        .replace(/^\S+\s+/, '') // buang kata pertama (apa pun isinya)
        .replace(/\(([^)]*)\)/g, '$1') // "(280)" -> "280"
        .replace(/\s*\/\s*/g, ' / ') // rapikan spasi di sekitar "/"
        .replace(/\s+/g, ' ') // spasi ganda jadi satu
        .trim(),
  },
  { text: '5. Kondisi pinggiran harus bersih dari kotoran apapun' },
  { text: '6. Cek kondisi press roll dan harus selalu dalam keadaan bersih' },
  {
    text: '7. Lakukan pengukuran HARDNESS pada posisi 3 titik (IN, CENTRE, OUT)',
    getValue: getBeamingHardness,
  },
  { text: 'Dan pastikan semua hasil produksi baik dan tidak ada masalah' },
]
