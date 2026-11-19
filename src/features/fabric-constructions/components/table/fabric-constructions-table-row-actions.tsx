import { BookSearch, Pencil, Trash2 } from 'lucide-react'
import { useFabricConstructionsContext } from '../fabric-constructions-provider'
import type { Row } from '@tanstack/react-table'
import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import { DataTableRowActions } from '@/components/data-table/row-actions'

type FabricConstructionsTableRowActionsProps<TData> = {
  row: Row<TData>
}

export const FabricConstructionsTableRowActions = <TData,>({
  row,
}: FabricConstructionsTableRowActionsProps<TData>) => {
  const fabricConstruction =
    row.original as Partial<FabricConstructionWithRelation> & {
      constructionId: string
      parentConstructionId?: string | null
      id: string
    }
  const { setOpen, setCurrentRow } = useFabricConstructionsContext()

  const hasRelation =
    Boolean(fabricConstruction.parentConstructionId) ||
    Boolean(fabricConstruction.hasChildren)

  return (
    <DataTableRowActions
      items={[
        {
          type: 'item',
          label: 'Detail',
          icon: BookSearch,
          ...(hasRelation
            ? {
                href: `/fabric-constructions/${fabricConstruction.constructionId}`,
              }
            : {
                onClick: () => {
                  setCurrentRow(
                    fabricConstruction as FabricConstructionWithRelation,
                  )
                  setOpen('detail')
                },
              }),
        },
        {
          type: 'item',
          label: 'Edit',
          icon: Pencil,
          href: `/fabric-constructions/${fabricConstruction.constructionId}/edit`,
        },
        {
          type: 'separator',
        },
        {
          type: 'item',
          label: 'Hapus',
          icon: Trash2,
          onClick: () => {
            setCurrentRow(fabricConstruction as FabricConstructionWithRelation)
            setOpen('delete')
          },
        },
      ]}
    />
  )
}
