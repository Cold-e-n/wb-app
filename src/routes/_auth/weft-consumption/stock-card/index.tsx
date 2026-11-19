import { createFileRoute } from '@tanstack/react-router'
import { weftSnapshotQueryOptions } from '@/features/weft-consumption/hooks/use-weft-consumption'
import { StockCardPicker } from '@/features/weft-consumption'
import { ErrorFallback } from '@/components/error-boundary'

export const Route = createFileRoute('/_auth/weft-consumption/stock-card/')({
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
  component: StockCardPicker,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
