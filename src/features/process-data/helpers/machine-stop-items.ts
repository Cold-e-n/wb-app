/**
 * Definisi lembar Stop Mesin (Workbook2.xlsx).
 * Teks POINT hanya ada di sini; yang disimpan ke form cuma nomor POINT yang dicentang
 * (sections[i].machineStops / changeoverStops dan beaming.rows[i].machineStops),
 * berupa Record nomorPoint -> angka | null.
 */
import type { StopCells } from '@/types/WbProcessData'

/** check = klik untuk centang; number = ketik angka (mis. menit loss time). */
export type StopCellVariant = 'check' | 'number'

export type StopPoint = {
  no: number
  text: string
  /**
   * Jenis isian kotak untuk POINT ini, mis. `variant: 'number'`.
   * Kosong = ikut default kisi (default kisi 'check').
   */
  variant?: StopCellVariant
}

/** Kolom section per blok di kertas. */
export const STOP_BLOCK_SIZE = 30

// Panjang tiga daftar di bawah harus sama dengan *_STOP_POINT_COUNT di @/types/WbProcessData
export const WARPING_STOP_POINTS: ReadonlyArray<StopPoint> = [
  {
    no: 1,
    text: 'Section 1: Check lebar, density 1 - 2, lampu UV, kerataan benang & Hardness.',
    variant: 'check',
  },
  { no: 2, text: 'Benang putus sedang proses.' },
  {
    no: 3,
    text: 'Penggantian benang warna di cutmark (untuk menghabiskan benang warna sisa).',
  },
  { no: 4, text: 'Habis cones di section terakhir (benang kurang panjang).' },
  {
    no: 5,
    text: 'Proses penggabungan kain yang tidak pakai benang warna dengan yang pakai benang warna (ada pergantian benang warna di cutmark).',
  },
  {
    no: 6,
    text: 'Test benang warna (benang warna lot baru datang wajib test benang warna).',
  },
  {
    no: 7,
    text: 'Sambung pinggiran pakai benang proses putus dari Twisting di section terakhir (penggantian sedang proses).',
  },
  { no: 8, text: 'Penandaan CUT-MARK di section terakhir.', variant: 'check' },
  { no: 9, text: 'Trouble mesin waktu proses.', variant: 'check' },
]

export const CHANGEOVER_STOP_POINTS: ReadonlyArray<StopPoint> = [
  { no: 1, text: 'Mengukur keliling benang di drum.', variant: 'check' },
  {
    no: 2,
    text: 'Penggantian posisi benang warna (proses yang pakai benang warna).',
  },
  {
    no: 3,
    text: 'Penggantian cones (untuk benang sisa / proses putus dari Twisting).',
  },
  {
    no: 4,
    text: 'Perbaikan mesin (apabila terjadi masalah mesin).',
    variant: 'check',
  },
]

export const BEAMING_STOP_POINTS: ReadonlyArray<StopPoint> = [
  { no: 1, text: 'Check lampu UV.', variant: 'check' },
  { no: 2, text: 'Pengecekan pinggiran IN & OUT.' },
  { no: 3, text: 'Perbaikan benang putus dari Warping.' },
  { no: 4, text: 'STOP ada defect / benang kotor.' },
  { no: 5, text: 'Trouble mesin waktu proses.', variant: 'check' },
]

/** Mode centang: beri tanda (null) kalau kotak kosong, hapus kalau sudah terisi. */
export const toggleStopCell = (
  cells: StopCells | undefined,
  point: number,
): StopCells => {
  const next: StopCells = { ...cells }
  const key = String(point)
  if (key in next) delete next[key]
  else next[key] = null
  return next
}

/** Mode angka: null (input dikosongkan) menghapus kotak. */
export const setStopCellValue = (
  cells: StopCells | undefined,
  point: number,
  value: number | null,
): StopCells => {
  const next: StopCells = { ...cells }
  const key = String(point)
  if (value === null || Number.isNaN(value)) delete next[key]
  else next[key] = value
  return next
}

/**
 * Bagi index section jadi blok maksimal `size` kolom.
 * Kalau total <= size, kisi tetap diisi sampai `size` kolom (mirip kertas, sisanya nonaktif).
 * Kalau total > size, blok terakhir berhenti di section terakhir.
 * Total 0 tetap menghasilkan 1 blok.
 */
export const getStopBlocks = (
  total: number,
  size: number = STOP_BLOCK_SIZE,
): Array<Array<number>> => {
  const blockCount = Math.max(1, Math.ceil(total / size))
  return Array.from({ length: blockCount }, (_, block) => {
    const start = block * size
    const length = blockCount === 1 ? size : Math.min(size, total - start)
    return Array.from({ length }, (_, i) => start + i)
  })
}
