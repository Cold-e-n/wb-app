import { useFabricConstructionsContext } from './fabric-constructions-provider'
import { FabricConstructionDetail } from './fabric-constructions-detail'
import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export const FabricConstructionsDetailDialog = () => {
  const { open, setOpen, currentRow, setCurrentRow } =
    useFabricConstructionsContext()

  const isOpen = open === 'detail'
  const currentFabricConstruction =
    currentRow && isOpen
      ? ({
          ...currentRow,
          fabricSpec: {
            ...(currentRow.fabricSpec ?? {}),
            warpYarn: currentRow.fabricSpec?.warpYarn ?? { id: '', name: '-' },
            weftYarn: currentRow.fabricSpec?.weftYarn ?? { id: '', name: '-' },
          },
        } as FabricConstructionWithRelation)
      : null

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setOpen(null)
      setCurrentRow(null)
    }
  }

  if (!isOpen || !currentFabricConstruction) return null

  return (
    <Dialog open={isOpen} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col gap-0 overflow-hidden p-0 max-w-3xl sm:max-w-3xl">
        <DialogHeader className="border-b px-6 py-4">
          <DialogTitle>Detail Konstruksi Kain</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          <FabricConstructionDetail
            fabricConstruction={currentFabricConstruction}
            hideHeaderActions
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
