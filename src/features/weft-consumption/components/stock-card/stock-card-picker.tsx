import { YarnPicker } from './yarn-picker'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'

export const StockCardPicker = () => (
  <Empty className="border border-dashed">
    <EmptyHeader>
      <EmptyTitle>Pilih benang</EmptyTitle>
      <EmptyDescription>
        Kartu stok menampilkan mutasi dan saldo berjalan per benang. Pilih
        benang, atau klik Kartu stok dari tab Ringkasan.
      </EmptyDescription>
    </EmptyHeader>
    <EmptyContent>
      <YarnPicker />
    </EmptyContent>
  </Empty>
)
