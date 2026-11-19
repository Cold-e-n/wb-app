import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { prisma } from '@/db'
import {
  createInstructionOrderSchema,
  createManyInstructionOrderSchema,
  updateInstructionOrderSchema,
  updateManyIndividuallyInstructionOrderSchema,
  updateManyInstructionOrderSchema,
} from '@/types/InstructionOrder'

// ─── GET: List all instruction orders ────────────────────────────────────────

export const getInstructionOrders = createServerFn({
  method: 'GET',
}).handler(async () => {
  try {
    const orders = await prisma.instructionOrder.findMany({
      include: {
        fabricConstruction: {
          include: {
            fabricSpec: {
              include: {
                fabric: {
                  select: { id: true, name: true },
                },
                warpYarn: {
                  select: { id: true, name: true },
                },
                weftYarn: {
                  select: { id: true, name: true },
                },
              },
            },
          },
        },
        weavingMachine: {
          select: {
            id: true,
            name: true,
            slug: true,
            width: true,
            type: true,
          },
        },
      },
      orderBy: [{ instructionDate: 'desc' }, { wbNo: 'desc' }],
    })

    return orders.map((order) => ({
      ...order,
      fabricConstruction: {
        ...order.fabricConstruction,
        coneCount: Number(order.fabricConstruction.coneCount),
        beamWidth: Number(order.fabricConstruction.beamWidth),
        fabricId: order.fabricConstruction.fabricSpec.fabricId,
        fabricSpec: {
          ...order.fabricConstruction.fabricSpec,
          reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
        },
      },
    })) as unknown as Array<InstructionOrderWithRelation>
  } catch (error) {
    console.error('Failed to fetch instruction orders:', error)
    throw new Error('Gagal mengambil data instruksi order.')
  }
})

// ─── GET: Single instruction order by ID ─────────────────────────────────────

export const getInstructionOrderById = createServerFn({
  method: 'GET',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    try {
      const order = await prisma.instructionOrder.findUnique({
        where: { id: data.id },
        include: {
          fabricConstruction: {
            include: {
              fabricSpec: {
                include: {
                  fabric: { select: { id: true, name: true } },
                  warpYarn: { select: { id: true, name: true } },
                  weftYarn: { select: { id: true, name: true } },
                },
              },
              parentConstruction: true,
              childConstructions: true,
            },
          },
          weavingMachine: {
            select: {
              id: true,
              name: true,
              slug: true,
              width: true,
              type: true,
            },
          },
        },
      })

      if (!order) return null

      return {
        ...order,
        fabricConstruction: {
          ...order.fabricConstruction,
          coneCount: Number(order.fabricConstruction.coneCount),
          beamWidth: Number(order.fabricConstruction.beamWidth),
          fabricId: order.fabricConstruction.fabricSpec.fabricId,
          fabricSpec: {
            ...order.fabricConstruction.fabricSpec,
            reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
          },
        },
      } as unknown as InstructionOrderWithRelation
    } catch (error) {
      console.error('Failed to fetch instruction order by id:', error)
      throw new Error('Gagal mengambil detail instruksi order.')
    }
  })

// ─── GET: Single instruction order by WB No ─────────────────────────────────────

export const getInstructionOrderByWbNo = createServerFn({
  method: 'GET',
})
  .inputValidator(z.object({ wbNo: z.string() }))
  .handler(async ({ data }) => {
    try {
      const order = await prisma.instructionOrder.findFirst({
        where: { wbNo: data.wbNo },
        include: {
          fabricConstruction: {
            include: {
              fabricSpec: {
                include: {
                  fabric: { select: { id: true, name: true } },
                  warpYarn: { select: { id: true, name: true } },
                  weftYarn: { select: { id: true, name: true } },
                },
              },
              parentConstruction: true,
              childConstructions: true,
            },
          },
          weavingMachine: {
            select: {
              id: true,
              name: true,
              slug: true,
              width: true,
              type: true,
            },
          },
        },
      })

      if (!order) return null

      return {
        ...order,
        fabricConstruction: {
          ...order.fabricConstruction,
          coneCount: Number(order.fabricConstruction.coneCount),
          beamWidth: Number(order.fabricConstruction.beamWidth),
          fabricId: order.fabricConstruction.fabricSpec.fabricId,
          fabricSpec: {
            ...order.fabricConstruction.fabricSpec,
            reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
          },
        },
      } as unknown as InstructionOrderWithRelation
    } catch (error) {
      console.error('Failed to fetch instruction order by wb no:', error)
      throw new Error('Gagal mengambil detail instruksi order.')
    }
  })

