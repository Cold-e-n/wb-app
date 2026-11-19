import { BookSearch, Pencil, Trash2 } from 'lucide-react'
import { useInstructionsOrderContext } from '../instructions-order-provider'
import type { Row } from '@tanstack/react-table'
import { instructionOrderWithRelationSchema } from '@/types/InstructionOrder'
import { DataTableRowActions } from '@/components/data-table/row-actions'

type InstructionsOrderTableRowActionsProps<TData> = {
  row: Row<TData>
}

export const InstructionsOrderTableRowActions = <TData,>({
  row,
}: InstructionsOrderTableRowActionsProps<TData>) => {
  const instructionOrder = instructionOrderWithRelationSchema.parse(
    row.original,
  )
  const { setOpen, setCurrentRow } = useInstructionsOrderContext()

  return (
    <DataTableRowActions
      items={[
        {
          type: 'item',
          label: 'Detail',
          icon: BookSearch,
          href: `/instructions-order/${instructionOrder.id}`,
        },
        {
          type: 'item',
          label: 'Edit',
          icon: Pencil,
          href: `/instructions-order/${instructionOrder.id}/edit`,
        },
        {
          type: 'separator',
        },
        {
          type: 'item',
          label: 'Hapus',
          icon: Trash2,
          onClick: () => {
            setCurrentRow(instructionOrder)
            setOpen('delete')
          },
        },
      ]}
    />
  )
}
