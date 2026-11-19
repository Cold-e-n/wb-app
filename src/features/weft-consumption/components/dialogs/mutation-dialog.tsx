import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { StockForm } from '../forms/stock-form'
import { TransferForm } from '../forms/transfer-form'
import { ConsumptionForm } from '../forms/consumption-form'
import type { YarnMovementType } from '@/types/WeftConsumption'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const MutationDialog = () => {
  const { open, setOpen, mutationType, setMutationType } =
    useWeftConsumptionContext()
  const close = () => setOpen(null)

  return (
    <Dialog
      open={open === 'mutation'}
      onOpenChange={(isOpen) => {
        if (!isOpen) close()
      }}
    >
      <DialogContent className="flex max-h-[90vh] max-w-[95vw] flex-col overflow-hidden sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Tambah Mutasi</DialogTitle>
          <DialogDescription>
            Catat stok dan pemakaian untuk benang pakan.
          </DialogDescription>
        </DialogHeader>

        <Tabs
          value={mutationType}
          onValueChange={(value) => setMutationType(value as YarnMovementType)}
        >
          <TabsList className="grid w-full grid-cols-4" variant="line">
            <TabsTrigger value="STOCK">Stok</TabsTrigger>
            <TabsTrigger value="CONSUMPTION">Pemakaian</TabsTrigger>
            <TabsTrigger value="ITEM_RETURN">Retur</TabsTrigger>
          </TabsList>
          <TabsContent value="STOCK">
            <StockForm onDone={close} />
          </TabsContent>
          <TabsContent value="CONSUMPTION">
            <ConsumptionForm onDone={close} />
          </TabsContent>
          <TabsContent value="ITEM_RETURN">
            <TransferForm onDone={close} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
