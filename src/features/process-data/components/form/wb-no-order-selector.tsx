import * as React from 'react'
import { useQuery } from '@tanstack/react-query'
import { useStore } from '@tanstack/react-form'
import { format, isValid } from 'date-fns'
import { toast } from 'sonner'
import { Check, ListFilter, Search, X } from 'lucide-react'

import { SheetTextInput } from '../sheet/sheet-components'
import {
  flattenPrefill,
  getProcessDataPrefill,
  resizeSections,
} from '../../helpers/wb-process-data'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { getInstructionOrdersQueryOptions } from '@/features/instructions-order/hooks/use-instruction-orders'
import { withProcessDataAppForm } from '../../hooks/use-process-data-app-form'
import { cn, getWeavingMachineLabel } from '@/lib/utils'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

const MAX_ORDERS = 2
const RECENT_LIMIT = 12
const SEARCH_LIMIT = 50

const nf = new Intl.NumberFormat('id-ID')

const toTime = (value: unknown) => {
  const d = new Date(value as string)
  return isValid(d) ? d.getTime() : 0
}

const byNewest = (
  a: InstructionOrderWithRelation,
  b: InstructionOrderWithRelation,
) =>
  toTime(b.instructionDate) - toTime(a.instructionDate) ||
  b.wbNo.localeCompare(a.wbNo)

const formatOrderDate = (value: unknown) => {
  const d = new Date(value as string)
  return value && isValid(d) ? format(d, 'dd-MMM-yy') : '—'
}

const getSearchText = (order: InstructionOrderWithRelation) =>
  [
    order.wbNo,
    order.fabricConstruction?.fabricSpec?.fabric?.name,
    order.weavingMachine ? getWeavingMachineLabel(order.weavingMachine) : '',
    order.weavingMachine?.name,
    order.fabricConstruction?.fabricSpec?.warpYarn?.name,
  ]
    .join(' ')
    .toLowerCase()

