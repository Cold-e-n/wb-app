import { Fragment, useState } from 'react'
import { Link, useRouter } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight, MoveLeft, Pencil } from 'lucide-react'
import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import {
  cn,
  getBeamWidthInch,
  getWarpingMachineLabel,
  normalizeFabricWidth,
} from '@/lib/utils'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface FabricConstructionDetailProps {
  fabricConstruction: FabricConstructionWithRelation
}

const getSectionOrBeamUnit = (fc: FabricConstructionWithRelation) =>
  fc.warpingMachine === 'BENN_KM' ? 'section' : 'beam'

const getDisplayedSectionCount = (fc: FabricConstructionWithRelation) =>
  fc.warpingMachine === 'MO_TS' && (fc.creelCount ?? 1) > 1
    ? fc.sectionCount * (fc.creelCount ?? 1)
    : fc.sectionCount

const getConstructionDetailGroups = (
  fc: FabricConstructionWithRelation,
): Array<{
  rows: Array<{ label: string; value: React.ReactNode }>
}> => {
  const fabricSpec = fc.fabricSpec
  const beamWidthInch = getBeamWidthInch(fc)
  const unit = getSectionOrBeamUnit(fc)
  const warpYarnName =
    fabricSpec.warpYarn?.name?.replace(/\(VENDOR\)/, '') ?? '-'
  const weftYarnName = fabricSpec.weftYarn?.name ?? '-'
  const usage =
    fc.warpingMachine === 'BENN_KM'
      ? fc.sectionCount * fc.sectionLength
      : (fc.sectionLength + 8) * fc.sectionCount

  return [
    {
      rows: [
        {
          label: 'Mesin Warping',
          value: getWarpingMachineLabel(fc.warpingMachine),
        },
        { label: 'Jumlah Helai Cones', value: `${fc.coneCount} cones` },
        {
          label: 'Jumlah Section/Beam',
          value: `${getDisplayedSectionCount(fc)} ${unit}`,
        },
        {
          label: 'Panjang Benang',
          value: `${fc.sectionLength.toLocaleString('en-US')} meter`,
        },
        { label: 'Benang Warna yang Masuk', value: fabricSpec.color ?? '-' },
      ],
    },
    {
      rows: [
        {
          label: 'Lebar Beam',
          value: `${Number(beamWidthInch)}" (${fc.beamWidth.toLocaleString('en-US')} mm)`,
        },
        { label: 'Cut Mark', value: `${fc.cutmarkValue}` },
      ],
    },
    {
      rows: [
        {
          label: 'Kode Kain (Spek)',
          value: (
            <span className="font-medium">
              {fabricSpec.fabric.name.replace('(PICANOL)', '')} (
              {normalizeFabricWidth(fabricSpec.fabric.name, fabricSpec.width)} ×{' '}
              {fabricSpec.length.toLocaleString('en-US')}m × {fc.rollCount}R)
            </span>
          ),
        },
        {
          label: 'Jumlah Helai Lusi',
          value: `${fabricSpec.totalEnds.toLocaleString('en-US')} Helai`,
        },
        {
          label: 'Spare',
          value: `${fabricSpec.fringe !== 0 ? `${fabricSpec.fringe} + ` : ''}${fc.spareEnds} Helai`,
        },
        { label: 'Lebar Sisir', value: `${fabricSpec.reedWidth}"` },
        { label: 'No Sisir', value: `#${fabricSpec.reedNo}` },
        {
          label: 'Jumlah Helai Pakan/Inch',
          value: `${fabricSpec.pickPerInch}`,
        },
        {
          label: 'Jenis Benang Lusi',
          value: warpYarnName,
        },
        { label: 'Jenis Benang Pakan', value: weftYarnName },
      ],
    },
    {
      rows: [
        {
          label: 'Beaming Loss',
          value: `${fc.beamingLoss === 0 ? '-' : `${fc.beamingLoss} meter`}`,
        },
        {
          label: 'Jumlah Beam per Creel',
          value: `${fc.sectionCount} ${unit}`,
        },
        {
          label: 'Total Panjang yang Terpakai',
          value: `${Number(usage).toLocaleString('en-US')} meter`,
        },
      ],
    },
  ]
}

const ConstructionGrid = ({
  fabricConstruction,
}: FabricConstructionDetailProps) => {
  const groups = getConstructionDetailGroups(fabricConstruction)

  return (
    <div className="space-y-4">
      {groups.map((group, index) => (
        <div key={index} className="bg-card shadow-sm">
          <dl className="grid grid-cols-1 md:grid-cols-[minmax(200px,0.9fr)_1fr]">
            {group.rows.map((row) => (
              <Fragment key={row.label}>
                <dt className="border-b px-4 py-3 text-sm text-muted-foreground">
                  {row.label}
                </dt>
                <dd className="border-b px-4 py-3 text-sm font-medium md:font-normal">
                  {row.value}
                </dd>
              </Fragment>
            ))}
          </dl>
        </div>
      ))}
    </div>
  )
}

type FlowRole = 'parent' | 'current' | 'child'

interface FlowItem {
  id: string
  fc: FabricConstructionWithRelation
  label: string
  role: FlowRole
}

const roleStyles: Record<
  FlowRole,
  { border: string; text: string; badge: string; bar: string }
