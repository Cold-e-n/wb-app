import { format, parseISO } from 'date-fns'
import { id as idLocale } from 'date-fns/locale'
import { DepartmentBadge, MovementTypeBadge } from '../status-badges'
import { StockCardRowActions } from './stock-card-row-actions'
import type { ColumnDef } from '@tanstack/react-table'
import type { LedgerRow, QuantityUnit } from '@/types/WeftConsumption'
import { cn } from '@/lib/utils'

import {
  formatBale,
  formatKg,
  formatQuantity,
  formatSignedBale,
  formatSignedCones,
  formatSignedKg,
} from '@/calculations/WeftConsumption'

import { Checkbox } from '@/components/ui/checkbox'

const right = { className: 'text-right', thClassName: 'text-right' }

const deltaClass = (value: number) =>
  cn(
    'tabular-nums font-mono',
    value > 0 && 'text-emerald-700 dark:text-emerald-400',
    value < 0 && 'text-destructive',
  )

export const getStockCardColumns = (
  unit: QuantityUnit,
  conesPerBale: number | null,
): Array<ColumnDef<LedgerRow>> => [
  {
    id: 'select',
    header: ({ table }) => (
      <Checkbox
        checked={
          table.getIsAllPageRowsSelected() ||
          (table.getIsSomePageRowsSelected() && 'indeterminate')
        }
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Pilih semua"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Pilih baris"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    id: 'actions',
    cell: ({ row }) => <StockCardRowActions row={row} />,
  },
  {
    id: 'date',
    header: 'Tanggal',
    cell: ({ row }) =>
      format(parseISO(row.original.date), 'dd-MMM-yyyy', { locale: idLocale }),
  },
  {
    id: 'type',
    header: 'Tipe',
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-1">
        <MovementTypeBadge type={row.original.type} />
        <DepartmentBadge
          department={
            row.original.type === 'CONSUMPTION'
              ? row.original.fromLocation
              : row.original.toLocation
          }
        />
      </div>
    ),
  },
  { accessorKey: 'lotNo', header: 'Lot' },
  {
    id: 'cones',
    header: 'Cone',
    meta: right,
    cell: ({ row }) => (
      <span className={deltaClass(row.original.deltaCones)}>
        {formatSignedCones(row.original.deltaCones)}
      </span>
    ),
  },
  {
    id: 'kg',
    header: 'Kg',
    meta: right,
    cell: ({ row }) => (
      <span className={deltaClass(row.original.deltaKg)}>
        {formatSignedKg(row.original.deltaKg)}
      </span>
    ),
  },
  {
    id: 'bale',
    header: 'Bale',
    meta: right,
    cell: ({ row }) => (
      <span className={deltaClass(row.original.deltaKg)}>
        {formatSignedBale(row.original.deltaKg)}
      </span>
    ),
  },
  {
    accessorKey: 'description',
    header: 'WB / mesin / catatan',
  },
  {
    id: 'balanceCones',
    header: 'Sisa cone',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums text-blue-800 dark:text-blue-500 font-mono">
        {formatQuantity(row.original.balanceCones, unit, conesPerBale).replace(
          ' cones',
          '',
        )}
      </span>
    ),
  },
  {
    id: 'balanceKg',
    header: 'Sisa kg',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums text-blue-800 dark:text-blue-500 font-mono">
        {formatKg(row.original.balanceKg).replace(' kg', '')}
      </span>
    ),
  },
  {
    id: 'balanceBale',
    header: 'Sisa Bale',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums text-blue-800 dark:text-blue-500 font-mono">
        {formatBale(row.original.balanceKg).replace(' Bale', '')}
      </span>
    ),
  },
]
