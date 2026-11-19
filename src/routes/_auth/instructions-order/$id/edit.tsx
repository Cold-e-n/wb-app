import { Suspense, lazy } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { MoveLeft } from 'lucide-react'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { getInstructionOrderByIdQueryOptions } from '@/features/instructions-order/hooks/use-instruction-orders'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ErrorFallback } from '@/components/error-boundary'

const InstructionsOrderForm = lazy(() =>
  import('@/features/instructions-order/components/form/instructions-order-form').then(
    (module) => ({
      default: module.InstructionsOrderForm,
    }),
  ),
)

const FormSkeleton = () => (
  <Card className="w-full">
    <CardContent>
      {/* Incoming message */}
      <div className="flex items-start gap-2.5">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-20 w-48 rounded-lg rounded-tl-none" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      </div>
      {/* Outgoing message */}
      <div className="flex items-start justify-end gap-2.5">
        <div className="flex flex-col items-end gap-1">
          <Skeleton className="h-10 w-40 rounded-lg rounded-tr-none" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      </div>
      {/* Incoming message */}
      <div className="flex items-start gap-2.5">
        <Skeleton className="size-8 shrink-0 rounded-full" />
        <div className="flex flex-col gap-1">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-16 w-48 rounded-lg rounded-tl-none" />
          <Skeleton className="h-2.5 w-12" />
        </div>
      </div>
      {/* Input area */}
      <div className="flex items-center gap-2 pt-3">
        <Skeleton className="h-8 flex-1 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
        <Skeleton className="size-8 rounded-md" />
      </div>
    </CardContent>
  </Card>
)

const RouteComponent = () => {
  const { instructionOrder } = Route.useLoaderData()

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
            <h1 className="text-2xl font-bold tracking-tight">
              Edit Instruksi / Order:{' '}
              {instructionOrder.fabricConstruction.fabricSpec.fabric.name}
            </h1>
          </div>
        </div>
      </div>

      <Suspense fallback={<FormSkeleton />}>
        <InstructionsOrderForm mode="edit" initialData={instructionOrder} />
      </Suspense>
    </div>
  )
}

export const Route = createFileRoute('/_auth/instructions-order/$id/edit')({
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
        title: `Edit Instruksi Order - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
