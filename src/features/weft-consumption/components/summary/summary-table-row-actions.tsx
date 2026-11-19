import { BookSearch } from 'lucide-react'
import type { Row } from '@tanstack/react-table'
import type { SummaryRow } from '@/types/WeftConsumption'
import { DataTableRowActions } from '@/components/data-table/row-actions'

type SummaryTableRowActionsProps<TData> = {
  row: Row<TData>
}

export const SummaryTableRowActions = <TData,>({
  row,
}: SummaryTableRowActionsProps<TData>) => {
  const summary = row.original as SummaryRow

  return (
    <DataTableRowActions
      items={[
        {
          type: 'item',
          label: 'Lihat Detail',
          icon: BookSearch,
          href: `/weft-consumption/stock-card/${summary.yarnSlug}`,
        },
      ]}
    />
  )
}
