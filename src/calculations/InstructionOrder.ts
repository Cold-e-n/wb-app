import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import { getConeWeight } from '@/lib/utils'

/**
 * Distributes total roll count evenly across creels.
 * @param rollCount - Total number of rolls
 * @param creelCount - Number of creels to distribute across
 * @returns Array of rolls per creel
 */
export const distributeRollCount = (
  rollCount: number,
  creelCount: number,
): Array<number> => {
  if (creelCount <= 0) return []
  const base = Math.floor(rollCount / creelCount)
  const remainder = rollCount % creelCount
  return Array.from({ length: creelCount }, (_, i) =>
    i < remainder ? base + 1 : base,
  )
}

/**
 * Computes how spare ends affect cone count array.
 * Specifically used for BENN_KM warping machine where spare ends subtract from the last section's cone count.
 * @param formSpareEnds - Spare ends entered by user in the form
 * @param constSpareEnds - Spare ends from the fabric construction
 * @param coneCount - Number of cones per section
 * @returns Array of cone numbers, e.g. [cones] or [cones, cones - diff]
 */
export const computeSpareEndsCones = (
  formSpareEnds: number,
  constSpareEnds: number,
  coneCount: number,
): Array<number> => {
  const diff = constSpareEnds - formSpareEnds
  if (diff !== 0) {
    return [coneCount, coneCount - diff]
  }
  return [coneCount]
}

/**
 * Computes display roll count based on whether the fabric is double.
 * Double fabric usually halves the physical rolls output but counts as 2x rolls logically.
 * @param rollCount - Current roll count
 * @param isDouble - Whether the fabric is double fabric
 * @returns Actual display roll count
 */
export const computeDisplayRollCount = (
  rollCount: number,
  isDouble: boolean,
): number => {
  return isDouble ? rollCount * 2 : rollCount
}

/**
 * Returns the default warping remark for a fabric, based on keyword matches
 * against its name (case-insensitive).
 *
 * @param fabricName - Name of the fabric
 * @returns Default warping remark, or an empty string if no keyword matches
 */
export const getDefaultWarpingRemark = (fabricName?: string): string => {
  const WARPING_REMARK_RULES: Array<{
    keywords: Array<string>
    remark: string
  }> = [
    {
      keywords: ['600P-', 'E8922 (INV)', 'SR-E89R1-', 'RH4035V', 'M-P006J-'],
      remark: 'PIRINGAN KECIL',
    },
    {
      keywords: ['600CG'],
      remark: 'PIRINGAN BESAR',
    },
  ]

  if (!fabricName) return ''

  const upperName = fabricName.toUpperCase()
  const matchedRule = WARPING_REMARK_RULES.find((rule) =>
    rule.keywords.some((keyword) => upperName.includes(keyword)),
  )

  return matchedRule?.remark ?? ''
}

/**
 * Returns default beaming remark based on fabric name.
 * If fabric.name contains "SR-E89R1-", default is "PROSES BEAMING PAKAI BC-400".
 * @param fabricName - Name of the fabric
 * @returns string default beaming remark
 */
export const getDefaultBeamingRemark = (fabricName?: string): string => {
  if (!fabricName) return ''
  const upper = fabricName.toUpperCase()
  if (
    upper.includes('SR-E89R1-') ||
    upper.includes('E8922 (INV)') ||
    upper.includes('RH4035V')
  ) {
    return 'PROSES BEAMING PAKAI BC-400'
  } else if (upper.includes('(DBL)') || upper.includes('[DBL]')) {
    return 'PROSES BEAMING DOUBLE CUTMARK'
  }
  return ''
}

/**
 *
 * @param sectionLength
 * @param totalEnds
 * @param yarnName
 * @returns
 */
export const calculateWarpYarnBales = (
  sectionLength: number,
  totalEnds: number,
  yarnName: string,
) => {
  return (
    getConeWeight({
      coneLength: sectionLength * totalEnds,
      yarnName: yarnName,
    }) / 181.44
  )
}

/**
 *
 * @param construction
 * @returns
 */