> = {
  parent: {
    border: 'border-muted-foreground/30',
    text: 'text-muted-foreground',
    badge: 'border-muted-foreground/30 text-muted-foreground',
    bar: 'bg-muted-foreground/40',
  },
  current: {
    border: 'border-primary',
    text: 'text-primary',
    badge: 'border-primary/40 text-primary',
    bar: 'bg-primary',
  },
  child: {
    border: 'border-emerald-500/30',
    text: 'text-emerald-600 dark:text-emerald-400',
    badge: 'border-emerald-500/40 text-emerald-600 dark:text-emerald-400',
    bar: 'bg-emerald-500/60',
  },
}

const buildFlowItems = (
  fc: FabricConstructionWithRelation,
): Array<FlowItem> => {
  const parentChain = fc.parentChain ?? []
  const childChain = fc.childChain ?? []

  return [
    ...parentChain.map((parent, i) => ({
      id: parent.id,
      fc: parent,
      label: `Parent #${i + 1}`,
      role: 'parent' as const,
    })),
    {
      id: fc.constructionId,
      fc,
      label: 'Konstruksi Ini',
      role: 'current' as const,
    },
    ...childChain.map((child, i) => ({
      id: child.id,
      fc: child,
      label: `Child #${i + 1}`,
      role: 'child' as const,
    })),
  ]
}

const FlowCard = ({
  item,
  isSelected,
  onSelect,
}: {
  item: FlowItem
  isSelected: boolean
  onSelect: () => void
}) => {
  const styles = roleStyles[item.role]
  const fabricName = item.fc.fabricSpec.fabric.name.replace('(PICANOL)', '')

  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'w-40 shrink-0 rounded-xl border bg-card px-3 py-2.5 text-left transition-colors',
        item.role === 'current' ? 'border-2' : 'border',
        styles.border,
        isSelected ? 'ring-2 ring-primary/40' : 'opacity-80 hover:opacity-100',
      )}
    >
      <div className={cn('mb-1 text-[11px]', styles.text)}>{item.label}</div>
      <div className="truncate text-sm font-medium">{fabricName}</div>
      <div className="mt-1 text-xs text-muted-foreground">
        #{item.fc.constructionId}
      </div>
    </button>
  )
}

const FlowDetailPanel = ({ item }: { item: FlowItem }) => {
  const styles = roleStyles[item.role]
  const fabricName = item.fc.fabricSpec.fabric.name.replace('(PICANOL)', '')

  return (
    <Card
      className={cn(
        'relative w-full overflow-hidden shadow-sm',
        item.role === 'current' ? 'border-2' : 'border',
        styles.border,
      )}
    >
      <div className={cn('absolute left-0 right-0 top-0 h-0.75', styles.bar)} />
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <CardTitle className="text-sm font-semibold">{item.label}</CardTitle>
          <Badge
            variant="outline"
            className={cn('font-mono text-xs', styles.badge)}
          >
            #{item.fc.constructionId}
          </Badge>
          <span className="max-w-50 truncate text-xs text-muted-foreground">
            {fabricName}
          </span>
        </div>
        {item.role !== 'current' && (
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            <Link
              to="/fabric-constructions/$fabricConstructionId"
              params={{ fabricConstructionId: item.fc.constructionId }}
              target="_blank"
              rel="noreferrer"
            >
              Buka <ArrowUpRight className="ml-1 h-3 w-3" />
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="border-t pb-4 pt-4">
        <ConstructionGrid fabricConstruction={item.fc} />
      </CardContent>
    </Card>
  )
}

const ConstructionFlow = ({
  fabricConstruction,
}: FabricConstructionDetailProps) => {
  const flowItems = buildFlowItems(fabricConstruction)
  const [selectedId, setSelectedId] = useState(
    fabricConstruction.constructionId,
  )
  const selectedItem =
    flowItems.find((item) => item.id === selectedId) ??
    flowItems.find((item) => item.role === 'current')!

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {flowItems.map((item, i) => (
          <div key={item.id} className="flex shrink-0 items-center gap-2">
            <FlowCard
              item={item}
              isSelected={item.id === selectedItem.id}
              onSelect={() => setSelectedId(item.id)}
            />
            {i < flowItems.length - 1 && (
              <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
          </div>
        ))}
      </div>
      <FlowDetailPanel item={selectedItem} />
    </div>
  )
}

export const FabricConstructionDetail = ({
  fabricConstruction,
  hideHeaderActions = false,
}: FabricConstructionDetailProps & { hideHeaderActions?: boolean }) => {
  const router = useRouter()

  const hasRelations =
    (fabricConstruction.parentChain ?? []).length > 0 ||
    (fabricConstruction.childChain ?? []).length > 0

  return (
    <div className="flex flex-1 flex-col gap-6">
      {!hideHeaderActions && (
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => router.history.go(-1)}
                >
                  <MoveLeft className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Kembali</TooltipContent>
            </Tooltip>
            <h1 className="text-2xl font-bold tracking-tight">
              Detail Konstruksi Kain
            </h1>
          </div>
          <Button variant="outline" asChild>
            <Link
              to="/fabric-constructions/$fabricConstructionId/edit"
              params={{
                fabricConstructionId: fabricConstruction.constructionId,
              }}
            >
              <Pencil className="h-4 w-4" /> Edit
            </Link>
          </Button>
        </div>
      )}

      {hasRelations ? (
        <ConstructionFlow fabricConstruction={fabricConstruction} />
      ) : (
        <ConstructionGrid fabricConstruction={fabricConstruction} />
      )}
    </div>
  )
}
