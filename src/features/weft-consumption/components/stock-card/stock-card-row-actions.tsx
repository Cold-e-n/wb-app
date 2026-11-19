import { Pencil, Trash2 } from 'lucide-react'
import { useWeftConsumptionContext } from '../weft-consumption-provider'
import type { Row } from '@tanstack/react-table'
import type { LedgerRow } from '@/types/WeftConsumption'

import { DataTableRowActions } from '@/components/data-table/row-actions'

export const StockCardRowActions = ({ row }: { row: Row<LedgerRow> }) => {
  const { setOpen, setCurrentMovement } = useWeftConsumptionContext()

  return (
    <DataTableRowActions
      items={[
        {
          type: 'item',
          label: 'Edit',
          icon: Pencil,
          onClick: () => {
            setCurrentMovement(row.original)
            setOpen('movement-edit')
          },
        },
        { type: 'separator' },
        {
          type: 'item',
          label: 'Hapus',
          icon: Trash2,
          onClick: () => {
            setCurrentMovement(row.original)
            setOpen('movement-delete')
          },
        },
      ]}
    />
  )
}