// ─── GET: Next WB No ──────────────────────────────────────────────────────────

export const getNextWbNo = createServerFn({
  method: 'GET',
}).handler(async () => {
  try {
    const allOrders = await prisma.instructionOrder.findMany({
      select: { wbNo: true },
    })

    let maxWbNumeric = 0
    for (const order of allOrders) {
      const num = extractWbNumeric(order.wbNo)
      if (num > maxWbNumeric) maxWbNumeric = num
    }

    const nextNumeric = maxWbNumeric + 1
    const nextWbNo = nextNumeric.toString().padStart(4, '0')
    return nextWbNo
  } catch (error) {
    console.error('Failed to get next WB number:', error)
    return '0001'
  }
})

export const createInstructionOrder = createServerFn({
  method: 'POST',
})
  .inputValidator(createInstructionOrderSchema)
  .handler(async ({ data }) => {
    try {
      const order = await prisma.instructionOrder.create({
        data: {
          fabricConstructionId: data.fabricConstructionId,
          weavingMachineid: data.weavingMachineid,
          wbNo: data.wbNo,
          instructionContent: data.instructionContent ?? undefined,
          headerRemark: data.headerRemark,
          warpingRemark: data.warpingRemark,
          beamingRemark: data.beamingRemark,
          weavingRemark: data.weavingRemark,
          instructionDate: data.instructionDate,
          warpingDate: data.warpingDate,
          beamingDate: data.beamingDate,
          weavingDate: data.weavingDate,
        },
        include: {
          fabricConstruction: {
            include: {
              fabricSpec: {
                include: {
                  fabric: { select: { id: true, name: true } },
                  warpYarn: { select: { id: true, name: true } },
                  weftYarn: { select: { id: true, name: true } },
                },
              },
            },
          },
          weavingMachine: {
            select: {
              id: true,
              name: true,
              slug: true,
              width: true,
              type: true,
            },
          },
        },
      })

      return {
        ...order,
        fabricConstruction: {
          ...order.fabricConstruction,
          coneCount: Number(order.fabricConstruction.coneCount),
          beamWidth: Number(order.fabricConstruction.beamWidth),
          fabricId: order.fabricConstruction.fabricSpec.fabricId,
          fabricSpec: {
            ...order.fabricConstruction.fabricSpec,
            reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
          },
        },
      }
    } catch (error) {
      console.error('Failed to create instruction order:', error)
      throw new Error('Gagal menambahkan instruksi order.')
    }
  })

export const createManyInstructionOrders = createServerFn({
  method: 'POST',
})
  .inputValidator(createManyInstructionOrderSchema)
  .handler(async ({ data }) => {
    try {
      // $transaction dengan array of promises = semua jalan dalam satu
      // transaction; kalau salah satu gagal, semuanya di-rollback (atomic).
      const orders = await prisma.$transaction(
        data.entries.map((entry) =>
          prisma.instructionOrder.create({
            data: {
              fabricConstructionId: entry.fabricConstructionId,
              weavingMachineid: entry.weavingMachineid,
              wbNo: entry.wbNo,
              instructionContent: entry.instructionContent ?? undefined,
              headerRemark: entry.headerRemark,
              warpingRemark: entry.warpingRemark,
              beamingRemark: entry.beamingRemark,
              weavingRemark: entry.weavingRemark,
              instructionDate: entry.instructionDate,
              warpingDate: entry.warpingDate,
              beamingDate: entry.beamingDate,
              weavingDate: entry.weavingDate,
            },
            include: {
              fabricConstruction: {
                include: {
                  fabricSpec: {
                    include: {
                      fabric: { select: { id: true, name: true } },
                      warpYarn: { select: { id: true, name: true } },
                      weftYarn: { select: { id: true, name: true } },
                    },
                  },
                },
              },
              weavingMachine: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  width: true,
                  type: true,
                },
              },
            },
          }),
        ),
      )

      return {
        count: orders.length,
        orders: orders.map((order) => ({
          ...order,
          fabricConstruction: {
            ...order.fabricConstruction,
            coneCount: Number(order.fabricConstruction.coneCount),
            beamWidth: Number(order.fabricConstruction.beamWidth),
            fabricId: order.fabricConstruction.fabricSpec.fabricId,
            fabricSpec: {
              ...order.fabricConstruction.fabricSpec,
              reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
            },
          },
        })),
      }
    } catch (error) {
      console.error('Failed to create many instruction orders:', error)
      throw new Error(
        'Gagal membuat banyak instruksi order. Tidak ada data yang tersimpan.',
      )
    }
  })

