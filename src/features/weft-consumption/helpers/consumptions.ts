import type { Department } from '@/prisma-generated/enums'
import { roundTo } from '@/calculations/WeftConsumption'

export type AllocatableStock = {
  key: string
  lotId: string
  department: Department
  cones: number
  kg: number
}

export type Allocation<S extends AllocatableStock> = {
  parts: Array<{ stock: S; cones: number; kg: number }>
  shortage: number
}

export const allocateCones = <S extends AllocatableStock>({
  need,
  preferred,
  all,
  remaining,
}: {
  need: number
  preferred: S
  all: ReadonlyArray<S>
  remaining: Map<string, { cones: number; kg: number }>
}): Allocation<S> => {
  const candidates = [
    preferred,
    ...all
      .filter((s) => s.lotId === preferred.lotId && s.key !== preferred.key)
      .sort((a, b) => b.cones - a.cones),
  ]

  const parts: Allocation<S>['parts'] = []
  let left = need
  for (const stock of candidates) {
    if (left <= 0) break
    const available = remaining.get(stock.key) ?? {
      cones: stock.cones,
      kg: stock.kg,
    }
    const take = Math.min(left, available.cones)
    if (take <= 0) continue
    // mengambil semua cone = mengambil semua kg
    const kg =
      take === available.cones
        ? available.kg
        : roundTo((take * available.kg) / available.cones, 4)
    remaining.set(stock.key, {
      cones: available.cones - take,
      kg: roundTo(available.kg - kg, 4),
    })
    parts.push({ stock, cones: take, kg })
    left -= take
  }

  return { parts, shortage: Math.max(left, 0) }
}
