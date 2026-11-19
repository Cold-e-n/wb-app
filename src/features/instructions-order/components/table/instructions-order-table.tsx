import * as React from 'react'
import { createId } from '@paralleldrive/cuid2'
import { endOfDay, startOfDay } from 'date-fns'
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
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Copy, FileSpreadsheet, Pencil, Printer } from 'lucide-react'
import { useInstructionOrderMutation } from '../../hooks/use-instruction-orders'
import { InstructionsOrderBulkEditDialog } from '../instructions-order-bulk-edit-dialog'
import { columns } from './instructions-order-table-columns'
import type { DateRange } from 'react-day-picker'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import type {
  FilterFn,
  SortingState,
  VisibilityState,
} from '@tanstack/react-table'
import { encodeWbNo } from '@/lib/utils'
import { useTableUrlState } from '@/hooks/use-table-url-state'
import { useExportInstructionOrders } from '@/hooks/use-export-instruction-orders'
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
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

type InstructionsOrderTableProps = {
  data: Array<InstructionOrderWithRelation>
}

const fuzzyFilter: FilterFn<InstructionOrderWithRelation> = (
  row,
  columnId,
  value,
  addMeta,
) => {
  const itemRank = rankItem(row.getValue(columnId), value)
  addMeta({ itemRank })
  return itemRank.passed
}

const route = getRouteApi('/_auth/instructions-order/')

export const InstructionsOrderTable = ({
  data,
}: InstructionsOrderTableProps) => {
  const [rowSelection, setRowSelection] = React.useState({})
  const navigate = useNavigate()
  const [rowsToDelete, setRowsToDelete] =
    React.useState<Array<InstructionOrderWithRelation> | null>(null)
  const [rowsToEdit, setRowsToEdit] = React.useState<
    Array<InstructionOrderWithRelation>
  >([])
  const { deleteManyMutation, duplicateManyMutation } =
    useInstructionOrderMutation()
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({})
  const [dateRange, setDateRange] = React.useState<DateRange | undefined>(
    undefined,
  )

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
  })

  const filteredData = React.useMemo(() => {
    if (!dateRange?.from) return data
    const from = startOfDay(dateRange.from)
    const to = dateRange.to ? endOfDay(dateRange.to) : endOfDay(dateRange.from)
    return data.filter((d) => {
      if (!d.instructionDate) return false
      const date = new Date(d.instructionDate)
      return date >= from && date <= to
    })
  }, [data, dateRange])

  const table = useReactTable({
    data: filteredData,
    columns,
    getRowId: (row) => row.id,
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

  const handlePrintSelected = () => {
    const ids = table
      .getFilteredSelectedRowModel()
      .rows.map((r) => r.original.id)
    if (ids.length === 0) return

    const batch = createId()
    sessionStorage.setItem(batch, JSON.stringify(ids))
    navigate({ to: '/instructions-order/print', search: { batch } })
  }

  const exportUrl = (() => {
    const params = new URLSearchParams()
    table
      .getFilteredSelectedRowModel()
      .rows.forEach((r) => params.append('wbNos', encodeWbNo(r.original.wbNo)))
    return `/api/instructions-order/export-excel?${params.toString()}`
  })()

  const { exportExcel, isExporting } = useExportInstructionOrders()

  const handleExport = () =>
    exportExcel({
      url: exportUrl,
      count: table.getFilteredSelectedRowModel().rows.length,
    })

  return (
    <div className="flex flex-col gap-4">
      <DataTableToolbar
        table={table}
        searchPlaceholder="Cari instruksi / order..."
        viewOptions={false}
        dateRangeFilter={{
          title: 'Tanggal Instruksi',
          value: dateRange,
          onChange: setDateRange,
        }}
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
          setRowsToDelete(rows)
        }}
      >
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={() => {
                setRowsToEdit(
                  table
                    .getFilteredSelectedRowModel()
                    .rows.map((r) => r.original),
                )
              }}
            >
              <Pencil className="h-4 w-4" />
              <span className="sr-only">Edit terpilih</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Edit item yang dipilih</p>
          </TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              disabled={duplicateManyMutation.isPending}
              onClick={() => {
                const ids = table
                  .getFilteredSelectedRowModel()
                  .rows.map((r) => r.original.id)
                duplicateManyMutation.mutate(
                  { ids },
                  {
                    onSuccess: () => {
                      table.resetRowSelection()
                    },
                  },
                )
              }}
            >
              <Copy className="h-4 w-4" />
              <span className="sr-only">Duplikasi terpilih</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Duplikasi item yang dipilih</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={handlePrintSelected}
            >
              <Printer className="h-4 w-4" />
              <span className="sr-only">Print terpilih</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Print item yang dipilih</p>
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              size="icon"
              className="size-8"
              onClick={handleExport}
              disabled={isExporting}
              aria-disabled={isExporting}
            >
              <FileSpreadsheet className="h-4 w-4" />
              <span className="sr-only">Export item yang dipilih</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>
            <p>Export item yang dipilih</p>
          </TooltipContent>
        </Tooltip>
      </DataTableBulkActions>

      <AlertDialog
        open={!!rowsToDelete}
        onOpenChange={(open) => !open && setRowsToDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              Hapus {rowsToDelete?.length} Instruksi Order?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini tidak dapat dibatalkan. Ini akan menghapus data
              instruksi order yang dipilih secara permanen.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (rowsToDelete) {
                  deleteManyMutation.mutate({
                    ids: rowsToDelete.map((r) => r.id),
                  })
                  setRowsToDelete(null)
                  table.resetRowSelection()
                }
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {rowsToEdit.length > 0 && (
        <InstructionsOrderBulkEditDialog
          open={rowsToEdit.length > 0}
          onOpenChange={(open) => {
            if (!open) {
              setRowsToEdit([])
              table.resetRowSelection()
            }
          }}
          rows={rowsToEdit}
          onSuccess={() => {
            table.resetRowSelection()
          }}
        />
      )}
    </div>
  )
}
