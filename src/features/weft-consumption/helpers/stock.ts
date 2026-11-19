import type { Department } from '@/prisma-generated/enums'
import type {
  Balance,
  LedgerRow,
  LocationBalances,
  RequirementRow,
  SummaryRow,
  WeftSnapshot,
  YarnMovement,
  YarnMovementType,
  YarnRequirement,
  YarnRequirementStatus,
} from '@/types/WeftConsumption'
import {
  calculateConesPerBale,
  calculateKgPerCone,
  roundTo,
} from '@/calculations/WeftConsumption'

const toBalance = (cones: number, kg: number): Balance => ({
  cones,
  kg: roundTo(kg),
})

export type DepartmentBalance = {
  department: Department
  cones: number
  kg: number
}

/** Pengaruh mutasi terhadap saldo total: masuk (+), keluar (−), pindah lokasi (0). */
export const getMovementDelta = (movement: YarnMovement): Balance => {
  const sign =
    movement.toLocation && !movement.fromLocation
      ? 1
      : movement.fromLocation && !movement.toLocation
        ? -1
        : 0
  return toBalance(sign * movement.cones, sign * movement.kg)
}

/** Saldo per lokasi dari kumpulan mutasi. */
export const getLocationBalances = (
  movements: ReadonlyArray<YarnMovement>,
): LocationBalances => {
  const acc: Record<string, { cones: number; kg: number }> = {
    YARN_WAREHOUSE: { cones: 0, kg: 0 },
    WEAVING: { cones: 0, kg: 0 },
  }
  for (const m of movements) {
    if (m.toLocation) {
      if (!acc[m.toLocation]) acc[m.toLocation] = { cones: 0, kg: 0 }
      acc[m.toLocation].cones += m.cones
      acc[m.toLocation].kg += m.kg
    }
    if (m.fromLocation) {
      if (!acc[m.fromLocation]) acc[m.fromLocation] = { cones: 0, kg: 0 }
      acc[m.fromLocation].cones -= m.cones
      acc[m.fromLocation].kg -= m.kg
    }
  }
  const warehouse = toBalance(
    acc.YARN_WAREHOUSE?.cones ?? 0,
    acc.YARN_WAREHOUSE?.kg ?? 0,
  )
  const weaving = toBalance(acc.WEAVING?.cones ?? 0, acc.WEAVING?.kg ?? 0)

  const sum = Object.values(acc).reduce(
    (t, b) => ({
      cones: t.cones + b.cones,
      kg: t.kg + b.kg,
    }),
    { cones: 0, kg: 0 },
  )
  return {
    warehouse,
    weaving,
    total: toBalance(sum.cones, sum.kg),
  }
}

/** kg per cone = total kg masuk / total cone masuk (hanya mutasi STOCK). */
export const getKgPerCone = (movements: ReadonlyArray<YarnMovement>) => {
  const receipts = movements.filter((m) => m.type === 'STOCK')
  const kg = receipts.reduce((total, m) => total + m.kg, 0)
  const cones = receipts.reduce((total, m) => total + m.cones, 0)
  return calculateKgPerCone(kg, cones)
}

export const getYarnMovements = (snapshot: WeftSnapshot, yarnId: string) => {
  const lotIds = new Set(
    snapshot.lots.filter((lot) => lot.yarnId === yarnId).map((l) => l.id),
  )
  return snapshot.movements.filter((m) => lotIds.has(m.lotId))
}

export const getLotMovements = (snapshot: WeftSnapshot, lotId: string) =>
  snapshot.movements.filter((m) => m.lotId === lotId)

/** kg per cone level benang (rata-rata tertimbang semua penerimaan). */
export const getYarnKgPerCone = (snapshot: WeftSnapshot, yarnId: string) => {
  const value = getKgPerCone(getYarnMovements(snapshot, yarnId))
  return value ? roundTo(value, 3) : null
}

/** Cones yang sudah terpakai untuk suatu kebutuhan (yarnWeftUsedId). */
export const getConsumedCones = (
  movements: ReadonlyArray<YarnMovement>,
  yarnWeftUsedId: string,
) =>
  movements
    .filter(
      (m) => m.type === 'CONSUMPTION' && m.yarnWeftUsedId === yarnWeftUsedId,
    )
    .reduce((total, m) => total + m.cones, 0)

export const getRequirementStatus = (
  requirement: YarnRequirement,
  consumedCones: number,
): YarnRequirementStatus => {
  if (requirement.closedAt) return 'CLOSED'
  if (consumedCones >= requirement.conesRequired) return 'DONE'
  if (consumedCones > 0) return 'IN_PROGRESS'
  return 'NOT_STARTED'
}