// ─── UPDATE ───────────────────────────────────────────────────────────────────
export const updateInstructionOrder = createServerFn({
  method: 'POST',
})
  .inputValidator(updateInstructionOrderSchema)
  .handler(async ({ data }) => {
    try {
      const { id, ...updateData } = data

      const order = await prisma.instructionOrder.update({
        where: { id },
        data: {
          fabricConstructionId: updateData.fabricConstructionId,
          weavingMachineid: updateData.weavingMachineid,
          wbNo: updateData.wbNo,
          instructionContent: updateData.instructionContent ?? undefined,
          headerRemark: updateData.headerRemark,
          warpingRemark: updateData.warpingRemark,
          beamingRemark: updateData.beamingRemark,
          weavingRemark: updateData.weavingRemark,
          instructionDate: updateData.instructionDate,
          warpingDate: updateData.warpingDate,
          beamingDate: updateData.beamingDate,
          weavingDate: updateData.weavingDate,
          updatedAt: new Date(),
        },
        include: {
          fabricConstruction: {
            include: {
              fabricSpec: {
                include: {
                  fabric: { select: { id: true, name: true } },
                  warpYarn: { select: { id: true, name: true } },
                  weftYarn: { select: { id: true, name: true } },
                },
              },
            },
          },
          weavingMachine: {
            select: {
              id: true,
              name: true,
              slug: true,
              width: true,
              type: true,
            },
          },
        },
      })

      return {
        ...order,
        fabricConstruction: {
          ...order.fabricConstruction,
          coneCount: Number(order.fabricConstruction.coneCount),
          beamWidth: Number(order.fabricConstruction.beamWidth),
          fabricId: order.fabricConstruction.fabricSpec.fabricId,
          fabricSpec: {
            ...order.fabricConstruction.fabricSpec,
            reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
          },
        },
      }
    } catch (error) {
      console.error('Failed to update instruction order:', error)
      throw new Error('Gagal memperbarui instruksi order.')
    }
  })

// ─── UPDATE MANY ──────────────────────────────────────────────────────────────
export const updateManyInstructionOrders = createServerFn({
  method: 'POST',
})
  .inputValidator(updateManyInstructionOrderSchema)
  .handler(async ({ data }) => {
    try {
      const { ids, data: updateData } = data

      // Extract the non-relation fields for direct update
      const updatePayload: any = {
        updatedAt: new Date(),
      }

      if (updateData.weavingMachineid !== undefined)
        updatePayload.weavingMachineid = updateData.weavingMachineid
      if (updateData.headerRemark !== undefined)
        updatePayload.headerRemark = updateData.headerRemark
      if (updateData.warpingRemark !== undefined)
        updatePayload.warpingRemark = updateData.warpingRemark
      if (updateData.beamingRemark !== undefined)
        updatePayload.beamingRemark = updateData.beamingRemark
      if (updateData.weavingRemark !== undefined)
        updatePayload.weavingRemark = updateData.weavingRemark
      if (updateData.instructionDate !== undefined)
        updatePayload.instructionDate = updateData.instructionDate
      if (updateData.warpingDate !== undefined)
        updatePayload.warpingDate = updateData.warpingDate
      if (updateData.beamingDate !== undefined)
        updatePayload.beamingDate = updateData.beamingDate
      if (updateData.weavingDate !== undefined)
        updatePayload.weavingDate = updateData.weavingDate

      const result = await prisma.instructionOrder.updateMany({
        where: { id: { in: ids } },
        data: updatePayload,
      })

      return result
    } catch (error) {
      console.error('Failed to update many instruction orders:', error)
      throw new Error('Gagal memperbarui instruksi order terpilih.')
    }
  })

// ─── UPDATE MANY (nilai berbeda per record) ───────────────────────────────────
export const updateManyInstructionOrdersIndividually = createServerFn({
  method: 'POST',
})
  .inputValidator(updateManyIndividuallyInstructionOrderSchema)
  .handler(async ({ data }) => {
    try {
      const now = new Date()

      // Satu transaksi: semua berhasil atau tidak ada yang tersimpan
      const results = await prisma.$transaction(
        data.items.map(({ id, ...fields }) =>
          prisma.instructionOrder.update({
            where: { id },
            data: { ...fields, updatedAt: now },
            select: { id: true },
          }),
        ),
      )

      return { count: results.length }
    } catch (error) {
      console.error(
        'Failed to update many instruction orders individually:',
        error,
      )
      throw new Error(
        'Gagal memperbarui instruksi order terpilih. Tidak ada data yang tersimpan.',
      )
    }
  })

