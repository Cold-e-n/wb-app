import { useEffect, useState } from 'react'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { z } from 'zod'
import { MoveLeft, Printer } from 'lucide-react'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { getInstructionOrderByIdQueryOptions } from '@/features/instructions-order/hooks/use-instruction-orders'
import { InstructionSheet } from '@/components/instruction-sheet'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

export const Route = createFileRoute('/_auth/instructions-order/print')({
  validateSearch: z.object({
    batch: z.string().optional(),
  }),
  head: () => ({
    meta: [
      {
        title: `Print Instruksi / Order - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
})

type LoadState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; orders: Array<InstructionOrderWithRelation> }

function RouteComponent() {
  const { batch } = Route.useSearch()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [state, setState] = useState<LoadState>({ status: 'loading' })

  useEffect(() => {
    let cancelled = false

    const resolveBatch = async () => {
      if (!batch) {
        setState({
          status: 'error',
          message: 'Tidak ada instruksi yang dipilih.',
        })
        return
      }

      const raw = sessionStorage.getItem(batch)
      if (!raw) {
        setState({
          status: 'error',
          message:
            'Sesi print sudah tidak berlaku (misalnya karena dibuka di tab baru). Silakan pilih ulang dari tabel.',
        })
        return
      }

      let ids: Array<string> = []
      try {
        const parsed = JSON.parse(raw)
        ids = Array.isArray(parsed) ? parsed : []
      } catch {
        ids = []
      }

      if (ids.length === 0) {
        setState({
          status: 'error',
          message: 'Data instruksi yang dipilih tidak valid.',
        })
        return
      }

      const instructionOrders = await Promise.all(
        ids.map(async (id) => {
          try {
            return await queryClient.fetchQuery(
              getInstructionOrderByIdQueryOptions(id),
            )
          } catch {
            return null
          }
        }),
      )

      if (cancelled) return

      const validOrders = (
        instructionOrders.filter(
          Boolean,
        ) as unknown as Array<InstructionOrderWithRelation>
      ).sort((a, b) =>
        a.wbNo.localeCompare(b.wbNo, undefined, {
          numeric: true,
          sensitivity: 'base',
        }),
      )

      if (validOrders.length === 0) {
        setState({
          status: 'error',
          message: 'Instruction order tidak ditemukan.',
        })
        return
      }

      setState({ status: 'ready', orders: validOrders })
    }

    resolveBatch()

    return () => {
      cancelled = true
    }
  }, [batch, queryClient])

  const handlePrint = () => {
    window.print()
  }

  if (state.status === 'loading') {
    return (
      <div className="flex flex-1 items-center justify-center py-20 text-sm text-muted-foreground">
        Menyiapkan dokumen...
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-20 text-center">
        <p className="text-sm text-muted-foreground">{state.message}</p>
        <Button
          variant="outline"
          onClick={() => navigate({ to: '/instructions-order' })}
        >
          <MoveLeft className="h-4 w-4" /> Kembali ke daftar
        </Button>
      </div>
    )
  }

  const instructionOrders = state.orders

  return (
    <div className="flex flex-1 flex-col gap-4 sm:gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <div className="space-y-1">
          <div className="flex items-center gap-5 mb-1">
            <div className="no-print">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => navigate({ to: '/instructions-order' })}
                    className="-ml-2"
                  >
                    <MoveLeft className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Kembali</TooltipContent>
              </Tooltip>
            </div>
            <h1 className="text-2xl font-bold tracking-tight no-print">
              Print Instruksi / Order ({instructionOrders.length} dokumen)
            </h1>
          </div>
        </div>

        <div className="flex gap-4">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </div>

      <div className="w-full pb-10 print:pb-0">
        {instructionOrders.map((order) => (
          <div
            key={order.id}
            className="[page-break-after:always] last:[page-break-after:avoid] print:pb-0 mb-10 print:mb-0"
          >
            <InstructionSheet data={order} />
          </div>
        ))}
      </div>
    </div>
  )
}
