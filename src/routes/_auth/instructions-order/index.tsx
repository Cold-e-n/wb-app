import { createFileRoute } from '@tanstack/react-router'
import { InstructionsOrder } from '@/features/instructions-order'
import { getInstructionOrdersQueryOptions } from '@/features/instructions-order/hooks/use-instruction-orders'
import { ErrorFallback } from '@/components/error-boundary'

const RouteComponent = () => {
  const { instructionOrders } = Route.useLoaderData()

  return <InstructionsOrder data={instructionOrders} />
}

export const Route = createFileRoute('/_auth/instructions-order/')({
  loader: async ({ context }) => {
    const instructionOrders = await context.queryClient.fetchQuery(
      getInstructionOrdersQueryOptions,
    )

    if (!instructionOrders) {
      throw new Error('No instruction orders found')
    }

    return { instructionOrders }
  },
  staleTime: Infinity,
  head: () => ({
    meta: [
      {
        title: `Instruksi / Order - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
