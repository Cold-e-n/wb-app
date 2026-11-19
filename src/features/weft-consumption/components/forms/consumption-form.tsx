import { ConsumptionOrderForm } from './consumption-order-form'
import { ConsumptionManualForm } from './consumption-manual-form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

export const ConsumptionForm = ({ onDone }: { onDone: () => void }) => {
  return (
    <Tabs defaultValue="order" className="mt-5">
      <TabsList variant="line" className="grid w-full grid-cols-2">
        <TabsTrigger value="order">Dari instruksi order</TabsTrigger>
        <TabsTrigger value="manual">Manual</TabsTrigger>
      </TabsList>
      <TabsContent value="order">
        <ConsumptionOrderForm onDone={onDone} />
      </TabsContent>
      <TabsContent value="manual">
        <ConsumptionManualForm onDone={onDone} />
      </TabsContent>
    </Tabs>
  )
}
