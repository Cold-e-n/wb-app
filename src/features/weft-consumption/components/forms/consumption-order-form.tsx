import * as React from 'react'
import { format, isValid, parse } from 'date-fns'
import {
  useWeftConsumptionMutation,
  useWeftSnapshot,
} from '../../hooks/use-weft-consumption'
import { getDepartmentBalances, getLotMovements } from '../../helpers/stock'
import { allocateCones } from '../../helpers/consumptions'
import { todayString } from '../../helpers/forms'
import { ConsumptionSplitDialog } from '../dialogs/consumption-split-dialog'
import { HintText } from '../../../../components/form-fields'
import type { Allocation } from '../../helpers/consumptions'
import type { SplitConfirmRow } from '../dialogs/consumption-split-dialog'
import type { Department } from '@/prisma-generated/enums'
import type { WeftInstructionOrderOption } from '@/types/WeftConsumption'
import {
  calculateConesFromKg,
  calculateWeftLength,
  calculateWeftRequirementKg,
  formatBale,
  formatCones,
  formatKg,
  getWeftYarnNe,
  roundTo,
} from '@/calculations/WeftConsumption'
import { departmentLabels } from '@/lib/departments'
import { getWeavingMachineLabel } from '@/lib/utils'
import { Combobox } from '@/components/combobox'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DatePicker } from '@/components/ui/date-picker'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

/** Satu pilihan = satu lot di satu departemen yang masih punya stok. */
type StockOption = {
  key: string
  lotId: string
  lotNo: string
  department: Department
  cones: number
  kg: number
  kgPerCone: number | null
  firstDate: string
}

type Candidate = {
  order: WeftInstructionOrderOption
  yarnName: string
  ne: number | null
  length: number
  kgRequired: number
  stocks: Array<StockOption>
  defaultKey: string | null
}

const nf = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })

const matchOrders = (
  orders: Array<WeftInstructionOrderOption>,
  query: string,
) => {
  const q = query.trim().toLowerCase()
  return q ? orders.filter((o) => o.wbNo.toLowerCase().includes(q)) : []
}

