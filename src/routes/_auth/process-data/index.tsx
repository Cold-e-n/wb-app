import { createFileRoute } from '@tanstack/react-router'

import { ProcessData } from '@/features/process-data'
import { ErrorFallback } from '@/components/error-boundary'

const RouteComponent = () => {
  return <ProcessData />
}

export const Route = createFileRoute('/_auth/process-data/')({
  head: () => ({
    meta: [
      {
        title: `Data Proses - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
})
