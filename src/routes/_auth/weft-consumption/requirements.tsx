import { createFileRoute } from '@tanstack/react-router'
import { weftSnapshotQueryOptions } from '@/features/weft-consumption/hooks/use-weft-consumption'
import { requirementsSearchSchema } from '@/features/weft-consumption/helpers/search'
import { Requirements } from '@/features/weft-consumption'
import { ErrorFallback } from '@/components/error-boundary'

export const Route = createFileRoute('/_auth/weft-consumption/requirements')({
  validateSearch: requirementsSearchSchema,
  loader: ({ context }) =>
    context.queryClient.ensureQueryData(weftSnapshotQueryOptions),
  staleTime: Infinity,
  head: () => ({
    meta: [
      {
        title: `Kebutuhan Pakan - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: Requirements,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
