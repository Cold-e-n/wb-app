import type {
  CutmarkChunk,
  CutmarkCombination,
  CutmarkItem,
} from '@/types/Cutmark'

/**
 *
 * @param value
 * @returns
 */
export const parseCutmark = (value: string) => {
  const parts = value
    .split('+')
    .map((s) => s.trim())
    .filter(Boolean)

  return parts
}

/**
 *
 */
export const parseCutmarkTest = (
  value: string,
): {
  testTying: number
  testStretching: Array<number>
} => {
  const parts = parseCutmark(value)

  const parseMeters = (s: string) => {
    // Hanya tangkap angka murni yang diakhiri huruf 'm' (contoh: 10m, 35.5m)
    const match = s.match(/^(\d+(?:\.\d+)?)m$/)
    // Kembalikan null jika tidak cocok, JANGAN kembalikan 0
    return match ? Number(match[1]) : null
  }

  // testTying selalu ada di urutan paling depan (index 0)
  const testTying = parseMeters(parts[0] ?? '') ?? 10

  const testStretching: Array<number> = []
  for (let i = parts.length - 1; i > 0; i--) {
    const meters = parseMeters(parts[i])

    if (meters !== null) {
      testStretching.unshift(meters)
    } else {
      // HENTIKAN LOOP! Begitu kita menabrak string seperti "( 680m x 1 )",
      // berarti area test stretching sudah habis dan kita masuk ke area roll.
      break
    }
  }

  return {
    testTying,
    testStretching: testStretching.length > 0 ? testStretching : [35],
  }
}

/**
 *
 * @param value
 * @returns
 */
export const parseCutmarkChunks = (
  value: string,
): Array<{ length: number; count: number }> => {
  const parts = parseCutmark(value)
  const chunks: Array<{ length: number; count: number }> = []

  for (const part of parts) {
    // Pola ini hanya akan menangkap teks seperti "( 1,016m x 1 )" atau "( 680.5m x 2 )"
    const match = part.match(/\(\s*([\d,.]+)\s*m\s*x\s*(\d+)\s*\)/)

    if (match) {
      // Hilangkan koma ribuan (jika ada) sebelum di-convert ke Number
      const length = Number(match[1].replace(/,/g, ''))
      const count = Number(match[2])
      chunks.push({ length, count })
    }
  }

  return chunks
}

const parseMeters = (s: string) => {
  const match = s.match(/^(\d+(?:\.\d+)?)m$/)
  return match ? Number(match[1]) : null
}

// di dalam parseCutmarkTest: hapus definisi parseMeters yang lama, sisanya tetap

/**
 * Posisi cut mark dari belakang, diakumulasi, tanpa bagian pertama (testTying).
 * "10m + ( 1,200m x 2 ) + 40m" -> [40, 1240, 2440]
 */
export const getCutmarkPositions = (value: string): Array<number> => {
  // Gabungan dua order ("a / b") tidak bisa diurai dengan benar, jadi dilewati
  if (value.includes('/')) return []

  const pieces: Array<number> = []
  for (const part of parseCutmark(value).slice(1)) {
    const [chunk] = parseCutmarkChunks(part)
    if (chunk) {
      for (let i = 0; i < chunk.count; i++) pieces.push(chunk.length)
      continue
    }
    const meters = parseMeters(part)
    if (meters !== null) pieces.push(meters)
  }

  let acc = 0
  const positions: Array<number> = []
  for (let i = pieces.length - 1; i >= 0; i--) {
    acc += pieces[i]
    positions.push(Number(acc.toFixed(2)))
  }
  return positions
}

/**
 *
 * @param sequence
 * @returns
 */
export const calculateTotalLength = (sequence: Array<CutmarkChunk>): number =>
  sequence.reduce((sum, item) => {
    if (item.type === 'test-tying' || item.type === 'test-stretching') {
      return sum + (item.length || 0)
    }
    return sum + (item.length || 0) * (item.count || 1)
  }, 0)

