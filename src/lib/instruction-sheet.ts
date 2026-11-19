import { parseCutmarkChunks } from './cutmark'
import type { CutmarkItem } from '@/types/Cutmark'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import type { InstructionSheetData } from '@/types/InstructionSheet'

/**
 * Resolve the display value for a field given its option and computed default.
 * - false / undefined → field is hidden (returns null)
 * - true              → show computed default
 * - string / number   → show override value
 */
export const resolve = (
  option: boolean | string | number | undefined,
  computed: React.ReactNode,
): { show: boolean; value: React.ReactNode } => {
  if (option === false) return { show: false, value: null }
  if (option === undefined || option === true)
    return { show: true, value: computed }
  return { show: true, value: String(option) }
}

/**
 * Build roll range labels for weaving report rows.
 *
 * cutmark-kanban lets the user freely reorder the chunks shown in the
 * `cutmarkValue` formula text — e.g. "( 680m x 1 ) + ( 1,016m x 1 )" vs
 * "( 1,016m x 1 ) + ( 680m x 1 )" — but roll numbering is LIFO relative to
 * that text: the chunk written LAST (closest to the closing test-stretching
 * term) is the one consumed FIRST during weaving, so it becomes roll 1.
 * We process the parsed chunks in reverse of their text order, then assign
 * rolls forward starting from 1.
 *
 * For each chunk, looks up its length in `cutmarkPerRoll` to get the number
 * of rolls that length represents per entry:
 *   - Fabric A: cutmarkPerRoll = [{ roll: 1, length: 550 }]
 *     "( 550m x 5 )" → single chunk, reversal is a no-op →
 *     1 roll/entry × 5 entries → (1/5)(2/5)...(5/5)
 *   - Fabric B: cutmarkPerRoll = [{ roll: 1, length: 301 }, { roll: 2, length: 563 }]
 *     "( 563m x 3 ) + ( 301m x 1 )" → reversed to 301 first, then 563 →
 *     1r×1 + 2r×3 → (1/7)(2-3/7)(4-5/7)(6-7/7)
 *
 * Falls back to sequential labels when formula or cutmarkPerRoll is absent.
 */
export const buildRollLabels = ({
  cutmarkValue,
  rollCount,
  cutmarkPerRoll,
  isDoubleFabric,
}: {
  cutmarkValue?: string | null
  rollCount: number
  cutmarkPerRoll?: Array<CutmarkItem>
  isDoubleFabric?: boolean
}): Array<string> => {
  const fallback = () =>
    Array.from({ length: 8 }, (_, i) =>
      i < rollCount
        ? `(${i + 1}/${rollCount})${isDoubleFabric ? ' x2' : ''}`
        : '',
    )

  if (!cutmarkValue || !cutmarkPerRoll || cutmarkPerRoll.length === 0)
    return fallback()

  const chunks = parseCutmarkChunks(cutmarkValue)
  if (chunks.length === 0) return fallback()

  // Roll numbering is LIFO relative to the formula text — see docstring above
  const reversedChunks = [...chunks].reverse()

  const labels: Array<string> = []
  let currentRoll = 1

  for (const chunk of reversedChunks) {
    if (currentRoll > rollCount) break

    // Look up how many rolls this length produces per entry
    const def = cutmarkPerRoll.find(
      (c) => Math.abs(c.length - chunk.length) < 0.01,
    )
    const rollsPerEntry = def?.roll ?? 1

    for (let i = 0; i < chunk.count; i++) {
      if (currentRoll > rollCount) break

      const startRoll = currentRoll
      const endRoll = Math.min(currentRoll + rollsPerEntry - 1, rollCount)

      labels.push(
        startRoll === endRoll
          ? `(${startRoll}/${rollCount})${isDoubleFabric ? ' x2' : ''}`
          : `(${startRoll}-${endRoll}/${rollCount})${isDoubleFabric ? ' x2' : ''}`,
      )

      currentRoll = endRoll + 1
    }
  }

  while (labels.length < 8) labels.push('')
  return labels.slice(0, 8)
}

/**
 *
 * @param data
 * @returns
 */
export const isInstructionOrder = (
  data: InstructionSheetData,
): data is InstructionOrderWithRelation => {
  return 'wbNo' in data
}
