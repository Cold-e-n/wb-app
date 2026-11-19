import { createFileRoute } from '@tanstack/react-router'
import { Link } from '@tanstack/react-router'
import { Suspense, lazy } from 'react'

import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { ErrorFallback } from '@/components/error-boundary'
import { MoveLeft } from 'lucide-react'

const WbProcessDataForm = lazy(() =>
  import('@/features/process-data/components/form/wb-process-data-form').then(
    (module) => ({
      default: module.WbProcessDataForm,
    }),
  ),
)

const RouteComponent = () => {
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
                    <Link to="/process-data">
                      <MoveLeft className="h-4 w-4" />
                    </Link>
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Kembali</TooltipContent>
              </Tooltip>
            </div>
            <h1 className="text-2xl font-bold tracking-tight">
              Tambah Data Proses
            </h1>
          </div>
        </div>
      </div>

      <Suspense
        fallback={
          <div className="flex items-center justify-center">
            <p className="text-sm text-muted-foreground">Loading form...</p>
          </div>
        }
      >
        <WbProcessDataForm mode="create" />
      </Suspense>
    </div>
  )
}

export const Route = createFileRoute('/_auth/process-data/add-new')({
  head: () => ({
    meta: [
      {
        title: `Tambah Data Proses - ${import.meta.env.VITE_APP_DEPARTMENT_NAME} App`,
      },
    ],
  }),
  component: RouteComponent,
  errorComponent: ({ error }) => <ErrorFallback error={error} />,
  pendingComponent: () => (
    <div className="flex flex-1 items-center justify-center">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Loading page...</p>
      </div>
    </div>
  ),
})
