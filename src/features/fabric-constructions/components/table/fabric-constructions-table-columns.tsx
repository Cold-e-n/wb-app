import { FabricConstructionsTableRowActions } from './fabric-constructions-table-row-actions'
import type { ColumnDef } from '@tanstack/react-table'
import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import { formatFabricSpec, getWarpingMachineLabel, truncate } from '@/lib/utils'

import { Checkbox } from '@/components/ui/checkbox'

export const columns: Array<ColumnDef<FabricConstructionWithRelation>> = [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: 'actions',
    cell: ({ row }) => <FabricConstructionsTableRowActions row={row} />,
  },
  {
    accessorKey: 'constructionId',
    header: 'ID',
    cell: ({ row }) => {
      return (
        <span className="font-semibold font-jetbrains-mono text-primary">
          {row.original.constructionId}
        </span>
      )
    },
  },
  {
    accessorKey: 'fabricSpec.fabric.name',
    id: 'fabricName',
    header: 'Kain',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(row.original.fabricSpec?.fabric?.name ?? '-', 45)}
        </span>
      )
    },
  },
  {
    id: 'fabricSpec',
    header: 'Spek',
    cell: ({ row }) => {
      const construction = row.original
      const rollCount = construction?.rollCount ?? 1

      return (
        <span className="font-medium font-jetbrains-mono text-[#1c9cf0] dark:text-[#89dceb]">
          {construction.fabricSpec.fabric.name === 'GUIDE FABRIC 3800'
            ? `${rollCount}R`
            : formatFabricSpec(construction, rollCount)}
        </span>
      )
    },
  },
  {
    id: 'warpingMachine',
    header: 'Mesin Warping',
    cell: ({ row }) => {
      return (
        <span className="font-medium font-jetbrains-mono text-foreground">
          {getWarpingMachineLabel(row.original.warpingMachine)}
        </span>
      )
    },
  },
  {
    accessorKey: 'fabricSpec.warpYarn.name',
    id: 'warpYarn',
    header: 'Lusi',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(row.original.fabricSpec?.warpYarn.name ?? '-', 25)}
        </span>
      )
    },
  },
  {
    accessorKey: 'fabricSpec.weftYarn.name',
    id: 'weftYarn',
    header: 'Pakan',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(row.original.fabricSpec?.weftYarn.name ?? '-', 25)}
        </span>
      )
    },
  },
]
