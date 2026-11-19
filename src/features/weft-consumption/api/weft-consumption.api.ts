import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { Department } from '@/prisma-generated/enums'
import type {
  WeftInstructionOrderOption,
  WeftSnapshot,
  YarnMovement,
  YarnWeftUsed,
} from '@/types/WeftConsumption'
import { prisma } from '@/db'
import {
  calculateConesFromKg,
  calculateWeftRequirementKg,
  getWeftYarnNe,
  roundTo,
} from '@/calculations/WeftConsumption'
import { createSlug } from '@/lib/utils'

import {
  createConsumptionsSchema,
  createMovementSchema,
  createMovementsSchema,
  deleteMovementsSchema,
  updateMovementsSchema,
} from '@/types/WeftConsumption'

// ─── Helpers ─────────────────────────────────────────────────────────────────

const toDateString = (date: Date): string => date.toISOString().slice(0, 10)

// ─── GET: Full Snapshot ───────────────────────────────────────────────────────

export const getWeftSnapshot = createServerFn({
  method: 'GET',
}).handler(async (): Promise<WeftSnapshot> => {
  try {
    const [yarns, lots, movements, weftUseds, machines, instructionOrders] =
      await Promise.all([
        // All yarns
        prisma.yarn.findMany({
          orderBy: { name: 'asc' },
          select: { id: true, name: true, slug: true },
        }),

        // All yarn lots
        prisma.yarnLot.findMany({
          orderBy: { createdAt: 'asc' },
          select: { id: true, yarnId: true, lotNo: true, slug: true },
        }),

        // All yarn movements
        prisma.yarnMovement.findMany({
          orderBy: [{ date: 'asc' }, { createdAt: 'asc' }],
          select: {
            id: true,
            lotId: true,
            yarnWeftUsedId: true,
            date: true,
            type: true,
            fromLocation: true,
            toLocation: true,
            coneCount: true,
            weightKg: true,
            weightPerConeUsed: true,
            note: true,
          },
        }),

        // All yarn weft used records
        prisma.yarnWeftUsed.findMany({
          orderBy: { createdAt: 'asc' },
          select: {
            id: true,
            yarnId: true,
            instructionOrderId: true,
            pickPerInch: true,
            reedWidth: true,
            instructionLength: true,
            weightPerConeUsed: true,
            note: true,
          },
        }),

        // Weaving machines
        prisma.weavingMachine.findMany({
          orderBy: { name: 'asc' },
          select: { id: true, name: true },
        }),

        // Instruction orders
        prisma.instructionOrder.findMany({
          orderBy: [{ instructionDate: 'desc' }, { wbNo: 'desc' }],
          select: {
            id: true,
            wbNo: true,
            weavingMachine: true,
            fabricConstruction: {
              select: {
                constructionId: true,
                sectionLength: true,
                fabricSpec: {
                  select: {
                    weftYarnId: true,
                    pickPerInch: true,
                    fabric: {
                      select: {
                        name: true,
                      },
                    },
                  },
                },
                beamWidth: true,
              },
            },
            yarnweftUsed: {
              select: { id: true },
            },
          },
        }),
      ])

    // Map movements to the frontend shape
    const mappedMovements: Array<YarnMovement> = movements.map((m) => ({
      id: m.id,
      lotId: m.lotId,
      yarnWeftUsedId: m.yarnWeftUsedId,
      date: toDateString(m.date),
      type: m.type,
      fromLocation: m.fromLocation,
      toLocation: m.toLocation,
      cones: m.coneCount,
      kg: Number(m.weightKg),
      kgPerConeUsed: m.weightPerConeUsed ? Number(m.weightPerConeUsed) : null,
      note: m.note,
    }))

    // Map weft used records
    const mappedWeftUseds: Array<YarnWeftUsed> = weftUseds.map((w) => ({
      id: w.id,
      yarnId: w.yarnId,
      instructionOrderId: w.instructionOrderId,
      pickPerInch: w.pickPerInch,
      reedWidth: Number(w.reedWidth),
      instructionLength: w.instructionLength,
      weightPerConeUsed: Number(w.weightPerConeUsed),
      note: w.note,
    }))

    // Calculate kgPerCone per yarn from STOCK movements
    const yarnKgPerCone = new Map<string, number>()
    for (const yarn of yarns) {
      const yarnLotIds = new Set(
        lots.filter((l) => l.yarnId === yarn.id).map((l) => l.id),
      )
      const stockMovements = mappedMovements.filter(
        (m) => m.type === 'STOCK' && yarnLotIds.has(m.lotId),
      )
      const totalKg = stockMovements.reduce((sum, m) => sum + m.kg, 0)
      const totalCones = stockMovements.reduce((sum, m) => sum + m.cones, 0)
      if (totalCones > 0) {
        yarnKgPerCone.set(yarn.id, roundTo(totalKg / totalCones, 3))
      }
    }

    const instructionOrderMap = new Map(instructionOrders.map((o) => [o.id, o]))

    // Build requirements from weftUsed records
    const requirements = mappedWeftUseds.map((w) => {
      const yarnName = yarns.find((y) => y.id === w.yarnId)?.name ?? ''
      const ne = getWeftYarnNe(yarnName)
      const kgPerCone = w.weightPerConeUsed
      const kgRequired = roundTo(
        calculateWeftRequirementKg({
          pick: w.pickPerInch,
          reedWidth: w.reedWidth,
          length: w.instructionLength,
          ne: ne ?? 20,
        }),
        1,
      )

      const order = w.instructionOrderId
        ? instructionOrderMap.get(w.instructionOrderId)
        : null

      const isClosed = w.note?.includes('[CLOSED]') ?? false
      const cleanNote = w.note
        ? w.note.replace('[CLOSED]', '').trim() || null
        : null

      return {
        id: w.id,
        yarnId: w.yarnId,
        source: w.instructionOrderId ? 'INSTRUCTION_ORDER' : 'MANUAL',
        instructionOrderId: w.instructionOrderId,
        wbNo: order?.wbNo ?? null,
        label: order?.wbNo ?? cleanNote ?? w.id,
        pick: w.pickPerInch,
        reedWidth: w.reedWidth,
        length: w.instructionLength,
        kgPerConeUsed: kgPerCone,
        kgRequired,
        conesRequired: calculateConesFromKg(kgRequired, kgPerCone),
        isOverridden: false,
        closedAt: isClosed ? toDateString(new Date()) : null,
        note: cleanNote,
      }
    })

    // Build instruction order options
    const mappedOrders: Array<WeftInstructionOrderOption> =
      instructionOrders.map((o) => ({
        id: o.id,
        wbNo: o.wbNo,
        orderCode: o.wbNo,
        constructionCode: o.fabricConstruction.constructionId,
        sectionLength: o.fabricConstruction.sectionLength,
        yarnId: o.fabricConstruction.fabricSpec.weftYarnId,
        pickPerInch: o.fabricConstruction.fabricSpec.pickPerInch,
        reedWidth: Number(o.fabricConstruction.beamWidth / 25.4),
        weavingMachine: o.weavingMachine,
        fabricName: o.fabricConstruction.fabricSpec.fabric.name,
      }))

    return {
      yarns: yarns,
      lots,
      movements: mappedMovements,
      weftUseds: mappedWeftUseds,
      requirements,
      machines,
      instructionOrders: mappedOrders,
    }
  } catch (error) {
    console.error('Failed to fetch weft snapshot:', error)
    throw new Error('Gagal mengambil data pemakaian pakan.')
  }
})

