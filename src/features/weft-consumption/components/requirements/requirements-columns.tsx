import { OverriddenBadge, RequirementStatusBadge } from '../status-badges'
import { useWeftConsumptionMutation } from '../../hooks/use-weft-consumption'
import type { ColumnDef } from '@tanstack/react-table'
import type { QuantityUnit, RequirementRow } from '@/types/WeftConsumption'
import { formatKg, formatQuantity } from '@/calculations/WeftConsumption'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

const right = { className: 'text-right', thClassName: 'text-right' }

const CloseButton = ({ id }: { id: string }) => {
  const { closeRequirementMutation } = useWeftConsumptionMutation()
  return (
    <Button
      variant="link"
      size="sm"
      className="cursor-pointer"
      disabled={closeRequirementMutation.isPending}
      onClick={() => closeRequirementMutation.mutate(id)}
    >
      Tutup
    </Button>
  )
}

export const getRequirementsColumns = (
  unit: QuantityUnit,
): Array<ColumnDef<RequirementRow>> => [
  {
    id: 'source',
    header: 'Sumber',
    cell: ({ row }) => (
      <div className="flex flex-wrap items-center gap-1">
        {row.original.source === 'INSTRUCTION_ORDER' ? (
          <Badge variant="secondary">Order</Badge>
        ) : (
          <Badge variant="outline">Manual</Badge>
        )}
        {row.original.isOverridden && <OverriddenBadge />}
      </div>
    ),
  },
  {
    accessorKey: 'label',
    header: 'WB',
    cell: ({ row }) => (
      <span className="font-medium">{row.original.label}</span>
    ),
  },
  { accessorKey: 'yarnName', header: 'Benang' },
  {
    id: 'length',
    header: 'Tarikan (m)',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(
          row.original.length,
        )}
      </span>
    ),
  },
  {
    id: 'required',
    header: 'Kebutuhan',
    meta: right,
    cell: ({ row }) => (
      <div className="tabular-nums">
        <div>
          {formatQuantity(
            row.original.conesRequired,
            unit,
            row.original.conesPerBale,
          )}
        </div>
        <div className="text-xs text-muted-foreground">
          {formatKg(row.original.kgRequired)}
        </div>
      </div>
    ),
  },
  {
    id: 'consumed',
    header: 'Terpakai',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatQuantity(
          row.original.consumedCones,
          unit,
          row.original.conesPerBale,
        )}
      </span>
    ),
  },
  {
    id: 'remaining',
    header: 'Sisa',
    meta: right,
    cell: ({ row }) => (
      <span className="tabular-nums">
        {formatQuantity(
          row.original.remainingCones,
          unit,
          row.original.conesPerBale,
        )}
      </span>
    ),
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => <RequirementStatusBadge status={row.original.status} />,
  },
  {
    id: 'actions',
    cell: ({ row }) =>
      row.original.status === 'CLOSED' ? null : (
        <CloseButton id={row.original.id} />
      ),
  },
]
