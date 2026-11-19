import * as React from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { ArrowLeftIcon } from 'lucide-react'
import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { WeftConsumptionTable } from '../table/weft-consumption-table'
import { useWeftSnapshot } from '../../hooks/use-weft-consumption'
import {
  buildLedger,
  getDepartmentBalances,
  getKgPerCone,
  getLocationBalances,
  getLotMovements,
  getYarnKgPerCone,
  getYarnMovements,
} from '../../helpers/stock'
import { movementTypeLabels } from '../../helpers/labels'
import { getStockCardColumns } from './stock-card-columns'

import { StockCardBulkActions } from './stock-card-bulk-actions'
import type { YarnMovementType } from '@/types/WeftConsumption'
import type { Department } from '@/prisma-generated/enums'
import type { DepartmentBalance } from '../../helpers/stock'

import {
  calculateConesPerBale,
  formatBale,
  formatKg,
  formatKgPerCone,
  formatQuantity,
  roundTo,
} from '@/calculations/WeftConsumption'
import { departmentLabels } from '@/lib/departments'

import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { YarnCombobox } from '@/components/yarn-combobox'

const ALWAYS_VISIBLE: ReadonlyArray<Department> = ['YARN_WAREHOUSE', 'WEAVING']
const route = getRouteApi('/_auth/weft-consumption/stock-card/$slug')

const SummaryCard = ({
  title,
  value,
  hint,
}: {
  title: string
  value: React.ReactNode
  hint?: React.ReactNode
}) => (
  <Card className="py-4">
    <CardContent className="space-y-2 font-mono">
      <p className="text-sm text-muted-foreground">{title}</p>
      <div className="text-2xl font-semibold tabular-nums">{value}</div>
      <div className="text-muted-foreground tabular-nums">{hint}</div>
    </CardContent>
  </Card>
)

const BalanceValue = ({ kg }: { kg: number }) => (
  <div className="flex flex-col items-baseline gap-y-2">
    <span>{formatKg(kg)}</span>
    <span className="font-normal text-muted-foreground">{formatBale(kg)}</span>
  </div>
)

export const StockCard = ({
  slug,
  yarnId,
}: {
  slug?: string
  yarnId?: string
}) => {
  const snapshot = useWeftSnapshot()
  const { unit } = useWeftConsumptionContext()
  const search = route.useSearch()
  const navigate = route.useNavigate()

  const yarn = snapshot.yarns.find(
    (y) =>
      (slug && y.slug === slug) ||
      (yarnId && y.id === yarnId) ||
      y.slug === yarnId ||
      y.id === slug,
  )
  const currentYarnId = yarn?.id ?? yarnId ?? ''
  const currentSlug = yarn?.slug ?? slug ?? ''

  const lots = React.useMemo(
    () => snapshot.lots.filter((lot) => lot.yarnId === currentYarnId),
    [snapshot.lots, currentYarnId],
  )

  const activeLot = React.useMemo(
    () => lots.find((lot) => lot.slug === search.lot),
    [lots, search.lot],
  )

  const movements = activeLot
    ? getLotMovements(snapshot, activeLot.id)
    : getYarnMovements(snapshot, currentYarnId)
  const balances = getLocationBalances(movements)
  const kgPerCone = activeLot
    ? getKgPerCone(movements)
    : getYarnKgPerCone(snapshot, currentYarnId)
  const conesPerBale = calculateConesPerBale(
    kgPerCone ? roundTo(kgPerCone, 3) : null,
  )

  const departmentBalances = getDepartmentBalances(movements)

  const visibleBalances: Array<DepartmentBalance> = [
    ...ALWAYS_VISIBLE,
    ...departmentBalances
      .filter((b) => b.cones !== 0 && !ALWAYS_VISIBLE.includes(b.department))
      .map((b) => b.department),
  ].map(
    (department) =>
      departmentBalances.find((b) => b.department === department) ?? {
        department,
        cones: 0,
        kg: 0,
      },
  )

  const rows = React.useMemo(
    () =>
      buildLedger(snapshot, currentYarnId, {
        lotId: activeLot?.id,
        type: search.type,
      }),
    [snapshot, currentYarnId, activeLot?.id, search.type],
  )
  const columns = React.useMemo(
    () => getStockCardColumns(unit, conesPerBale),
    [unit, conesPerBale],
  )

  if (!yarn) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyTitle>Benang tidak ditemukan</EmptyTitle>
          <EmptyDescription>
            Benang ini tidak ada atau sudah dihapus.
          </EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link to="/weft-consumption/stock-card">Pilih benang lain</Link>
        </Button>
      </Empty>
    )
  }

  const updateSearch = (patch: { lot?: string; type?: YarnMovementType }) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" aria-label="Kembali">
            <Link to="/weft-consumption">
              <ArrowLeftIcon />
            </Link>
          </Button>
          <h2 className="text-xl font-semibold">{yarn.name}</h2>
        </div>
        <div className="flex items-center gap-2 w-1/5">
          <YarnCombobox
            filter={{ withLots: true }}
            value={currentSlug}
            valueBy="slug"
            onChange={(nextSlug) => {
              if (!nextSlug) return
              navigate({
                to: '/weft-consumption/stock-card/$slug',
                params: {
                  slug: nextSlug,
                },
              })
            }}
          />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visibleBalances.map((b) => (
          <SummaryCard
            key={b.department}
            title={`Stok ${departmentLabels[b.department]}`}
            value={<BalanceValue kg={b.kg} />}
            hint={formatQuantity(b.cones, unit, conesPerBale)}
          />
        ))}
        <SummaryCard
          title="Total"
          value={<BalanceValue kg={balances.total.kg} />}
          hint={formatQuantity(balances.total.cones, unit, conesPerBale)}
        />
        <SummaryCard
          title={search.lot ? 'Berat per cone (lot)' : 'Berat per cone'}
          value={`${formatKgPerCone(kgPerCone)} kg`}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={search.lot ?? 'all'}
          onValueChange={(value) =>
            updateSearch({ lot: value === 'all' ? undefined : value })
          }
        >
          <SelectTrigger className="w-44" aria-label="Filter lot">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua lot</SelectItem>
            {lots.map((lot) => (
              <SelectItem key={lot.id} value={lot.slug}>
                Lot {lot.lotNo}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={search.type ?? 'all'}
          onValueChange={(value) =>
            updateSearch({
              type: value === 'all' ? undefined : (value as YarnMovementType),
            })
          }
        >
          <SelectTrigger className="w-44" aria-label="Filter tipe">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua tipe</SelectItem>
            {(Object.keys(movementTypeLabels) as Array<YarnMovementType>).map(
              (type) => (
                <SelectItem key={type} value={type}>
                  {movementTypeLabels[type]}
                </SelectItem>
              ),
            )}
          </SelectContent>
        </Select>
      </div>

      <WeftConsumptionTable
        data={rows}
        columns={columns}
        search={search}
        navigate={navigate}
        showToolbar={false}
        emptyMessage="Belum ada mutasi. Klik Tambah Mutasi untuk stok masuk pertama."
        getRowId={(row) => row.id}
        bulkActions={(table) => <StockCardBulkActions table={table} />}
      />
    </div>
  )
}
