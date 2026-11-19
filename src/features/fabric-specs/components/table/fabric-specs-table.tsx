import * as React from 'react'
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { rankItem } from '@tanstack/match-sorter-utils'
import { getRouteApi } from '@tanstack/react-router'
import { useFabricSpecMutation } from '../../hooks/use-fabric-specs'
import { columns } from './fabric-specs-table-columns'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'
import type {
  FilterFn,
  SortingState,
  VisibilityState,
} from '@tanstack/react-table'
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
import { DataTableBulkActions } from '@/components/data-table/bulk-actions'

type FabricSpecsTableProps = {
  data: Array<FabricSpecWithRelation>
}

const fuzzyFilter: FilterFn<FabricSpecWithRelation> = (
  row,
  columnId,
  value,
  addMeta,
) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

const route = getRouteApi('/_auth/fabric-specs/')

export const FabricSpecsTable = ({ data }: FabricSpecsTableProps) => {
  const [rowSelection, setRowSelection] = React.useState({})
  const { deleteManyMutation } = useFabricSpecMutation()
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})

  const {
    globalFilter,
    onGlobalFilterChange,
    pagination,
    onPaginationChange,
    columnFilters,
    onColumnFiltersChange,
    ensurePageInRange,
  } = useTableUrlState({
    search: route.useSearch(),
    navigate: route.useNavigate(),
    pagination: {
      defaultPage: 1,
      defaultPageSize: 50,
    },
    globalFilter: {
      enabled: true,
      key: 'filter',
    },
    columnFilters: [
      { columnId: 'warpYarn', searchKey: 'warpYarn', type: 'array' },
      { columnId: 'weftYarn', searchKey: 'weftYarn', type: 'array' },
    ],
  })

  const warpYarnOptions = React.useMemo(() => {
    const uniqueWarpYarns = Array.from(
      new Set(
        data
          .map((item) => item.warpYarn?.name)
          .filter((name): name is string => !!name),
      ),
    ).sort()
    return uniqueWarpYarns.map((name) => ({
      label: name,
      value: name,
    }))
  }, [data])

  const weftYarnOptions = React.useMemo(() => {
    const uniqueWeftYarns = Array.from(
      new Set(
        data
          .map((item) => item.weftYarn?.name)
          .filter((name): name is string => !!name),
      ),
    ).sort()
    return uniqueWeftYarns.map((name) => ({
      label: name,
      value: name,
    }))
  }, [data])

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      globalFilter,
      pagination,
    },
    enableRowSelection: true,
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    filterFns: {
      fuzzy: fuzzyFilter,
    },
    globalFilterFn: 'fuzzy',
    onColumnFiltersChange,
    onGlobalFilterChange,
    onPaginationChange,
  })

  const pageCount = table.getPageCount()
  React.useEffect(() => {
    ensurePageInRange(pageCount)
  }, [pageCount, ensurePageInRange])

  return (
    <div className="flex flex-col gap-4">
      <DataTableToolbar
        table={table}
        searchPlaceholder="Cari spesifikasi kain..."
        viewOptions={false}
        filters={[
          {
            columnId: 'warpYarn',
            title: 'Lusi',
            options: warpYarnOptions,
          },
          {
            columnId: 'weftYarn',
            title: 'Pakan',
            options: weftYarnOptions,
          },
        ]}
      />

      <div className="border rounded-md max-h-[70vh] overflow-auto [&>div]:overflow-visible">
        <Table>
          <TableHeader className="bg-background sticky top-0 z-10">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => (
                  <TableHead key={header.id} colSpan={header.colSpan}>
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
                    <TableCell key={cell.id}>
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
                  className="h-24 text-center"
                >
                  Tidak ada data
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <DataTablePagination table={table} />
      <DataTableBulkActions
        table={table}
        onDelete={(rows) => {
          deleteManyMutation.mutate({ ids: rows.map((r) => r.id) })
        }}
      />
    </div>
  )
}
