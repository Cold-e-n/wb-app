import * as React from 'react'
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { rankItem } from '@tanstack/match-sorter-utils'
import type {
  ColumnDef,
  FilterFn,
  RowSelectionState,
  Table as TanstackTable,
} from '@tanstack/react-table'
import type { NavigateFn } from '@/hooks/use-table-url-state'
import { cn } from '@/lib/utils'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { DataTablePagination } from '@/components/data-table/pagination'
import { DataTableToolbar } from '@/components/data-table/toolbar'

const fuzzyFilter: FilterFn<any> = (row, columnId, value, addMeta) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

type WeftConsumptionTableProps<TData> = {
  data: Array<TData>
  columns: Array<ColumnDef<TData>>
  search: Record<string, unknown>
  navigate: NavigateFn
  searchPlaceholder?: string
  showToolbar?: boolean
  pageSize?: number
  emptyMessage?: string
  getRowId?: (row: TData) => string
  bulkActions?: (table: TanstackTable<TData>) => React.ReactNode
}

/**
 * Tabel generik untuk fitur pemakaian pakan: pencarian global dan pagination
 * tersimpan di URL (search params) lewat `useTableUrlState`, seperti tabel lain.
 */
export const WeftConsumptionTable = <TData,>({
  data,
  columns,
  search,
  navigate,
  searchPlaceholder = 'Cari...',
  showToolbar = true,
  pageSize = 10,
  emptyMessage = 'Tidak ada data.',
  getRowId,
  bulkActions,
}: WeftConsumptionTableProps<TData>) => {
  const {
    globalFilter,
    onGlobalFilterChange,
    pagination,
    onPaginationChange,
    columnFilters,
    onColumnFiltersChange,
    ensurePageInRange,
  } = useTableUrlState({
    search,
    navigate,
    pagination: { defaultPage: 1, defaultPageSize: pageSize },
    globalFilter: { enabled: showToolbar, key: 'filter' },
  })

  const [rowSelection, setRowSelection] = React.useState<RowSelectionState>({})

  const table = useReactTable({
    data,
    columns,
    getRowId,
    state: { columnFilters, globalFilter, pagination, rowSelection },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    filterFns: { fuzzy: fuzzyFilter },
    globalFilterFn: 'fuzzy',
    onColumnFiltersChange,
    onGlobalFilterChange,
    onPaginationChange,
    enableRowSelection: !!bulkActions,
    onRowSelectionChange: setRowSelection,
  })

  const pageCount = table.getPageCount()
  React.useEffect(() => {
    ensurePageInRange(pageCount)
  }, [pageCount, ensurePageInRange])

  return (
    <div className="flex flex-col gap-4">
      {showToolbar && (
        <DataTableToolbar
          table={table}
          searchPlaceholder={searchPlaceholder}
          viewOptions={false}
        />
      )}

      <div className="border rounded-md overflow-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead
                    key={header.id}
                    colSpan={header.colSpan}
                    className={cn(
                      header.column.columnDef.meta?.className,
                      header.column.columnDef.meta?.thClassName,
                    )}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext(),
                        )}
                  </TableHead>
                ))}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cn(
                        cell.column.columnDef.meta?.className,
                        cell.column.columnDef.meta?.tdClassName,
                      )}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-24 text-center text-muted-foreground"
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination table={table} />
      {bulkActions?.(table)}
    </div>
  )
}
