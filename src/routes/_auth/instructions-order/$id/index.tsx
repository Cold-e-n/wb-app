import { Link, createFileRoute } from '@tanstack/react-router'
import { MoveLeft, Pencil, Printer } from 'lucide-react'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { getInstructionOrderByIdQueryOptions } from '@/features/instructions-order/hooks/use-instruction-orders'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { InstructionSheet } from '@/components/instruction-sheet'
import { ErrorFallback } from '@/components/error-boundary'

const RouteComponent = () => {
  const { instructionOrder } = Route.useLoaderData()

  const handlePrint = () => {
    window.print()
  }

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
                    asChild
                    className="-ml-2"
                  >
                    <Link to="/instructions-order">
                      <MoveLeft className="h-4 w-4" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Kembali</TooltipContent>
              </Tooltip>
            </div>
            <h1 className="text-2xl font-bold tracking-tight no-print">
              Detail Instruksi / Order
            </h1>
          </div>
        </div>

        <div className="flex gap-4">
          <Button variant="outline" asChild>
            <Link
              to="/instructions-order/$id/edit"
              params={{
                id: instructionOrder.id,
              }}
            >
              <Pencil className="h-4 w-4" /> Edit
            </Link>
          </Button>

          <Button variant="outline" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Print
          </Button>
        </div>
      </div>

      <div className="w-full pb-10 print:pb-0">
        <InstructionSheet data={instructionOrder} />
      </div>
    </div>
  )
}

export const Route = createFileRoute('/_auth/instructions-order/$id/')({
  loader: async ({ context, params }) => {
    const instructionOrder = await context.queryClient.fetchQuery(
      getInstructionOrderByIdQueryOptions(params.id),
    )

    if (!instructionOrder) {
      throw new Error('Instruction order tidak ditemukan')
    }

    return { instructionOrder }
  },
  head: () => ({
    meta: [
      {
        title: `Detail Instruksi / Order - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
