import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type {
  FabricConstructionWithRelation,
  SpecSnapshot,
} from '@/types/FabricConstruction'
import type { FabricSpec } from '@/prisma-generated/client'
import { specSnapshotSchema } from '@/types/FabricConstruction'
import { prisma } from '@/db'

export const buildSpecSnapshot = (fabricSpec: FabricSpec): SpecSnapshot => {
  return specSnapshotSchema.parse({
    cutmarkPerRoll: fabricSpec.cutmarkPerRoll,
    totalEnds: fabricSpec.totalEnds,
    reedWidth: Number(fabricSpec.reedWidth),
    reedNo: fabricSpec.reedNo,
    fringe: fabricSpec.fringe ?? undefined,
    pickPerInch: fabricSpec.pickPerInch,
  })
}

export const getFabricConstructions = createServerFn({
  method: 'GET',
}).handler(async () => {
  try {
    const fabricConstructions = await prisma.fabricConstruction.findMany({
      include: fabricConstructionFullInclude,
      orderBy: {
        createdAt: 'desc',
      },
    })

    // Kumpulan id yang menjadi parent dari construction lain, dipakai untuk
    // menandai hasChildren tanpa perlu query tambahan per baris.
    const parentIds = new Set(
      fabricConstructions
        .map((c) => c.parentConstructionId)
        .filter((id): id is string => Boolean(id)),
    )

    return fabricConstructions.map((construction) => ({
      ...normalizeFabricConstruction(construction),
      hasChildren: parentIds.has(construction.id),
    }))
  } catch (error) {
    console.error('Failed to fetch fabric constructions:', error)
    throw new Error('Gagal mengambil data konstruksi kain.')
  }
})