export const ConsumptionOrderForm = ({ onDone }: { onDone: () => void }) => {
  const snapshot = useWeftSnapshot()
  const { createConsumptionsMutation } = useWeftConsumptionMutation()

  const [wbNo, setWbNo] = React.useState('')
  const [date, setDate] = React.useState(todayString())
  const [selected, setSelected] = React.useState<Set<string>>(new Set())
  const [confirmOpen, setConfirmOpen] = React.useState(false)
  // Pilihan stok (lot + lokasi): default per benang, pengecualian per order
  const [stockByYarn, setStockByYarn] = React.useState<Record<string, string>>(
    {},
  )
  const [stockByOrder, setStockByOrder] = React.useState<
    Record<string, string>
  >({})

  const candidates = React.useMemo<Array<Candidate>>(
    () =>
      matchOrders(snapshot.instructionOrders, wbNo).map((order) => {
        const yarnName =
          snapshot.yarns.find((y) => y.id === order.yarnId)?.name ?? '—'
        const ne = getWeftYarnNe(yarnName)
        // Dibulatkan ke atas, sama dengan yang ditampilkan dan disimpan (Int)
        const length = Math.ceil(calculateWeftLength(order.sectionLength))
        const kgRequired = roundTo(
          calculateWeftRequirementKg({
            pick: order.pickPerInch,
            reedWidth: order.reedWidth,
            length,
            ne,
          }),
          1,
        )

        const stocks: Array<StockOption> = snapshot.lots
          .filter((lot) => lot.yarnId === order.yarnId)
          .flatMap((lot) => {
            const movements = getLotMovements(snapshot, lot.id)
            const firstDate = movements[0]?.date ?? ''
            return getDepartmentBalances(movements)
              .filter((b) => b.cones > 0)
              .map((b) => ({
                key: `${lot.id}|${b.department}`,
                lotId: lot.id,
                lotNo: lot.lotNo,
                department: b.department,
                cones: b.cones,
                kg: b.kg,
                kgPerCone: b.kg / b.cones,
                firstDate,
              }))
          })
          .sort((a, b) => a.firstDate.localeCompare(b.firstDate))

        // Default: lot tertua (FIFO) yang stoknya ada di Weaving,
        // kalau tidak ada ambil pilihan pertama dari departemen mana pun
        const defaultKey =
          (stocks.find((s) => s.department === 'WEAVING') ?? stocks[0])?.key ??
          null

        return { order, yarnName, ne, length, kgRequired, stocks, defaultKey }
      }),
    [snapshot, wbNo],
  )

  const rows = React.useMemo(
    () =>
      candidates
        .map((c) => {
          const key =
            stockByOrder[c.order.id] ??
            stockByYarn[c.order.yarnId] ??
            c.defaultKey
          // Kalau pilihan bersama tidak tersedia untuk order ini, pakai default
          const stock =
            c.stocks.find((s) => s.key === key) ??
            c.stocks.find((s) => s.key === c.defaultKey)
          const blocker =
            c.ne === null
              ? 'Ne tidak terbaca dari nama benang'
              : c.stocks.length === 0
                ? 'Tidak ada stok tersedia'
                : !stock
                  ? 'Pilih lot'
                  : stock.kgPerCone === null
                    ? 'Berat per cone lot belum diketahui'
                    : null
          const conesRequired = calculateConesFromKg(
            c.kgRequired,
            stock?.kgPerCone ?? null,
          )
          return { ...c, stock, blocker, conesRequired }
        })
        // kelompokkan per benang supaya baris sejenis berdekatan
        .sort(
          (a, b) =>
            a.yarnName.localeCompare(b.yarnName) ||
            a.order.wbNo.localeCompare(b.order.wbNo),
        ),
    [candidates, stockByOrder, stockByYarn],
  )

  const chosen = React.useMemo(
    () => rows.filter((r) => !r.blocker && selected.has(r.order.id)),
    [rows, selected],
  )

  // Alokasi per order, berurutan: baris di atas mengambil lebih dulu, baris
  // berikutnya melihat sisanya (stok lot yang sama dipakai bersama)
  const plans = React.useMemo(() => {
    const remaining = new Map<string, { cones: number; kg: number }>()
    const result = new Map<string, Allocation<StockOption>>()
    for (const r of chosen) {
      result.set(
        r.order.id,
        allocateCones({
          need: r.conesRequired,
          preferred: r.stock!,
          all: r.stocks,
          remaining,
        }),
      )
    }
    return result
  }, [chosen])

  const splitRows = chosen.filter(
    (r) => (plans.get(r.order.id)?.parts.length ?? 0) > 1,
  )
  const hasShortage = chosen.some(
    (r) => (plans.get(r.order.id)?.shortage ?? 0) > 0,
  )

  const splitSummary: Array<SplitConfirmRow> = splitRows.map((r) => ({
    orderId: r.order.id,
    wbNo: r.order.wbNo,
    yarnName: r.yarnName,
    lotNo: r.stock!.lotNo,
    parts: plans.get(r.order.id)!.parts.map(({ stock, cones, kg }) => ({
      department: stock.department,
      cones,
      kg,
    })),
  }))

  // Total per benang (cone antar benang tidak bisa dijumlahkan)
  const totalsByYarn = new Map<string, { cones: number; kg: number }>()
  for (const r of chosen) {
    const total = totalsByYarn.get(r.yarnName) ?? { cones: 0, kg: 0 }
    total.cones += r.conesRequired
    total.kg += r.kgRequired
    totalsByYarn.set(r.yarnName, total)
  }

  const handleSearch = (value: string) => {
    setWbNo(value)
    // centang otomatis semua order yang cocok dengan pencarian
    setSelected(
      new Set(matchOrders(snapshot.instructionOrders, value).map((o) => o.id)),
    )
  }

  const toggle = (id: string, checked: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  const submit = async () => {
    try {
      await createConsumptionsMutation.mutateAsync({
        date,
        // Order yang terbagi dikirim sebagai beberapa item: lot sama, lokasi beda
        items: chosen.flatMap((r) =>
          plans.get(r.order.id)!.parts.map(({ stock, cones, kg }) => ({
            instructionOrderId: r.order.id,
            yarnId: r.order.yarnId,
            lotId: stock.lotId,
            fromLocation: stock.department,
            pickPerInch: Math.round(r.order.pickPerInch),
            reedWidth: r.order.reedWidth,
            instructionLength: r.length,
            weightPerConeUsed: roundTo(kg / cones, 4),
            cones,
            kg,
          })),
        ),
      })
      onDone()
    } catch {
      // toast error sudah ditangani di onError mutation; dialog tetap terbuka
    } finally {
      setConfirmOpen(false)
    }
  }

  // Ada order yang terbagi: minta konfirmasi dulu
  const handleSave = () => {
    if (splitRows.length > 0) setConfirmOpen(true)
    else submit()
  }

  const parsedDate = date ? parse(date, 'yyyy-MM-dd', new Date()) : undefined
  const dateValue = parsedDate && isValid(parsedDate) ? parsedDate : undefined

  return (
    <div className="flex flex-col gap-4 mt-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="consumption-wbno">
            Nomor WB |{' '}
            <HintText>Panjang = panjang di instruksi × 0,93.</HintText>
          </Label>
          <Input
            id="consumption-wbno"
            value={wbNo}
            placeholder="Contoh: 0720"
            autoComplete="off"
            onChange={(e) => handleSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-col gap-2 mt-1">
          <Label htmlFor="consumption-date">Tanggal</Label>
          <DatePicker
            id="consumption-date"
            value={dateValue}
            onChange={(d) => setDate(d ? format(d, 'yyyy-MM-dd') : '')}
          />
        </div>
      </div>

      {wbNo.trim() && candidates.length === 0 && (
        <HintText>Tidak ada instruksi order dengan nomor wb tersebut.</HintText>
      )}

      {rows.length > 0 && (
        <div className="max-h-[40vh] overflow-auto rounded-md border [&>div]:overflow-visible">
          <Table>
            <TableHeader className="bg-background sticky top-0 z-10">
              <TableRow>
                <TableHead className="w-10" />
                <TableHead>No WB</TableHead>
                <TableHead>Benang pakan</TableHead>
                <TableHead className="min-w-72">Lot · Lokasi</TableHead>
                <TableHead className="text-right">Panjang (m)</TableHead>
                <TableHead className="text-right">Estimasi Pemakaian</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((c) => {
                const plan = plans.get(c.order.id)
                return (
                  <TableRow
                    key={c.order.id}
                    className={c.blocker ? 'text-muted-foreground' : undefined}
                  >
                    <TableCell className="align-top pt-4">
                      <Checkbox
                        disabled={!!c.blocker}
                        checked={!c.blocker && selected.has(c.order.id)}
                        onCheckedChange={(checked) =>
                          toggle(c.order.id, checked === true)
                        }
                        aria-label={`Pilih ${c.order.wbNo}`}
                      />
                    </TableCell>
                    <TableCell className="align-top pt-4 font-medium">
                      {c.order.wbNo}
                    </TableCell>
                    <TableCell className="align-top pt-4">
                      <Tooltip>
                        <TooltipTrigger>{c.yarnName}</TooltipTrigger>
                        <TooltipContent>
                          <div className="flex flex-col space-y-2 text-[13px] text-center">
                            <span>
                              #{getWeavingMachineLabel(c.order.weavingMachine)}
                            </span>
                            <span>{c.order.fabricName}</span>
                          </div>
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell className="align-top">
                      <Combobox
                        items={c.stocks.map((s) => ({
                          value: s.key,
                          label: `${s.lotNo} · ${departmentLabels[s.department]}`,
                          searchValue: `${s.lotNo} ${departmentLabels[s.department]}`,
                        }))}
                        value={c.stock?.key ?? ''}
                        placeholder="Pilih lot"
                        searchPlaceholder="Cari lot atau lokasi ..."
                        disabled={c.stocks.length === 0}
                        onChange={(key) => {
                          if (!key) return
                          setStockByOrder((prev) => ({
                            ...prev,
                            [c.order.id]: key,
                          }))
                          setStockByYarn((prev) => ({
                            ...prev,
                            [c.order.yarnId]: key,
                          }))
                        }}
                      />
                      {plan && plan.parts.length > 1 && (
                        <div className="mt-1 text-xs text-amber-600 dark:text-amber-500">
                          Dibagi:{' '}
                          {plan.parts
                            .map(
                              (p) =>
                                `${formatCones(p.cones)} ${departmentLabels[p.stock.department]}`,
                            )
                            .join(' + ')}
                        </div>
                      )}
                      {plan && plan.shortage > 0 && (
                        <div className="mt-1 text-xs text-destructive">
                          Stok lot ini kurang {formatCones(plan.shortage)} di
                          semua lokasi
                        </div>
                      )}
                    </TableCell>
                    {c.blocker ? (
                      <TableCell
                        colSpan={2}
                        className="align-top pt-4 text-right"
                      >
                        <Badge variant="outline">{c.blocker}</Badge>
                      </TableCell>
                    ) : (
                      <>
                        <TableCell className="align-top pt-4 text-right tabular-nums font-mono">
                          {nf.format(c.length)}
                        </TableCell>
                        <TableCell className="align-top pt-4 text-right tabular-nums font-mono">
                          {formatKg(c.kgRequired)} / {formatBale(c.kgRequired)}
                          <div className="text-xs text-muted-foreground">
                            {formatCones(c.conesRequired)}
                          </div>
                        </TableCell>
                      </>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {totalsByYarn.size > 0 && (
        <div className="flex flex-col gap-1">
          {[...totalsByYarn].map(([name, total]) => (
            <HintText key={name}>
              {name}:{' '}
              <strong className="text-foreground">
                {formatCones(total.cones)}
              </strong>{' '}
              · {formatKg(total.kg)}
            </HintText>
          ))}
        </div>
      )}

      {hasShortage && (
        <HintText>
          Ada order yang stok lotnya tidak cukup. Pilih lot lain atau hilangkan
          centangnya.
        </HintText>
      )}

      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Batal
        </Button>
        <Button
          type="button"
          disabled={
            chosen.length === 0 ||
            !date ||
            hasShortage ||
            createConsumptionsMutation.isPending
          }
          onClick={handleSave}
        >
          Simpan{chosen.length > 0 ? ` (${chosen.length})` : ''}
        </Button>
      </div>

      <ConsumptionSplitDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        rows={splitSummary}
        isPending={createConsumptionsMutation.isPending}
        onConfirm={submit}
      />
    </div>
  )
}