// ─── POST: Create Movement ────────────────────────────────────────────────────

export const createMovement = createServerFn({ method: 'POST' })
  .inputValidator(createMovementSchema)
  .handler(async ({ data }) => {
    try {
      // Upsert YarnLot (find or create)
      const lot = await prisma.yarnLot.upsert({
        where: { yarnId_lotNo: { yarnId: data.yarnId, lotNo: data.lotNo } },
        create: {
          yarnId: data.yarnId,
          lotNo: data.lotNo,
          slug: createSlug(data.lotNo),
        },
        update: {},
      })

      const movement = await prisma.yarnMovement.create({
        data: {
          lotId: lot.id,
          yarnWeftUsedId: data.yarnWeftUsedId,
          date: new Date(data.date),
          type: data.type,
          fromLocation: data.fromLocation,
          toLocation: data.toLocation,
          coneCount: data.cones,
          weightKg: data.kg,
          weightPerConeUsed: data.kgPerConeUsed,
          note: data.note,
        },
      })

      return { id: movement.id }
    } catch (error) {
      console.error('Failed to create movement:', error)
      throw new Error('Gagal mencatat mutasi benang.')
    }
  })

export const createMovements = createServerFn({ method: 'POST' })
  .inputValidator(createMovementsSchema)
  .handler(async ({ data }) => {
    try {
      const count = await prisma.$transaction(
        async (tx) => {
          for (const item of data.items) {
            const lot = await tx.yarnLot.upsert({
              where: {
                yarnId_lotNo: { yarnId: item.yarnId, lotNo: item.lotNo },
              },
              create: {
                yarnId: item.yarnId,
                lotNo: item.lotNo,
                slug: createSlug(item.lotNo),
              },
              update: {},
            })

            await tx.yarnMovement.create({
              data: {
                lotId: lot.id,
                yarnWeftUsedId: item.yarnWeftUsedId,
                date: new Date(item.date),
                type: item.type,
                fromLocation: item.fromLocation,
                toLocation: item.toLocation,
                coneCount: item.cones,
                weightKg: item.kg,
                weightPerConeUsed: item.kgPerConeUsed,
                note: item.note,
              },
            })
          }
          return data.items.length
        },
        { timeout: 20_000 },
      )
      return { count }
    } catch (error) {
      console.error('Failed to create movements:', error)
      throw new Error('Gagal mencatat mutasi benang.')
    }
  })