export const getFabricConstructionById = createServerFn({
  method: 'GET',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    try {
      const fabricConstruction = await prisma.fabricConstruction.findUnique({
        where: { id: data.id },
        include: {
          fabricSpec: {
            include: {
              fabric: {
                select: {
                  id: true,
                  name: true,
                },
              },
              warpYarn: {
                select: {
                  id: true,
                  name: true,
                },
              },
              weftYarn: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      })

      if (!fabricConstruction) return null

      let currentId = data.id
      const effectedChildrenId: Array<{ id: string; constructionId: string }> =
        []

      while (true) {
        const children = await prisma.fabricConstruction.findFirst({
          where: {
            parentConstructionId: currentId,
          },
          select: {
            id: true,
            constructionId: true,
          },
        })

        if (!children) break
        effectedChildrenId.push({
          id: children.id,
          constructionId: children.constructionId,
        })
        currentId = children.id
      }

      return {
        ...fabricConstruction,
        hasChildren: effectedChildrenId.length > 0,
        effectedChildren: effectedChildrenId,
        coneCount: Number(fabricConstruction.coneCount),
        fabricId: fabricConstruction.fabricSpec.fabricId,
        beamWidth: Number(fabricConstruction.beamWidth),
        fabricSpec: {
          ...fabricConstruction.fabricSpec,
          reedWidth: Number(fabricConstruction.fabricSpec.reedWidth),
        },
      }
    } catch (error) {
      console.error('Failed to fetch fabric construction by id:', error)
      throw new Error('Gagal mengambil detail konstruksi kain.')
    }
  })

// Helper to include full fabric construction data with all relations
const fabricConstructionFullInclude = {
  fabricSpec: {
    include: {
      fabric: { select: { id: true, name: true } },
      warpYarn: { select: { id: true, name: true } },
      weftYarn: { select: { id: true, name: true } },
    },
  },
} as const

// Helper to normalize numeric fields of a raw prisma result
const normalizeFabricConstruction = <
  T extends {
    coneCount: number
    beamWidth: number
    fabricSpec: {
      reedWidth: FabricSpec['reedWidth']
      fabricId: string
    }
  },
>(
  fc: T,
) => {
  return {
    ...fc,
    coneCount: Number(fc.coneCount),
    beamWidth: Number(fc.beamWidth),
    fabricId: fc.fabricSpec.fabricId,
    fabricSpec: {
      ...fc.fabricSpec,
      reedWidth: Number(fc.fabricSpec.reedWidth),
    },
  }
}

export const getFabricConstructionByConstructionId = createServerFn({
  method: 'GET',
})
  .inputValidator(z.object({ constructionId: z.string() }))
  .handler(async ({ data }) => {
    try {
      const fabricConstruction = await prisma.fabricConstruction.findUnique({
        where: { constructionId: data.constructionId },
        include: fabricConstructionFullInclude,
      })

      if (!fabricConstruction) return null

      // ── Walk UP: collect parent chain (from immediate parent to root) ──
      const parentChainRaw: Array<typeof fabricConstruction> = []
      let parentId = fabricConstruction.parentConstructionId
      while (parentId) {
        const parent = await prisma.fabricConstruction.findUnique({
          where: { id: parentId },
          include: fabricConstructionFullInclude,
        })
        if (!parent) break
        parentChainRaw.unshift(parent) // prepend so order is root → parent
        parentId = parent.parentConstructionId
      }

      // ── Walk DOWN: collect child chain (from immediate child to leaf) ──
      const childChainRaw: Array<typeof fabricConstruction> = []
      let currentId = fabricConstruction.id
      while (true) {
        const child = await prisma.fabricConstruction.findFirst({
          where: { parentConstructionId: currentId },
          include: fabricConstructionFullInclude,
        })
        if (!child) break
        childChainRaw.push(child)
        currentId = child.id
      }

      // effectedChildren IDs (for backwards-compat with cascade alert)
      const effectedChildrenId = childChainRaw.map((c) => ({
        id: c.id,
        constructionId: c.constructionId,
      }))

      return {
        ...normalizeFabricConstruction(fabricConstruction),
        hasChildren: childChainRaw.length > 0,
        effectedChildren: effectedChildrenId,
        parentChain: parentChainRaw.map(normalizeFabricConstruction),
        childChain: childChainRaw.map(normalizeFabricConstruction),
      }
    } catch (error) {
      console.error(
        'Failed to fetch fabric construction by construction id:',
        error,
      )
      throw new Error('Gagal mengambil detail konstruksi kain.')
    }
  })

const createFabricConstructionSchema = z.object({
  fabricSpecId: z.string().min(1),
  rollCount: z.number().min(1),
  warpingMachine: z.string(),
  coneCount: z.number().min(0.01),
  sectionCount: z.number().min(1),
  sectionLength: z.number().min(1),
  beamWidth: z.number().min(0.01),
  cutmarkValue: z.string(),
  spareEnds: z.number().min(0),
  beamingLoss: z.number().optional(),
  constructionId: z.string().min(1),
  coneLength: z.number().min(1),
  creelCount: z.number().optional(),
  parentConstructionId: z.string().nullable().optional(),
})

export const createFabricConstruction = createServerFn({
  method: 'POST',
})
  .inputValidator(createFabricConstructionSchema)
  .handler(async ({ data }) => {
    try {
      const spec = await prisma.fabricSpec.findUniqueOrThrow({
        where: { id: data.fabricSpecId },
      })

      const warpingMachineValue =
        data.warpingMachine.toUpperCase() === 'BENN_KM' ? 'BENN_KM' : 'MO_TS'
      const fabricConstruction = await prisma.fabricConstruction.create({
        data: {
          fabricSpecId: data.fabricSpecId,
          constructionId: data.constructionId,
          rollCount: data.rollCount,
          warpingMachine: warpingMachineValue,
          coneCount: data.coneCount,
          sectionCount: data.sectionCount,
          sectionLength: data.sectionLength,
          beamWidth: data.beamWidth,
          cutmarkValue: data.cutmarkValue,
          spareEnds: data.spareEnds,
          beamingLoss: data.beamingLoss ?? undefined,
          coneLength: data.coneLength,
          creelCount: data.creelCount ?? 1,
          parentConstructionId: data.parentConstructionId ?? null,
          specSnapshot: buildSpecSnapshot(spec),
        },
        include: {
          fabricSpec: {
            include: {
              fabric: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      })

      return {
        ...fabricConstruction,
        coneCount: Number(fabricConstruction.coneCount),
        fabricId: fabricConstruction.fabricSpec.fabricId,
        beamWidth: Number(fabricConstruction.beamWidth),
        fabricSpec: {
          ...fabricConstruction.fabricSpec,
          reedWidth: Number(fabricConstruction.fabricSpec.reedWidth),
        },
      }
    } catch (error) {
      console.error('Failed to create fabric construction:', error)
      throw new Error('Gagal menambahkan konstruksi kain.')
    }
  })

const createManyFabricConstructionsSchema = z.object({
  entries: z
    .array(createFabricConstructionSchema)
    .min(2, 'Minimal 2 konstruksi untuk endpoint ini'),
})

export const createFabricConstructions = createServerFn({
  method: 'POST',
})
  .inputValidator(createManyFabricConstructionsSchema)
  .handler(async ({ data }) => {
    try {
      for (let i = 1; i < data.entries.length; i++) {
        const parent = data.entries[i - 1]
        const child = data.entries[i]
        const parentUsage =
          parent.warpingMachine === 'BENN_KM'
            ? parent.sectionCount * parent.sectionLength
            : (parent.sectionLength + 8) * parent.sectionCount
        const expectedRemainder = parent.coneLength - parentUsage

        if (child.coneLength !== expectedRemainder) {
          throw new Error(
            `coneLength konstruksi ke-${i + 1} tidak sesuai dengan sisa konstruksi sebelumnya. ` +
              `Diharapkan ${expectedRemainder}m, diterima ${child.coneLength}m.`,
          )
        }

        if (child.parentConstructionId !== parent.constructionId) {
          throw new Error(
            `parentConstructionId konstruksi ke-${i + 1} tidak sesuai.`,
          )
        }
      }

      const results = await prisma.$transaction(async (tx) => {
        const created: Array<FabricConstructionWithRelation> = []
        const specIds = [
          ...new Set(data.entries.map((entry) => entry.fabricSpecId)),
        ]
        const specs = await tx.fabricSpec.findMany({
          where: { id: { in: specIds } },
        })
        const specMap = new Map(specs.map((spec) => [spec.id, spec]))

        for (let i = 0; i < data.entries.length; i++) {
          const entry = data.entries[i]

          const warpingMachineValue =
            entry.warpingMachine.toUpperCase() === 'BENN_KM'
              ? 'BENN_KM'
              : 'MO_TS'

          const actualParentId: string | null =
            i > 0 ? created[i - 1].id : (entry.parentConstructionId ?? null)

          const construction = await tx.fabricConstruction.create({
            data: {
              fabricSpecId: entry.fabricSpecId,
              constructionId: entry.constructionId,
              rollCount: entry.rollCount,
              warpingMachine: warpingMachineValue,
              coneCount: entry.coneCount,
              sectionCount: entry.sectionCount,
              sectionLength: entry.sectionLength,
              beamWidth: entry.beamWidth,
              cutmarkValue: entry.cutmarkValue,
              spareEnds: entry.spareEnds,
              beamingLoss: entry.beamingLoss ?? undefined,
              coneLength: entry.coneLength,
              creelCount: entry.creelCount ?? 1,
              parentConstructionId: actualParentId,
              specSnapshot: buildSpecSnapshot(specMap.get(entry.fabricSpecId)!),
            },
            include: {
              fabricSpec: {
                include: {
                  fabric: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          })

          created.push(
            construction as unknown as FabricConstructionWithRelation,
          )
        }

        return created
      })

      return results.map((construction) => ({
        ...construction,
        coneCount: Number(construction.coneCount),
        fabricId: construction.fabricSpec.fabricId,
        beamWidth: Number(construction.beamWidth),
        fabricSpec: {
          ...construction.fabricSpec,
          reedWidth: Number(construction.fabricSpec.reedWidth),
        },
      }))
    } catch (error) {
      console.error('Failed to create fabric constructions:', error)
      if (error instanceof Error) throw error
      throw new Error('Gagal menambahkan konstruksi kain.')
    }
  })

const updateFabricConstructionSchema = createFabricConstructionSchema.extend({
  id: z.string(),
})

export const updateFabricConstruction = createServerFn({
  method: 'POST',
})
  .inputValidator(updateFabricConstructionSchema)
  .handler(async ({ data }) => {
    try {
      const { id, ...updateData } = data
      const existing = await prisma.fabricConstruction.findUniqueOrThrow({
        where: { id },
        select: { fabricSpecId: true },
      })
      const fabricSpecChanged =
        existing.fabricSpecId !== updateData.fabricSpecId

      const snapshotUpdate = fabricSpecChanged
        ? {
            specSnapshot: buildSpecSnapshot(
              await prisma.fabricSpec.findUniqueOrThrow({
                where: { id: updateData.fabricSpecId },
              }),
            ),
          }
        : {} // gak disentuh — snapshot lama dipertahankan

      const warpingMachineValue =
        updateData.warpingMachine.toUpperCase() === 'BENN_KM'
          ? 'BENN_KM'
          : 'MO_TS'
      const result = await prisma.$transaction(async (tx) => {
        // 1. Update Kain Utama (Parent yang sedang di-edit)
        const parentNode = await tx.fabricConstruction.update({
          where: { id },
          data: {
            fabricSpecId: updateData.fabricSpecId,
            rollCount: updateData.rollCount,
            warpingMachine: warpingMachineValue,
            coneCount: updateData.coneCount,
            sectionCount: updateData.sectionCount,
            sectionLength: updateData.sectionLength,
            beamWidth: updateData.beamWidth,
            cutmarkValue: updateData.cutmarkValue,
            spareEnds: updateData.spareEnds,
            beamingLoss: updateData.beamingLoss ?? undefined,
            coneLength: updateData.coneLength,
            creelCount: updateData.creelCount ?? 1,
            ...snapshotUpdate,
            updatedAt: new Date(),
          },
          include: {
            fabricSpec: {
              include: {
                fabric: {
                  select: { id: true, name: true },
                },
              },
            },
          },
        })

        // 2. Lakukan Cascade Turun ke Child
        let currentParent = parentNode
        const effectedChildren: Array<string> = [] // Array penyimpan nama/ID kain yang terdampak

        while (true) {
          const child = await tx.fabricConstruction.findFirst({
            where: { parentConstructionId: currentParent.id },
          })

          if (!child) break

          // Hitung pemakaian oleh parent
          const parentUsage =
            currentParent.warpingMachine === 'BENN_KM'
              ? currentParent.sectionCount * currentParent.sectionLength
              : (currentParent.sectionLength + 8) * currentParent.sectionCount

          const expectedRemainder = currentParent.coneLength - parentUsage

          // Update child
          const updatedChild = await tx.fabricConstruction.update({
            where: { id: child.id },
            data: {
              coneLength: expectedRemainder,
              updatedAt: new Date(),
            },
          })

          effectedChildren.push(updatedChild.constructionId) // Simpan nama kainnya

          // @ts-ignore - Supaya TypeScript tidak rewel soal field fabricSpec untuk loop selanjutnya
          currentParent = updatedChild
        }

        return { parentNode, effectedChildren }
      })

      // Return data parent beserta daftar anak yang terdampak ke Frontend
      return {
        ...result.parentNode,
        coneCount: Number(result.parentNode.coneCount),
        fabricId: result.parentNode.fabricSpec.fabricId,
        beamWidth: Number(result.parentNode.beamWidth),
        fabricSpec: {
          ...result.parentNode.fabricSpec,
          reedWidth: Number(result.parentNode.fabricSpec.reedWidth),
        },
        effectedChildren: result.effectedChildren,
      }
    } catch (error) {
      console.error('Failed to update fabric construction:', error)
      throw new Error('Gagal memperbarui konstruksi kain.')
    }
  })

export const deleteFabricConstruction = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    try {
      const fabricConstruction = await prisma.fabricConstruction.delete({
        where: { id: data.id },
        include: {
          fabricSpec: {
            include: {
              fabric: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      })

      return {
        ...fabricConstruction,
        coneCount: Number(fabricConstruction.coneCount),
        fabricId: fabricConstruction.fabricSpec.fabricId,
        beamWidth: Number(fabricConstruction.beamWidth),
        fabricSpec: {
          ...fabricConstruction.fabricSpec,
          reedWidth: Number(fabricConstruction.fabricSpec.reedWidth),
        },
      }
    } catch (error) {
      console.error('Failed to delete fabric construction:', error)
      throw new Error('Gagal menghapus konstruksi kain.')
    }
  })

export const deleteManyFabricConstructions = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ ids: z.array(z.string()) }))
  .handler(async ({ data }) => {
    try {
      const result = await prisma.fabricConstruction.deleteMany({
        where: {
          id: { in: data.ids },
        },
      })

      return result
    } catch (error) {
      console.error('Failed to delete many fabric constructions:', error)
      throw new Error(
        'Gagal menghapus konstruksi kain terpilih. Beberapa data mungkin masih digunakan.',
      )
    }
  })
export const duplicateManyFabricConstructions = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ ids: z.array(z.string()).min(1) }))
  .handler(async ({ data }) => {
    try {
      const selectedConstructions = await prisma.fabricConstruction.findMany({
        where: { id: { in: data.ids } },
      })

      if (selectedConstructions.length === 0) {
        throw new Error('Tidak ada konstruksi kain yang ditemukan.')
      }

      // We need createId from cuid2
      const { createId } = await import('@paralleldrive/cuid2')

      const duplicated = await prisma.$transaction(
        selectedConstructions.map((construction) => {
          return prisma.fabricConstruction.create({
            data: {
              fabricSpecId: construction.fabricSpecId,
              constructionId: createId().slice(-7),
              rollCount: construction.rollCount,
              warpingMachine: construction.warpingMachine,
              coneCount: construction.coneCount,
              sectionCount: construction.sectionCount,
              sectionLength: construction.sectionLength,
              beamWidth: construction.beamWidth,
              cutmarkValue: construction.cutmarkValue,
              spareEnds: construction.spareEnds,
              beamingLoss: construction.beamingLoss,
              coneLength: construction.coneLength,
              creelCount: construction.creelCount,
              specSnapshot: construction.specSnapshot ?? undefined,
              parentConstructionId: null, // Reset parent for duplicates to avoid complex chains
            },
            include: {
              fabricSpec: {
                include: {
                  fabric: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            },
          })
        }),
      )

      return {
        count: duplicated.length,
      }
    } catch (error) {
      console.error('Failed to duplicate fabric constructions:', error)
      throw new Error(
        'Gagal menduplikasi konstruksi kain. Tidak ada data yang dibuat.',
      )
    }
  })