export const totalSectionCount = (
  construction: FabricConstructionWithRelation,
) => {
  const { sectionCount, creelCount, warpingMachine } = construction
  const isMoTs = warpingMachine === 'MO_TS'

  return isMoTs && (creelCount ?? 1) > 1
    ? sectionCount * (creelCount ?? 1)
    : sectionCount
}

/**
 * Parses raw cutmark string into its components:
 * - testTying: first meter value (e.g. 21 from "21m + ...")
 * - testStretchingTotal: sum of trailing meter values (e.g. 100 from "... + 100m")
 * - testStretchingItems: trailing meter values satu per satu, TIDAK ditotal
 *   (e.g. [35, 40] from "... + 35m + 40m")
 * - chunks: array of { length, count }
 */
export const parseCutmarkDetails = (
  cutmarkValue?: string | null,
): {
  testTying: number
  testStretchingTotal: number
  testStretchingItems: Array<number>
  chunks: Array<{ length: number; count: number }>
} => {
  if (!cutmarkValue) {
    return {
      testTying: 0,
      testStretchingTotal: 0,
      testStretchingItems: [],
      chunks: [],
    }
  }

  const parts = cutmarkValue
    .split('+')
    .map((s) => s.trim())
    .filter(Boolean)

  const parseMeters = (s: string) => {
    const match = s.match(/^([\d,]+(?:\.\d+)?)m$/i)
    return match ? Number(match[1].replace(/,/g, '')) : null
  }

  const testTying = parseMeters(parts[0] ?? '') ?? 0

  const chunks: Array<{ length: number; count: number }> = []
  const stretchingItems: Array<number> = []

  for (let i = 1; i < parts.length; i++) {
    const part = parts[i]
    const chunkMatch = part.match(/^\(\s*([\d,.]+)\s*m\s*x\s*(\d+)\s*\)$/i)
    if (chunkMatch) {
      const length = Number(chunkMatch[1].replace(/,/g, ''))
      const count = Number(chunkMatch[2])
      chunks.push({ length, count })
    } else {
      const meters = parseMeters(part)
      if (meters !== null) {
        stretchingItems.push(meters)
      }
    }
  }

  return {
    testTying,
    testStretchingTotal: stretchingItems.reduce((a, b) => a + b, 0),
    testStretchingItems: stretchingItems,
    chunks,
  }
}

/**
 * Formats tying, chunks, and stretching into standard cutmark formula string.
 * Example: "7m + ( 800m x 1 ) + ( 1,320m x 1 ) + 35m"
 * `stretching` bisa array untuk banyak item: [35, 40] -> "... + 35m + 40m"
 */
export const formatCutmarkFormula = ({
  tying,
  chunks,
  stretching,
}: {
  tying?: number
  chunks: Array<{ length: number; count: number }>
  stretching?: number | Array<number>
}): string => {
  const parts: Array<string> = []

  if (tying !== undefined && tying > 0) {
    const tyingStr = tying % 1 === 0 ? tying.toString() : tying.toFixed(2)
    parts.push(`${tyingStr}m`)
  }

  for (const c of chunks) {
    if (c.count > 0) {
      parts.push(`( ${c.length.toLocaleString('en-US')}m x ${c.count} )`)
    }
  }

  // number -> satu item; number[] -> tiap item ditulis terpisah ("35m + 40m")
  const stretchingItems = Array.isArray(stretching) ? stretching : [stretching]
  for (const item of stretchingItems) {
    if (item !== undefined && item > 0) {
      const itemStr = item % 1 === 0 ? item.toString() : item.toFixed(2)
      parts.push(`${itemStr}m`)
    }
  }

  return parts.join(' + ')
}

/**
 * Allocates available chunks across entries according to their target roll counts.
 */
