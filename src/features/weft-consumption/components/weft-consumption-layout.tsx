import { Link, Outlet, useLocation } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import {
  WeftConsumptionProvider,
  useWeftConsumptionContext,
} from './weft-consumption-provider'
import { MutationDialog } from './dialogs/mutation-dialog'
import { MovementDeleteDialog } from './dialogs/movement-delete-dialog'
import { CurrentMovementEditDialog } from './dialogs/movement-edit-dialog'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'

const getActiveTab = (pathname: string) => {
  if (pathname.startsWith('/weft-consumption/requirements')) {
    return 'requirements'
  }
  if (pathname.startsWith('/weft-consumption/stock-card')) return 'stock-card'
  return 'summary'
}

const WeftConsumptionContent = () => {
  const { openMutation } = useWeftConsumptionContext()
  const { pathname } = useLocation()

  return (
    <>
      <div className="flex flex-1 flex-col gap-4 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold tracking-tight">
              Pemakaian Pakan
            </h1>
            <p className="text-muted-foreground">
              Data stok dan pemakaian benang pakan.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Button className="cursor-pointer" onClick={() => openMutation()}>
              Tambah mutasi <PlusIcon className="ml-2" />
            </Button>
          </div>
        </div>

        <Tabs value={getActiveTab(pathname)}>
          <TabsList variant="line">
            <TabsTrigger value="summary" asChild>
              <Link to="/weft-consumption">Ringkasan</Link>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <Outlet />
      </div>

      <MutationDialog />
      <MovementDeleteDialog />
      <CurrentMovementEditDialog />
    </>
  )
}

export const WeftConsumptionLayout = () => (
  <WeftConsumptionProvider>
    <WeftConsumptionContent />
  </WeftConsumptionProvider>
)