export const getYarnsWithData = (snapshot: WeftSnapshot) =>
  new Set([
    ...snapshot.lots.map((lot) => lot.yarnId),
    ...snapshot.weftUseds.map((weftUsed) => weftUsed.yarnId),
  ])

export const buildRequirementRows = (
  snapshot: WeftSnapshot,
): Array<RequirementRow> => {
  const yarnMap = new Map(snapshot.yarns.map((y) => [y.id, y.name]))
  return snapshot.requirements.map((requirement) => {
    const consumedCones = getConsumedCones(snapshot.movements, requirement.id)
    return {
      ...requirement,
      yarnName: yarnMap.get(requirement.yarnId) ?? '—',
      consumedCones,
      remainingCones: Math.max(0, requirement.conesRequired - consumedCones),
      status: getRequirementStatus(requirement, consumedCones),
      conesPerBale: calculateConesPerBale(
        getYarnKgPerCone(snapshot, requirement.yarnId),
      ),
    }
  })
}

export const buildSummaryRows = (snapshot: WeftSnapshot): Array<SummaryRow> => {
  const requirementRows = buildRequirementRows(snapshot)
  const yarnsWithData = getYarnsWithData(snapshot)

  return snapshot.yarns
    .filter((yarn) => yarnsWithData.has(yarn.id))
    .map((yarn) => {
      const balances = getLocationBalances(getYarnMovements(snapshot, yarn.id))
      const requirementCones = requirementRows
        .filter((r) => r.yarnId === yarn.id && r.status !== 'CLOSED')
        .reduce((total, r) => total + r.remainingCones, 0)
      const differenceCones = balances.total.cones - requirementCones
      return {
        yarnId: yarn.id,
        yarnName: yarn.name,
        yarnSlug: yarn.slug,
        requirementCones,
        warehouse: balances.warehouse,
        weaving: balances.weaving,
        differenceCones,
        conesPerBale: calculateConesPerBale(
          getYarnKgPerCone(snapshot, yarn.id),
        ),
        status:
          requirementCones === 0
            ? 'NO_REQUIREMENT'
            : differenceCones < 0
              ? 'SHORT'
              : 'ENOUGH',
      } satisfies SummaryRow
    })
}

export const buildLedger = (
  snapshot: WeftSnapshot,
  yarnId: string,
  filters: { lotId?: string; type?: YarnMovementType } = {},
): Array<LedgerRow> => {
  const lotMap = new Map(snapshot.lots.map((l) => [l.id, l]))
  const weftUsedMap = new Map(snapshot.weftUseds.map((w) => [w.id, w]))
  const instructionOrderMap = new Map(
    snapshot.instructionOrders.map((o) => [o.id, o]),
  )

  const scoped = snapshot.movements
    .map((movement, index) => ({ movement, index }))
    .filter(
      ({ movement }) =>
        lotMap.get(movement.lotId)?.yarnId === yarnId &&
        (!filters.lotId || movement.lotId === filters.lotId),
    )
    .sort(
      (a, b) =>
        a.movement.date.localeCompare(b.movement.date) || a.index - b.index,
    )

  let balanceCones = 0
  let balanceKg = 0
  const rows = scoped.map(({ movement }) => {
    const delta = getMovementDelta(movement)
    balanceCones += delta.cones
    balanceKg = roundTo(balanceKg + delta.kg)

    const weftUsed = movement.yarnWeftUsedId
      ? weftUsedMap.get(movement.yarnWeftUsedId)
      : undefined
    const order = weftUsed?.instructionOrderId
      ? instructionOrderMap.get(weftUsed?.instructionOrderId)
      : undefined
    const description =
      [weftUsed ? `WB - ${order?.wbNo}` : null].filter(Boolean).join(' · ') ||
      movement.note ||
      '—'

    return {
      ...movement,
      lotNo: lotMap.get(movement.lotId)?.lotNo ?? '—',
      description,
      deltaCones: delta.cones,
      deltaKg: delta.kg,
      balanceCones,
      balanceKg,
    }
  })

  return filters.type ? rows.filter((r) => r.type === filters.type) : rows
}

export const getDepartmentBalances = (
  movements: ReadonlyArray<YarnMovement>,
): Array<DepartmentBalance> => {
  const acc = new Map<Department, { cones: number; kg: number }>()
  const bump = (dept: Department | null, cones: number, kg: number) => {
    if (!dept) return
    const current = acc.get(dept) ?? { cones: 0, kg: 0 }
    current.cones += cones
    current.kg += kg
    acc.set(dept, current)
  }
  for (const m of movements) {
    bump(m.toLocation, m.cones, m.kg)
    bump(m.fromLocation, -m.cones, -m.kg)
  }
  return [...acc].map(([department, b]) => ({
    department,
    cones: b.cones,
    kg: roundTo(b.kg, 4),
  }))
}