export const WbNoOrderSelector = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  props: { disabled: false },
  render: function Render({ form, disabled }) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState('')
    // Dikunci per nomor WB (bukan id) supaya bisa dibaca langsung dari isi field
    const [selected, setSelected] = React.useState<Set<string>>(new Set())
    // Order yang sudah terpilih saat popover dibuka ditaruh di atas daftar
    const [pinned, setPinned] = React.useState<Set<string>>(new Set())

    const currentWbNo = useStore(form.store, (s) => s.values.wbNo) ?? ''

    // Data hanya dimuat saat popover dibuka
    const { data: instructionOrders = [], isLoading } = useQuery({
      ...getInstructionOrdersQueryOptions,
      enabled: open,
    })

    const sortedOrders = React.useMemo(
      () => [...instructionOrders].sort(byNewest),
      [instructionOrders],
    )

    const { rows, total } = React.useMemo(() => {
      const q = query.trim().toLowerCase()
      if (!q) {
        const pinnedOrders = sortedOrders.filter((o) => pinned.has(o.wbNo))
        const recent = sortedOrders
          .filter((o) => !pinned.has(o.wbNo))
          .slice(0, RECENT_LIMIT)
        const list = [...pinnedOrders, ...recent]
        return { rows: list, total: list.length }
      }
      const matched = sortedOrders.filter((o) => getSearchText(o).includes(q))
      return { rows: matched.slice(0, SEARCH_LIMIT), total: matched.length }
    }, [sortedOrders, query, pinned])

    const handleOpenChange = (next: boolean) => {
      setOpen(next)
      if (!next) return
      // Mulai dari isi field, jadi konsisten di mode create, edit, maupun setelah reset
      const fromField = new Set(
        currentWbNo
          .split('/')
          .map((s) => s.trim())
          .filter(Boolean),
      )
      setSelected(fromField)
      setPinned(fromField)
      setQuery('')
    }

    const toggle = (wbNo: string) => {
      if (!selected.has(wbNo) && selected.size >= MAX_ORDERS) {
        toast.warning(
          `Maksimal ${MAX_ORDERS} instruksi order yang dapat dipilih.`,
        )
        return
      }
      const next = new Set(selected)
      if (next.has(wbNo)) {
        next.delete(wbNo)
      } else {
        next.add(wbNo)
      }
      setSelected(next)
    }

    const handleApply = () => {
      const orders = instructionOrders.filter((o) => selected.has(o.wbNo))
      if (orders.length === 0) return

      const { prefill, warnings } = getProcessDataPrefill(orders)

      // setFieldValue bertipe ketat per nama field; prefill disusun sebagai
      // pasangan [nama, nilai] yang sudah dijaga tipenya di helper.
      const setField = (name: string, value: unknown) =>
        (
          form as unknown as {
            setFieldValue: (n: string, v: unknown) => void
          }
        ).setFieldValue(name, value)

      flattenPrefill(prefill).forEach(([name, value]) => setField(name, value))

      if (prefill.sectionCount) {
        form.setFieldValue(
          'sections',
          resizeSections(form.getFieldValue('sections'), prefill.sectionCount),
        )
      }

      const notFound = [...selected].filter(
        (wb) => !orders.some((o) => o.wbNo === wb),
      )
      if (notFound.length > 0) {
        toast.warning(`WB ${notFound.join(', ')} tidak ditemukan, dilewati.`)
      }
      warnings.forEach((w) => toast.warning(w))
      toast.success(
        orders.length === 1
          ? `Data dari Instruksi Order WB ${orders[0].wbNo} berhasil diisi ke form`
          : `Data gabungan dari ${orders.length} Instruksi Order berhasil diisi ke form`,
      )
      setOpen(false)
    }

    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <div className="flex w-full min-w-0 items-center gap-1.5">
          <form.Field name="wbNo">
            {(field) => (
              <SheetTextInput
                field={field}
                required
                autoComplete="off"
                className="uppercase"
                onKeyDown={(e) => {
                  // Enter di field ini tidak boleh men-submit seluruh form
                  if (e.key === 'Enter') e.preventDefault()
                }}
              />
            )}
          </form.Field>

          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={disabled}
              className="no-print h-6 w-6 shrink-0 text-muted-foreground hover:text-foreground"
              title={
                disabled
                  ? 'Tidak tersedia di mode edit'
                  : 'Pilih dari Instruksi Order (maks. 2)'
              }
            >
              <ListFilter className="size-3.5" />
              <span className="sr-only">Buka daftar instruksi order</span>
            </Button>
          </PopoverTrigger>
        </div>

        <PopoverContent
          className="w-185 max-w-[95vw] border-foreground/30 bg-popover p-0 shadow-xl dark:border-zinc-700"
          align="end"
          sideOffset={8}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b bg-muted/40 px-3 py-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">
                  Pilih Instruksi Order
                </span>
                <Badge
                  variant={
                    selected.size === MAX_ORDERS ? 'default' : 'secondary'
                  }
                  className="px-1.5 py-0 text-[10px] font-semibold"
                >
                  {selected.size}/{MAX_ORDERS} Order Dipilih
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Pilih maksimal {MAX_ORDERS} order, lalu tekan Terapkan untuk
                mengisi form.
              </p>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setOpen(false)}
            >
              <X className="size-3.5" />
            </Button>
          </div>

          {/* Pencarian */}
          <div className="border-b bg-background p-2">
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 size-3.5 text-muted-foreground" />
              <Input
                value={query}
                placeholder="Cari nomor WB, jenis kain, mesin, atau benang..."
                onChange={(e) => setQuery(e.target.value)}
                className="h-8 bg-muted/20 pl-8 text-xs"
                autoFocus
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                >
                  <X className="size-3" />
                </button>
              )}
            </div>
          </div>

          {/* Daftar kandidat */}
          <div className="max-h-85 overflow-auto">
            {isLoading ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Memuat data instruksi order...
              </div>
            ) : rows.length === 0 ? (
              <div className="p-6 text-center text-xs text-muted-foreground">
                Tidak ada instruksi order yang cocok dengan pencarian &quot;
                {query}&quot;.
              </div>
            ) : (
              <Table className="text-xs">
                <TableHeader className="sticky top-0 z-10 bg-muted/40">
                  <TableRow className="text-[11px]">
                    <TableHead className="w-10 text-center">Pilih</TableHead>
                    <TableHead className="w-20">No WB</TableHead>
                    <TableHead>Jenis Kain</TableHead>
                    <TableHead>Mesin Weaving</TableHead>
                    <TableHead>Benang Lusi</TableHead>
                    <TableHead className="text-right">Panjang</TableHead>
                    <TableHead className="text-center">Sec.</TableHead>
                    <TableHead className="text-right">Tgl Order</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((order) => {
                    const isChecked = selected.has(order.wbNo)
                    const isDisabled = selected.size >= MAX_ORDERS && !isChecked
                    const fc = order.fabricConstruction
                    const fabricName = fc?.fabricSpec?.fabric?.name ?? '—'
                    const yarnName = fc?.fabricSpec?.warpYarn?.name ?? '—'
                    const machineLabel = order.weavingMachine
                      ? getWeavingMachineLabel(order.weavingMachine)
                      : '—'

                    return (
                      <TableRow
                        key={order.id}
                        onClick={() => {
                          if (!isDisabled) toggle(order.wbNo)
                        }}
                        className={cn(
                          'cursor-pointer transition-colors hover:bg-muted/50',
                          isChecked &&
                            'bg-primary/10 font-medium hover:bg-primary/15',
                          isDisabled && 'cursor-not-allowed opacity-50',
                        )}
                      >
                        <TableCell
                          className="text-center"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={isChecked}
                            disabled={isDisabled}
                            onCheckedChange={() => toggle(order.wbNo)}
                            aria-label={`Pilih ${order.wbNo}`}
                          />
                        </TableCell>
                        <TableCell className="font-bold text-foreground">
                          {order.wbNo}
                        </TableCell>
                        <TableCell
                          className="max-w-37.5 truncate"
                          title={fabricName}
                        >
                          {fabricName}
                        </TableCell>
                        <TableCell
                          className="max-w-35 truncate"
                          title={machineLabel}
                        >
                          {machineLabel}
                        </TableCell>
                        <TableCell
                          className="max-w-32.5 truncate"
                          title={yarnName}
                        >
                          {yarnName}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {fc?.sectionLength
                            ? `${nf.format(Number(fc.sectionLength))} m`
                            : '—'}
                        </TableCell>
                        <TableCell className="text-center font-mono tabular-nums">
                          {fc?.sectionCount ?? '—'}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right text-muted-foreground">
                          {formatOrderDate(order.instructionDate)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </div>

          {query.trim() && total > rows.length && (
            <div className="border-t bg-muted/10 px-3 py-1 text-[11px] text-muted-foreground">
              Menampilkan {rows.length} dari {total} hasil. Persempit pencarian
              untuk hasil lain.
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-between gap-3 border-t bg-muted/20 px-3 py-2 text-xs">
            <span className="text-[11px] text-muted-foreground">
              {selected.size === 0
                ? 'Centang hingga 2 order.'
                : 'Terapkan akan menimpa isian form yang sama (WB, mesin, kain, spec, benang, section, panjang, cut mark, total ends, remark).'}
            </span>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-7 text-xs"
                onClick={() => setOpen(false)}
              >
                Batal
              </Button>
              <Button
                type="button"
                size="sm"
                className="h-7 text-xs"
                disabled={selected.size === 0}
                onClick={handleApply}
              >
                <Check className="mr-1 size-3.5" /> Terapkan
              </Button>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    )
  },
})