// ─── PUT: Update Movement ────────────────────────────────────────────────────
export const updateMovements = createServerFn({ method: 'POST' })
  .inputValidator(updateMovementsSchema)
  .handler(async ({ data }) => {
    try {
      await prisma.$transaction(
        data.items.map(({ id, date, cones, kg, note }) =>
          prisma.yarnMovement.update({
            where: { id },
            data: {
              ...(date !== undefined && { date: new Date(date) }),
              ...(cones !== undefined && { coneCount: cones }),
              ...(kg !== undefined && { weightKg: kg }),
              ...(note !== undefined && { note }),
              updatedAt: new Date(),
            },
          }),
        ),
      )
      return { count: data.items.length }
    } catch (error) {
      console.error('Failed to update movements:', error)
      throw new Error('Gagal memperbarui mutasi benang.')
    }
  })

// ─── POST: Delete Movement ────────────────────────────────────────────────────
const MOVEMENT_NOT_FOUND = 'Mutasi tidak ditemukan.'

/** Hapus mutasi, lalu hapus header pemakaian yang jadi kosong karenanya. */
const deleteMovementsAndEmptyHeaders = (ids: Array<string>) =>
  prisma.$transaction(async (tx) => {
    const movements = await tx.yarnMovement.findMany({
      where: { id: { in: ids } },
      select: { yarnWeftUsedId: true },
    })

    const result = await tx.yarnMovement.deleteMany({
      where: { id: { in: ids } },
    })

    const headerIds = [
      ...new Set(
        movements
          .map((m) => m.yarnWeftUsedId)
          .filter((id): id is string => !!id),
      ),
    ]
    if (headerIds.length > 0) {
      await tx.yarnWeftUsed.deleteMany({
        where: { id: { in: headerIds }, movements: { none: {} } },
      })
    }

    return result.count
  })

export const deleteMovement = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    try {
      const count = await deleteMovementsAndEmptyHeaders([data.id])
      if (count === 0) throw new Error(MOVEMENT_NOT_FOUND)
      return { id: data.id }
    } catch (error) {
      console.error('Failed to delete movement:', error)
      if (error instanceof Error && error.message === MOVEMENT_NOT_FOUND) {
        throw error
      }
      throw new Error('Gagal menghapus mutasi benang.')
    }
  })

export const deleteMovements = createServerFn({ method: 'POST' })
  .inputValidator(deleteMovementsSchema)
  .handler(async ({ data }) => {
    try {
      const count = await deleteMovementsAndEmptyHeaders(data.ids)
      return { count }
    } catch (error) {
      console.error('Failed to delete movements:', error)
      throw new Error('Gagal menghapus mutasi benang terpilih.')
    }
  })

// Consumptions
const LOT_NOT_FOUND = 'Lot tidak ditemukan.'
const LOT_YARN_MISMATCH = 'Benang order tidak sama dengan benang lot.'
const INSUFFICIENT_STOCK = 'Stock tidak cukup.'
const KNOWN_ERRORS = new Set([LOT_NOT_FOUND, LOT_YARN_MISMATCH])

