import { useFabricSpecsContext } from './fabric-specs-provider'
import { FabricSpecDetail } from './fabric-spec-detail'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export const FabricSpecsDetailDialog = () => {
  const { open, setOpen, currentRow, setCurrentRow } = useFabricSpecsContext()

  const isOpen = open === 'detail'
  const currentFabricSpec = currentRow as FabricSpecWithRelation | null

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setOpen(null)
      setCurrentRow(null)
    }
  }

  if (!isOpen || !currentFabricSpec) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 max-w-3xl sm:max-w-5xl">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle>Detail Spek Kain</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <FabricSpecDetail fabricSpec={currentFabricSpec} />
        </div>
      </DialogContent>
    </Dialog>
  )
}