export const calculateMaxBeamingLoss = (
  coneLength: number,
  rawLength: number,
  sectionCount: number,
): number => {
  if (coneLength <= 0 || sectionCount <= 0) return 0
  const maxLength = coneLength / sectionCount - rawLength - 8
  return Math.max(0, Math.floor(maxLength))
}

/**
 * Menghitung jumlah section/beam MINIMUM agar coneCount tidak melebihi batas
 * kapasitas mesin (defaultnya 880 cones). Digunakan untuk otomatisasi form
 * agar tidak perlu banyak section tapi tetap dalam batas kapasitas mesin.
 *
 * @param totalEnds - Total helai lusi (sudah termasuk spare & fringe)
 * @param warpingMachine - Jenis mesin warping
 * @param creelCount - Jumlah creel (hanya berlaku untuk MO_TS)
 * @param maxConeCount - Batas maksimum cones per section (default 880)
 * @returns Jumlah section minimum yang valid (minimal 1)
 */
export const calculateMinSectionCount = (
  totalEnds: number,
  warpingMachine?: string,
  creelCount = 1,
  maxConeCount = 880,
): number => {
  if (totalEnds <= 0 || maxConeCount <= 0) return 1
  const effectiveMax =
    warpingMachine === 'MO_TS' ? maxConeCount * creelCount : maxConeCount
  return Math.max(1, Math.ceil(totalEnds / effectiveMax))
}

export const calculateSectionCount = (
  coneLength: number,
  sectionLength: number,
  warpingMachine?: string,
): number => {
  if (coneLength <= 0 || sectionLength <= 0) return 1
  const effectiveLength =
    warpingMachine === 'BENN_KM' ? sectionLength : sectionLength + 8
  return Math.max(1, Math.floor(coneLength / effectiveLength))
}

export const calculateUsage = (
  sectionLength: number,
  sectionCount: number,
  warpingMachine?: string,
): number => {
  if (sectionLength <= 0 || sectionCount <= 0) return 0
  return warpingMachine === 'BENN_KM'
    ? sectionLength * sectionCount
    : (sectionLength + 8) * sectionCount
}

/**
 *
 * @param rollCount
 * @param cutmarks
 * @returns
 */
