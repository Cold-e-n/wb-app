import { Cross2Icon } from '@radix-ui/react-icons'
import { CalendarIcon } from 'lucide-react'
import React from 'react'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Calendar } from '../ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'
import { DataTableFacetedFilter } from './faceted-filter'
import { DataTableViewOptions } from './view-options'
import type { DateRange } from 'react-day-picker'
import type { Table } from '@tanstack/react-table'

type DataTableToolbarProps<TData> = {
  table: Table<TData>
  searchPlaceholder?: string
  searchKey?: string
  filters?: Array<{
    columnId: string
    title: string
    options: Array<{
      label: string
      value: string
      icon?: React.ComponentType<{ className?: string }>
    }>
  }>
  dateRangeFilter?: {
    title?: string
    value: DateRange | undefined
    onChange: (range: DateRange | undefined) => void
  }
  viewOptions: boolean
}

export function DataTableToolbar<TData>({
  table,
  searchPlaceholder = 'Filter ...',
  searchKey,
  filters,
  dateRangeFilter,
  viewOptions = true,
}: DataTableToolbarProps<TData>) {
  const isFilter =
    table.getState().columnFilters.length > 0 ||
    table.getState().globalFilter ||
    Boolean(dateRangeFilter?.value?.from)

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        {searchKey ? (
          <Input
            placeholder={searchPlaceholder}
            value={table.getColumn(searchKey)?.getFilterValue() as string}
            onChange={(e) =>
              table.getColumn(searchKey)?.setFilterValue(e.target.value)
            }
            className={'h-8 w-36 lg:w-100'}
          />
        ) : (
          <Input
            placeholder={searchPlaceholder}
            value={table.getState().globalFilter as string}
            onChange={(e) => table.setGlobalFilter(e.target.value)}
            className={'h-8 w-36 lg:w-100'}
          />
        )}
        <div className="flex gap-2 items-center">
          {filters?.map((filter) => {
            const column = table.getColumn(filter.columnId)
            if (!column) {
              return null
            }
            return (
              <DataTableFacetedFilter
                key={filter.columnId}
                column={column}
                title={filter.title}
                options={filter.options}
              />
            )
          })}
        </div>
        {dateRangeFilter && (
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-8 justify-between font-normal border-dashed"
              >
                <CalendarIcon className="h-4 w-4" />
                {dateRangeFilter.value?.from
                  ? dateRangeFilter.value.to
                    ? `${dateRangeFilter.value.from.toLocaleDateString()} - ${dateRangeFilter.value.to.toLocaleDateString()}`
                    : dateRangeFilter.value.from.toLocaleDateString()
                  : (dateRangeFilter.title ?? 'Select date')}
              </Button>
            </PopoverTrigger>
            <PopoverContent
              className="w-auto overflow-hidden p-0"
              align="start"
            >
              <Calendar
                mode="range"
                selected={dateRangeFilter.value}
                onSelect={dateRangeFilter.onChange}
                defaultMonth={dateRangeFilter.value?.from}
              />
            </PopoverContent>
          </Popover>
        )}
        {isFilter && (
          <Button
            variant="ghost"
            onClick={() => {
              table.resetColumnFilters()
              table.setGlobalFilter('')
              dateRangeFilter?.onChange(undefined)
            }}
          >
            Reset
            <Cross2Icon />
          </Button>
        )}
      </div>
      {viewOptions && <DataTableViewOptions table={table} />}
    </div>
  )
}