export const createConsumptions = createServerFn({ method: 'POST' })
  .inputValidator(createConsumptionsSchema)
  .handler(async ({ data }) => {
    try {
      const count = await prisma.$transaction(
        async (tx) => {
          for (const item of data.items) {
            const lot = await tx.yarnLot.findUnique({
              where: { id: item.lotId },
              select: { id: true, yarnId: true },
            })
            if (!lot) throw new Error(LOT_NOT_FOUND)
            // diperiksa per item, karena tiap order bisa memakai benang berbeda
            if (lot.yarnId !== item.yarnId) throw new Error(LOT_YARN_MISMATCH)

            const sumAt = (where: {
              toLocation?: Department
              fromLocation?: Department
            }) =>
              tx.yarnMovement.aggregate({
                where: { lotId: lot.id, ...where },
                _sum: { coneCount: true, weightKg: true },
              })
            const [incoming, outgoing] = await Promise.all([
              sumAt({ toLocation: item.fromLocation }),
              sumAt({ fromLocation: item.fromLocation }),
            ])
            const availableCones =
              (incoming._sum.coneCount ?? 0) - (outgoing._sum.coneCount ?? 0)
            const availableKg =
              Number(incoming._sum.weightKg ?? 0) -
              Number(outgoing._sum.weightKg ?? 0)

            if (item.cones > availableCones) throw new Error(INSUFFICIENT_STOCK)

            const kg =
              item.cones === availableCones
                ? roundTo(availableKg, 4)
                : roundTo((item.cones * availableKg) / availableCones, 4)

            // Satu order = satu YarnWeftUsed. Pemakaian bertahap dari beberapa
            // lot menempel sebagai beberapa movement di header yang sama.
            const weftUsed = await tx.yarnWeftUsed.upsert({
              where: { instructionOrderId: item.instructionOrderId },
              create: {
                yarnId: item.yarnId,
                instructionOrderId: item.instructionOrderId,
                pickPerInch: item.pickPerInch,
                reedWidth: item.reedWidth,
                instructionLength: item.instructionLength,
                weightPerConeUsed: item.weightPerConeUsed,
              },
              update: {},
            })

            await tx.yarnMovement.create({
              data: {
                lotId: lot.id,
                yarnWeftUsedId: weftUsed.id,
                date: new Date(data.date),
                type: 'CONSUMPTION',
                fromLocation: item.fromLocation,
                toLocation: null,
                coneCount: item.cones,
                weightKg: kg,
                weightPerConeUsed: roundTo(kg / item.cones, 4),
                note: item.note ?? null,
              },
            })
          }
          return data.items.length
        },
        { timeout: 20_000 },
      )
      return { count }
    } catch (error) {
      console.error('Failed to create consumptions:', error)
      if (error instanceof Error && KNOWN_ERRORS.has(error.message)) throw error
      throw new Error('Gagal mencatat pemakaian benang.')
    }
  })

// // ─── POST: Create YarnWeftUsed ────────────────────────────────────────────────

// export const createYarnWeftUsed = createServerFn({ method: 'POST' })
//   .inputValidator(createYarnWeftUsedSchema)
//   .handler(async ({ data }) => {
//     try {
//       const record = await prisma.yarnWeftUsed.create({
//         data: {
//           yarnId: data.yarnId,
//           instructionOrderId: data.instructionOrderId,
//           pickPerInch: data.pickPerInch,
//           reedWidth: data.reedWidth,
//           instructionLength: data.instructionLength,
//           weightPerConeUsed: data.weightPerConeUsed,
//           note: data.note ?? null,
//         },
//       })

//       return { id: record.id }
//     } catch (error) {
//       console.error('Failed to create yarn weft used:', error)
//       throw new Error('Gagal menambahkan kebutuhan pakan.')
//     }
//   })

// // ─── POST: Update YarnWeftUsed ────────────────────────────────────────────────

// export const updateYarnWeftUsed = createServerFn({ method: 'POST' })
//   .inputValidator(updateYarnWeftUsedSchema)
//   .handler(async ({ data }) => {
//     try {
//       const { id, ...updateData } = data
//       const record = await prisma.yarnWeftUsed.update({
//         where: { id },
//         data: {
//           yarnId: updateData.yarnId,
//           instructionOrderId: updateData.instructionOrderId,
//           pickPerInch: updateData.pickPerInch,
//           reedWidth: updateData.reedWidth,
//           instructionLength: updateData.instructionLength,
//           weightPerConeUsed: updateData.weightPerConeUsed,
//           note: updateData.note ?? null,
//           updatedAt: new Date(),
//         },
//       })

//       return { id: record.id }
//     } catch (error) {
//       console.error('Failed to update yarn weft used:', error)
//       throw new Error('Gagal memperbarui kebutuhan pakan.')
//     }
//   })

// // ─── POST: Delete YarnWeftUsed ────────────────────────────────────────────────

// export const deleteYarnWeftUsed = createServerFn({ method: 'POST' })
//   .inputValidator(z.object({ id: z.string() }))
//   .handler(async ({ data }) => {
//     try {
//       await prisma.yarnWeftUsed.delete({ where: { id: data.id } })
//       return { id: data.id }
//     } catch (error) {
//       console.error('Failed to delete yarn weft used:', error)
//       throw new Error('Gagal menghapus kebutuhan pakan.')
//     }
//   })

// // ─── POST: Delete many YarnWeftUsed ──────────────────────────────────────────

// export const deleteManyYarnWeftUsed = createServerFn({ method: 'POST' })
//   .inputValidator(z.object({ ids: z.array(z.string()).min(1) }))
//   .handler(async ({ data }) => {
//     try {
//       const result = await prisma.yarnWeftUsed.deleteMany({
//         where: { id: { in: data.ids } },
//       })
//       return { count: result.count }
//     } catch (error) {
//       console.error('Failed to delete many yarn weft used:', error)
//       throw new Error('Gagal menghapus kebutuhan pakan terpilih.')
//     }
//   })
