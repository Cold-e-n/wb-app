import { createFileRoute } from '@tanstack/react-router'
import { weftSnapshotQueryOptions } from '@/features/weft-consumption/hooks/use-weft-consumption'
import { stockCardSearchSchema } from '@/features/weft-consumption/helpers/search'
import { StockCard } from '@/features/weft-consumption'
import { ErrorFallback } from '@/components/error-boundary'

const RouteComponent = () => {
  const { slug } = Route.useParams()
  return <StockCard slug={slug} />
}

export const Route = createFileRoute(
  '/_auth/weft-consumption/stock-card/$slug',
)({
  validateSearch: stockCardSearchSchema,
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(weftSnapshotQueryOptions),
  staleTime: Infinity,
  head: () => ({
    meta: [
      {
        title: `Kartu Stok Pakan - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
