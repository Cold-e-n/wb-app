import { BookSearch, Pencil, Trash2 } from 'lucide-react'
import { useFabricSpecsContext } from '../fabric-specs-provider'
import type { Row } from '@tanstack/react-table'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'
import { DataTableRowActions } from '@/components/data-table/row-actions'

type FabricSpecsTableRowActionsProps<TData> = {
  row: Row<TData>
}

export const FabricSpecsTableRowActions = <TData,>({
  row,
}: FabricSpecsTableRowActionsProps<TData>) => {
  const fabricSpec = row.original as FabricSpecWithRelation
  const { setOpen, setCurrentRow } = useFabricSpecsContext()

  return (
    <DataTableRowActions
      items={[
        {
          type: 'item',
          label: 'Detail',
          icon: BookSearch,
          onClick: () => {
            setCurrentRow(fabricSpec)
            setOpen('detail')
          },
        },
        {
          type: 'item',
          label: 'Edit',
          icon: Pencil,
          href: `/fabric-specs/${fabricSpec.id}/edit`,
        },
        {
          type: 'separator',
        },
        {
          type: 'item',
          label: 'Hapus',
          icon: Trash2,
          onClick: () => {
            setCurrentRow(fabricSpec)
            setOpen('delete')
          },
        },
      ]}
    />
  )
}