export const allocateChunksAcrossEntries = (
  chunks: Array<{ length: number; count: number }>,
  rollCounts: Array<number>,
  cutmarkPerRoll?: Array<{ roll: number; length: number }> | null,
): Array<Array<{ length: number; count: number }>> => {
  if (rollCounts.length === 0) return []
  if (rollCounts.length === 1) return [chunks]

  const lengthToRoll = new Map<number, number>()
  if (cutmarkPerRoll) {
    for (const cpr of cutmarkPerRoll) {
      lengthToRoll.set(cpr.length, cpr.roll)
    }
  }

  const flattenedChunks: Array<{ length: number; rolls: number }> = []
  for (const c of chunks) {
    const rolls = lengthToRoll.get(c.length) ?? 1
    for (let i = 0; i < c.count; i++) {
      flattenedChunks.push({ length: c.length, rolls })
    }
  }

  const result: Array<Array<{ length: number; count: number }>> = []
  let remainingChunks = [...flattenedChunks]

  for (let i = 0; i < rollCounts.length; i++) {
    const targetRoll = rollCounts[i]

    // DP to find subset that perfectly matches targetRoll
    const dp: Array<Set<number> | null> = Array(targetRoll + 1).fill(null)
    dp[0] = new Set()

    for (let j = 0; j < remainingChunks.length; j++) {
      const chunk = remainingChunks[j]
      for (let w = targetRoll; w >= chunk.rolls; w--) {
        if (dp[w - chunk.rolls] !== null && dp[w] === null) {
          const newSet = new Set(dp[w - chunk.rolls])
          newSet.add(j)
          dp[w] = newSet
        }
      }
      if (dp[targetRoll] !== null) break
    }

    let assigned: typeof flattenedChunks = []

    if (dp[targetRoll] !== null) {
      // Perfect match found
      const indices = dp[targetRoll]
      assigned = remainingChunks.filter((_, idx) => indices.has(idx))
      remainingChunks = remainingChunks.filter((_, idx) => !indices.has(idx))
    } else {
      // Fallback: Greedy sequential assignment
      let currentSum = 0
      while (currentSum < targetRoll && remainingChunks.length > 0) {
        const c = remainingChunks.shift()!
        assigned.push(c)
        currentSum += c.rolls
      }
    }

    const groupMap = new Map<number, number>()
    for (const c of assigned) {
      groupMap.set(c.length, (groupMap.get(c.length) ?? 0) + 1)
    }
    const entryChunks: Array<{ length: number; count: number }> = []
    for (const [length, c] of groupMap.entries()) {
      entryChunks.push({ length, count: c })
    }
    result.push(entryChunks)
  }

  // If this is the last entry and there are still remaining chunks, append them to the last entry
  if (remainingChunks.length > 0 && result.length > 0) {
    const lastEntry = result[result.length - 1]
    const groupMap = new Map<number, number>()
    for (const c of lastEntry) {
      groupMap.set(c.length, c.count)
    }
    for (const c of remainingChunks) {
      groupMap.set(c.length, (groupMap.get(c.length) ?? 0) + 1)
    }
    const updatedLastEntry: Array<{ length: number; count: number }> = []
    for (const [length, c] of groupMap.entries()) {
      updatedLastEntry.push({ length, count: c })
    }
    result[result.length - 1] = updatedLastEntry
  }

  return result
}

/**
 * Extracts numeric part from WB No (e.g. "0141" -> 141, "0136 C" -> 136).
 */
export const extractWbNumeric = (wbNo: string): number => {
  const match = wbNo.match(/^(\d+)/)
  return match ? parseInt(match[1], 10) : 0
}

/**
 * Formats base WB No with letter suffix according to index and total entries.
 * - If totalEntries <= 1: "0142" -> "0142"
 * - If totalEntries > 1: "0142" at index 0 -> "0142 A", index 1 -> "0142 B", etc.
 */
export const formatWbNoWithSuffix = (
  baseWbNo: string,
  index: number,
  totalEntries: number,
): string => {
  if (!baseWbNo) return ''
  const baseMatch = baseWbNo.match(/^(\d+)/)
  const baseNumStr = baseMatch ? baseMatch[1] : baseWbNo.trim()

  if (totalEntries <= 1) {
    return baseNumStr
  }

  const suffixLetter = String.fromCharCode(65 + index) // 0 -> 'A', 1 -> 'B', ...
  return `${baseNumStr} ${suffixLetter}`
}
