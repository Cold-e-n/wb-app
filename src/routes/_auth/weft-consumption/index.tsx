import { createFileRoute } from '@tanstack/react-router'
import { weftSnapshotQueryOptions } from '@/features/weft-consumption/hooks/use-weft-consumption'
import { tableSearchSchema } from '@/features/weft-consumption/helpers/search'
import { Summary } from '@/features/weft-consumption'
import { ErrorFallback } from '@/components/error-boundary'

export const Route = createFileRoute('/_auth/weft-consumption/')({
  validateSearch: tableSearchSchema,
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(weftSnapshotQueryOptions),
  staleTime: Infinity,
  head: () => ({
    meta: [
      {
        title: `Pemakaian Pakan - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: Summary,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
