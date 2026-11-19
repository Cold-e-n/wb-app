import { createFileRoute } from '@tanstack/react-router'
import { format } from 'date-fns'
import { enUS } from 'date-fns/locale'
import { prisma } from '@/db'
import { computeInstructionSheetValues } from '@/lib/compute-instruction-sheet-values'
import { fillInstructionSheetTemplate } from '@/lib/fill-instructtion-sheet'
import { decodeWbNo } from '@/lib/utils'

export const Route = createFileRoute('/api/instructions-order/export-excel')({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url)
        const wbNos = url.searchParams.getAll('wbNos')
        const decodedWbNos = wbNos.map((w) => decodeWbNo(w))

        const [orders, colorLayouts, colors] = await Promise.all([
          prisma.instructionOrder.findMany({
            where: { wbNo: { in: decodedWbNos } },
            include: {
              fabricConstruction: {
                include: {
                  fabricSpec: {
                    include: { fabric: true, warpYarn: true, weftYarn: true },
                  },
                  parentConstruction: true,
                },
              },
              weavingMachine: true,
            },
          }),
          prisma.colorLayout.findMany(),
          prisma.color.findMany({ select: { id: true, name: true } }),
        ])

        if (orders.length === 0) {
          return new Response('Tidak ada instruction order yang cocok', {
            status: 404,
            headers: { 'Content-Type': 'text/plain; charset=utf-8' },
          })
        }

        const sortedOrders = (orders as Array<any>).sort((a, b) =>
          a.wbNo.localeCompare(b.wbNo, undefined, {
            numeric: true,
            sensitivity: 'base',
          }),
        )

        const entries = sortedOrders.map((order) =>
          computeInstructionSheetValues(order, colorLayouts as any, colors),
        )

        const buffer = await fillInstructionSheetTemplate(entries)
        const webBinaryData = new Uint8Array(buffer)

        const filename = `instruction-orders-${format(new Date(), 'dd-MMM-yy', { locale: enUS })}.xlsx`

        return new Response(webBinaryData, {
          status: 200,
          headers: {
            'Content-Type':
              'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Content-Disposition': `attachment; filename="${filename}"`,
            'Content-Length': webBinaryData.byteLength.toString(),
          },
        })
      },
    },
  },
})
