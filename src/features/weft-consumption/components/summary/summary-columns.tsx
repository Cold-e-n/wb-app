import { SummaryTableRowActions } from './summary-table-row-actions'
import type { ColumnDef } from '@tanstack/react-table'
import type { Balance, QuantityUnit, SummaryRow } from '@/types/WeftConsumption'
import { formatKg, formatQuantity } from '@/calculations/WeftConsumption'

const right = { className: 'text-right', thClassName: 'text-right' }

const QuantityCell = ({
  balance,
  unit,
  conesPerBale,
}: {
  balance: Balance
  unit: QuantityUnit
  conesPerBale: number | null
}) => (
  <div className="tabular-nums space-y-1.5">
    <div className="font-medium text-primary">{formatKg(balance.kg)}</div>
    <div className="text-xs text-muted-foreground">
      {formatQuantity(balance.cones, unit, conesPerBale)}
    </div>
  </div>
)

export const getSummaryColumns = (
  unit: QuantityUnit,
): Array<ColumnDef<SummaryRow>> => [
  {
    accessorKey: 'yarnName',
    header: 'Nama Benang',
    cell: ({ row }) => (
      <span className="font-medium">{row.original.yarnName}</span>
    ),
  },
  {
    id: 'warehouse',
    header: 'Stok Gudang',
    meta: right,
    cell: ({ row }) => (
      <QuantityCell
        balance={row.original.warehouse}
        unit={unit}
        conesPerBale={row.original.conesPerBale}
      />
    ),
  },
  {
    id: 'weaving',
    header: 'Stok Weaving',
    meta: right,
    cell: ({ row }) => (
      <QuantityCell
        balance={row.original.weaving}
        unit={unit}
        conesPerBale={row.original.conesPerBale}
      />
    ),
  },
  {
    id: 'actions',
    cell: ({ row }) => <SummaryTableRowActions row={row} />,
  },
]
