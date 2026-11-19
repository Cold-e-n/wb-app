import { format } from 'date-fns'
import { InstructionsOrderTableRowActions } from './instructions-order-table-row-actions'
import type { ColumnDef } from '@tanstack/react-table'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import {
  formatFabricSpec,
  getWarpingMachineLabel,
  getWeavingMachineLabel,
  truncate,
} from '@/lib/utils'
import { totalSectionCount } from '@/calculations/InstructionOrder'

import { Checkbox } from '@/components/ui/checkbox'
import { DataTableColumnHeader } from '@/components/data-table/column-header'

export const columns: Array<ColumnDef<InstructionOrderWithRelation>> = [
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
    cell: ({ row }) => <InstructionsOrderTableRowActions row={row} />,
  },
  {
    id: 'instructionDate',
    accessorFn: (row) =>
      row.instructionDate
        ? format(new Date(row.instructionDate), 'dd-MMM-yy')
        : '-',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title={truncate('Tanggal Instruksi', 7)}
      />
    ),
    cell: ({ row }) => {
      return (
        <span className="font-medium text-muted-foreground whitespace-nowrap">
          {row.getValue('instructionDate')}
        </span>
      )
    },
    filterFn: (row, id, value) => {
      return value.includes(row.getValue(id))
    },
  },
  {
    accessorKey: 'wbNo',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="No WB" />
    ),
    cell: ({ row }) => {
      return (
        <span className="font-semibold font-jetbrains-mono text-primary">
          {row.original.wbNo}
        </span>
      )
    },
  },
  {
    accessorKey: 'weavingMachine.name',
    id: 'weavingMachineName',
    header: 'No MC',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          #{getWeavingMachineLabel(row.original.weavingMachine)}
        </span>
      )
    },
  },
  {
    accessorKey: 'fabricConstruction.fabricSpec.fabric.name',
    id: 'fabricName',
    header: 'Nama Kain',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(
            row.original.fabricConstruction?.fabricSpec?.fabric?.name.replace(
              '(PICANOL)',
              '',
            ),
            30,
          )}
        </span>
      )
    },
  },
  {
    id: 'fabricDimension',
    header: 'Spek',
    cell: ({ row }) => {
      const construction = row.original.fabricConstruction
      const rollCount =
        row.original.instructionContent?.rollCount ??
        construction?.rollCount ??
        1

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
        <span className="font-medium text-foreground">
          {getWarpingMachineLabel(
            row.original.fabricConstruction?.warpingMachine ?? '-',
          )}
        </span>
      )
    },
  },
  {
    id: 'warpYarn',
    header: 'Lusi',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(
            row.original.fabricConstruction?.fabricSpec?.warpYarn.name ?? '-',
            25,
          )}
        </span>
      )
    },
  },
  {
    id: 'weftYarn',
    header: 'Pakan',
    cell: ({ row }) => {
      return (
        <span className="font-medium text-foreground">
          {truncate(
            row.original.fabricConstruction?.fabricSpec?.weftYarn.name ?? '-',
            25,
          )}
        </span>
      )
    },
  },
  {
    id: 'conesCount',
    header: 'Jumlah Cones',
    cell: ({ row }) => {
      const cones = row.original.instructionContent?.cone
      return (
        <span className="font-medium text-foreground">
          {cones?.map((cone, index) => {
            return (
              <span
                key={index}
              >{`${cone}${index < cones.length - 1 ? ', ' : ''}`}</span>
            )
          })}
          {' cones'}
        </span>
      )
    },
  },
  {
    id: 'sectionCount',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title={truncate('Jumlah Beam/Seksi', 13)}
      />
    ),
    cell: ({ row }) => {
      const { warpingMachine } = row.original.fabricConstruction
      const isMoTs = warpingMachine === 'MO_TS'

      return `${totalSectionCount(row.original.fabricConstruction)}${isMoTs ? ' beam' : ' section'}`
    },
  },
  {
    id: 'sectionLength',
    header: 'Panjang Benang',
    cell: ({ row }) => {
      const { sectionLength } = row.original.fabricConstruction

      return `${sectionLength.toLocaleString('en-US')} m`
    },
  },
  {
    id: 'beamWidth',
    header: 'Lebar Beam',
    cell: ({ row }) => {
      const { beamWidth } = row.original.fabricConstruction

      return `${beamWidth.toLocaleString('en-US')} mm`
    },
  },
  {
    id: 'cutmark',
    header: 'Cutmark',
    cell: ({ row }) => {
      let instructionContent: Record<string, any> | null = null
      if (typeof row.original.instructionContent === 'string') {
        try {
          instructionContent = JSON.parse(row.original.instructionContent)
        } catch {
          instructionContent = null
        }
      } else {
        instructionContent = row.original.instructionContent as Record<
          string,
          any
        > | null
      }

      const cutmarkValue =
        instructionContent?.cutmarkValue ||
        row.original.fabricConstruction.cutmarkValue

      return cutmarkValue || '-'
    },
  },
  {
    id: 'totalEnds',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title={truncate('Jumlah Helai Lusi', 13)}
      />
    ),
    cell: ({ row }) => {
      const { instructionContent } = row.original
      const { sectionCount } = row.original.fabricConstruction
      const totalEnds =
        (instructionContent?.cone?.length ?? 1) > 1
          ? (instructionContent?.cone?.[0] ?? 1) * (sectionCount - 1) +
            (instructionContent?.cone?.[1] ?? 1)
          : (instructionContent?.cone?.[0] ?? 1) *
            totalSectionCount(row.original.fabricConstruction)

      return `${totalEnds.toLocaleString('en-US')} Helai`
    },
  },
  {
    id: 'reedNo',
    header: 'Nomor Sisir',
    cell: ({ row }) => {
      const { fabricSpec } = row.original.fabricConstruction

      return `#${fabricSpec.reedNo}`
    },
  },
  {
    id: 'pickPerInch',
    header: 'Jumlah Pick',
    cell: ({ row }) => {
      const { fabricSpec } = row.original.fabricConstruction

      return `${fabricSpec.pickPerInch}`
    },
  },
]
