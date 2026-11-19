import { createServerFn } from '@tanstack/react-start'
import { prisma } from '@/db'

export const getDashboardStats = createServerFn({
  method: 'GET',
}).handler(async () => {
  try {
    const [
      totalFabrics,
      totalColors,
      totalColorLayouts,
      totalColorPositions,
      totalInstructionOrders,
      recentColorPositions,
      recentInstructionOrders,
    ] = await Promise.all([
      prisma.fabric.count(),
      prisma.color.count(),
      prisma.colorLayout.count(),
      prisma.colorPosition.count(),
      prisma.instructionOrder.count(),
      prisma.colorPosition.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          wbNo: true,
          createdAt: true,
          fabric: {
            select: { id: true, name: true },
          },
        },
      }),
      prisma.instructionOrder.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          wbNo: true,
          createdAt: true,
          fabricConstruction: {
            select: {
              fabricSpec: {
                select: {
                  fabric: {
                    select: { name: true },
                  },
                },
              },
            },
          },
        },
      }),
    ])

    return {
      totalFabrics,
      totalColors,
      totalColorLayouts,
      totalColorPositions,
      totalInstructionOrders,
      recentColorPositions: recentColorPositions.map((pos) => ({
        ...pos,
        createdAt: pos.createdAt.toISOString(),
      })),
      recentInstructionOrders: recentInstructionOrders.map((order) => ({
        ...order,
        createdAt: order.createdAt.toISOString(),
      })),
    }
  } catch (error) {
    console.error('Failed to fetch dashboard stats:', error)
    throw new Error('Gagal mengambil data dashboard.')
  }
})