export const generateCutmarkCombinations = (
  rollCount: number,
  cutmarks: Array<CutmarkItem>,
): Array<CutmarkCombination> => {
  if (!cutmarks.length || rollCount <= 0) return []

  const sortedCutmarks = [...cutmarks].sort((a, b) => b.roll - a.roll)

  // 1. Cari kombinasi secara efisien dan kelompokkan otomatis (Backtracking)
  const exactSolutions: Array<Array<{ cm: CutmarkItem; count: number }>> = []

  const backtrack = (
    remaining: number,
    startIndex: number,
    currentCombo: Array<{ cm: CutmarkItem; count: number }>,
  ) => {
    if (remaining === 0) {
      exactSolutions.push([...currentCombo])
      return
    }
    if (remaining < 0) return

    for (let i = startIndex; i < sortedCutmarks.length; i++) {
      const cm = sortedCutmarks[i]
      if (cm.roll > remaining) continue

      const maxCount = Math.floor(remaining / cm.roll)
      // Ambil pecahan ini sebanyak mungkin, otomatis grouping
      for (let count = maxCount; count >= 1; count--) {
        currentCombo.push({ cm, count })
        // i + 1 memastikan kita pindah ke roll lain, mencegah duplikasi
        backtrack(remaining - cm.roll * count, i + 1, currentCombo)
        currentCombo.pop()
      }
    }
  }

  backtrack(rollCount, 0, [])

  // 2. Filter hanya solusi dengan potongan (chunks) paling sedikit
  let bestSolutions: Array<Array<{ cm: CutmarkItem; count: number }>> = []

  if (exactSolutions.length > 0) {
    const solutionsWithCount = exactSolutions.map((sol) => ({
      sol,
      totalChunks: sol.reduce((sum, item) => sum + item.count, 0),
    }))

    // Cari angka efisiensi terbaik (misal: 2 potong)
    const minChunks = Math.min(...solutionsWithCount.map((s) => s.totalChunks))

    // Saring hanya kombinasi yang jumlah potongannya sama dengan minChunks
    bestSolutions = solutionsWithCount
      .filter((s) => s.totalChunks === minChunks)
      .map((s) => s.sol)
  } else {
    // Greedy fallback jika tidak ada solusi yang pas (tetap seperti aslinya)
    const greedyChunks: Array<{ cm: CutmarkItem; count: number }> = []
    let remaining = rollCount

    for (const cm of sortedCutmarks) {
      if (remaining <= 0) break
      if (cm.roll > remaining) continue
      const count = Math.floor(remaining / cm.roll)
      if (count > 0) {
        greedyChunks.push({ cm, count })
        remaining -= cm.roll * count
      }
    }
    bestSolutions.push(greedyChunks)
  }

  // Sort: Jika ada opsi efisiensi sama, prioritaskan total panjang (meter) terpanjang
  bestSolutions.sort((a, b) => {
    const totalA = a.reduce((s, x) => s + x.cm.length * x.count, 0)
    const totalB = b.reduce((s, x) => s + x.cm.length * x.count, 0)
    return totalB - totalA
  })

  return bestSolutions.map((sol, i) => {
    const chunks: Array<CutmarkChunk> = sol.map(({ cm, count }) => ({
      id: `cutmark-${cm.roll}`,
      roll: cm.roll,
      length: cm.length,
      count,
      type: 'roll' as const,
    }))

    const totalLength = chunks.reduce((s, c) => s + c.length * c.count, 0)
    const coveredRolls = chunks.reduce((s, c) => s + c.roll * c.count, 0)
    const remainderRolls = rollCount - coveredRolls

    // 3. Format Label sesuai permintaan: 4Rx2 atau 5R
    const label = chunks
      .map(
        (c) =>
          `${c.roll}R${c.count > 1 ? `x${c.count}` : ''}/${c.length.toLocaleString('en-Us')}m`,
      )
      .join(' + ')

    return {
      id: `combo-${i}`,
      chunks,
      totalLength,
      remainderRolls,
      label,
    }
  })
}

/**
 * Jumlah section per kain untuk mode multi-kain. Semua kain mendapat
 * floor(cone / total pemakaian per 1 section tiap kain), lalu sisa cone
 * dibagi sebagai section tambahan supaya pemakaian maksimal
 * (kain yang lebih awal diprioritaskan kalau hasilnya sama).
 * Mengembalikan undefined selama belum semua kain punya sectionLength.
 */
export const planSectionCounts = (
  coneLength: number,
  items: Array<{ sectionLength: number; warpingMachine?: string }>,
): Array<number> | undefined => {
  if (items.length < 2 || coneLength <= 0) return undefined

  // Pemakaian cone per 1 section, sama dengan calculateUsage (MO_TS +8 m)
  const unit = items.map((it) =>
    it.sectionLength > 0
      ? it.warpingMachine === 'BENN_KM'
        ? it.sectionLength
        : it.sectionLength + 8
      : 0,
  )
  if (unit.some((u) => u <= 0)) return undefined

  const total = unit.reduce((a, b) => a + b, 0)
  const base = Math.max(1, Math.floor(coneLength / total))
  const leftover = coneLength - base * total
  if (leftover <= 0) return unit.map(() => base)

  // Cari kombinasi section tambahan yang memakai sisa cone paling banyak
  const extra = unit.map(() => 0)
  let best = { used: 0, extra: [...extra] }
  const search = (i: number, left: number, used: number) => {
    if (i === unit.length) {
      if (used > best.used) best = { used, extra: [...extra] }
      return
    }
    for (let k = Math.floor(left / unit[i]); k >= 0; k--) {
      extra[i] = k
      search(i + 1, left - k * unit[i], used + k * unit[i])
    }
    extra[i] = 0
  }
  search(0, leftover, 0)

  return unit.map((_, i) => base + best.extra[i])
}
