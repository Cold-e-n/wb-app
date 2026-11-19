import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { ConsumptionOrderForm } from '../forms/consumption-order-form'
import { RequirementManualForm } from './requirement-manual-form'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const RequirementDialog = () => {
  const { open, setOpen } = useWeftConsumptionContext()
  const close = () => setOpen(null)

  return (
    <Dialog
      open={open === 'requirement'}
      onOpenChange={(isOpen) => {
        if (!isOpen) close()
      }}
    >
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Tambah kebutuhan</DialogTitle>
          <DialogDescription>
            Buat kebutuhan benang pakan dari instruksi order, atau isi manual.
          </DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="order">
          <TabsList variant="line" className="grid w-full grid-cols-2">
            <TabsTrigger value="order">Dari instruksi order</TabsTrigger>
            <TabsTrigger value="manual">Manual</TabsTrigger>
          </TabsList>
          <TabsContent value="order">
            <ConsumptionOrderForm onDone={close} />
          </TabsContent>
          <TabsContent value="manual">
            <RequirementManualForm onDone={close} />
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