// ─── DELETE ───────────────────────────────────────────────────────────────────

export const deleteInstructionOrder = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string() }))
  .handler(async ({ data }) => {
    try {
      const order = await prisma.instructionOrder.delete({
        where: { id: data.id },
      })

      return order
    } catch (error) {
      console.error('Failed to delete instruction order:', error)
      throw new Error('Gagal menghapus instruksi order.')
    }
  })

export const deleteManyInstructionOrders = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ ids: z.array(z.string()) }))
  .handler(async ({ data }) => {
    try {
      const result = await prisma.instructionOrder.deleteMany({
        where: { id: { in: data.ids } },
      })

      return result
    } catch (error) {
      console.error('Failed to delete many instruction orders:', error)
      throw new Error(
        'Gagal menghapus instruksi order terpilih. Beberapa data mungkin masih digunakan.',
      )
    }
  })

// ─── DUPLICATE (BULK) ────────────────────────────────────────────────────────

/**
 * Extracts the numeric portion from a WB number string.
 * Strips any trailing non-digit characters (e.g. "0049 A" → 49, "0050" → 50).
 */
function extractWbNumeric(wbNo: string): number {
  // Match the leading numeric portion (possibly zero-padded), ignoring trailing letters/spaces
  const match = wbNo.match(/^(\d+)/)
  return match ? parseInt(match[1], 10) : 0
}

export const duplicateManyInstructionOrders = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ ids: z.array(z.string()).min(1) }))
  .handler(async ({ data }) => {
    try {
      // 1. Find the latest (highest) WB number across ALL instruction orders
      const allOrders = await prisma.instructionOrder.findMany({
        select: { wbNo: true },
      })

      let maxWbNumeric = 0
      for (const order of allOrders) {
        const num = extractWbNumeric(order.wbNo)
        if (num > maxWbNumeric) maxWbNumeric = num
      }

      // 2. Fetch the selected instruction orders to duplicate
      const selectedOrders = await prisma.instructionOrder.findMany({
        where: { id: { in: data.ids } },
        orderBy: { wbNo: 'asc' },
      })

      if (selectedOrders.length === 0) {
        throw new Error('Tidak ada instruksi order yang ditemukan.')
      }

      // 3. Create duplicates in a transaction with new sequential WB numbers
      const orders = await prisma.$transaction(
        selectedOrders.map((order, index) => {
          const newWbNumeric = maxWbNumeric + 1 + index
          const newWbNo = newWbNumeric.toString().padStart(4, '0')

          return prisma.instructionOrder.create({
            data: {
              fabricConstructionId: order.fabricConstructionId,
              weavingMachineid: order.weavingMachineid,
              wbNo: newWbNo,
              instructionContent: order.instructionContent ?? undefined,
              headerRemark: order.headerRemark,
              warpingRemark: order.warpingRemark,
              beamingRemark: order.beamingRemark,
              weavingRemark: order.weavingRemark,
              instructionDate: order.instructionDate,
              warpingDate: order.warpingDate,
              beamingDate: order.beamingDate,
              weavingDate: order.weavingDate,
            },
            include: {
              fabricConstruction: {
                include: {
                  fabricSpec: {
                    include: {
                      fabric: { select: { id: true, name: true } },
                      warpYarn: { select: { id: true, name: true } },
                      weftYarn: { select: { id: true, name: true } },
                    },
                  },
                },
              },
              weavingMachine: {
                select: {
                  id: true,
                  name: true,
                  slug: true,
                  width: true,
                  type: true,
                },
              },
            },
          })
        }),
      )

      return {
        count: orders.length,
        orders: orders.map((order) => ({
          ...order,
          fabricConstruction: {
            ...order.fabricConstruction,
            coneCount: Number(order.fabricConstruction.coneCount),
            beamWidth: Number(order.fabricConstruction.beamWidth),
            fabricId: order.fabricConstruction.fabricSpec.fabricId,
            fabricSpec: {
              ...order.fabricConstruction.fabricSpec,
              reedWidth: Number(order.fabricConstruction.fabricSpec.reedWidth),
            },
          },
        })),
      }
    } catch (error) {
      console.error('Failed to duplicate instruction orders:', error)
      throw new Error(
        'Gagal menduplikasi instruksi order. Tidak ada data yang dibuat.',
      )
    }
  })
