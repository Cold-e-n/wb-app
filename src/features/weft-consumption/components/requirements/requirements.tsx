import * as React from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { PlusIcon, XIcon } from 'lucide-react'
import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { WeftConsumptionTable } from '../table/weft-consumption-table'
import { useWeftRequirements } from '../../hooks/use-weft-consumption'
import { requirementStatusLabels } from '../../helpers/labels'
import { getRequirementsColumns } from './requirements-columns'
import type { YarnRequirementStatus } from '@/types/WeftConsumption'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const route = getRouteApi('/_auth/weft-consumption/requirements')

export const Requirements = () => {
  const rows = useWeftRequirements()
  const { unit, setOpen } = useWeftConsumptionContext()
  const search = route.useSearch()
  const navigate = route.useNavigate()

  const columns = React.useMemo(() => getRequirementsColumns(unit), [unit])
  const data = React.useMemo(
    () =>
      rows.filter(
        (row) =>
          (!search.status || row.status === search.status) &&
          (!search.wbNo ||
            (row.wbNo ?? row.label)
              .toLowerCase()
              .includes(search.wbNo.toLowerCase())),
      ),
    [rows, search.status, search.wbNo],
  )

  const updateSearch = (patch: { status?: string; wbNo?: string }) =>
    navigate({ search: (prev) => ({ ...prev, ...patch, page: undefined }) })

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={search.status ?? 'all'}
          onValueChange={(value) =>
            updateSearch({ status: value === 'all' ? undefined : value })
          }
        >
          <SelectTrigger className="w-44" aria-label="Filter status">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua status</SelectItem>
            {(
              Object.keys(
                requirementStatusLabels,
              ) as Array<YarnRequirementStatus>
            ).map((status) => (
              <SelectItem key={status} value={status}>
                {requirementStatusLabels[status]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {search.wbNo && (
          <Badge variant="secondary" className="gap-1">
            WB: {search.wbNo}
            <button
              type="button"
              aria-label="Hapus filter WB"
              className="cursor-pointer"
              onClick={() => updateSearch({ wbNo: undefined })}
            >
              <XIcon />
            </button>
          </Badge>
        )}

        <Button
          className="ml-auto cursor-pointer"
          onClick={() => setOpen('requirement')}
        >
          Tambah kebutuhan <PlusIcon className="ml-2" />
        </Button>
      </div>

      <WeftConsumptionTable
        data={data}
        columns={columns}
        search={search}
        navigate={navigate}
        searchPlaceholder="Cari WB atau benang..."
        emptyMessage="Belum ada kebutuhan. Klik Tambah kebutuhan untuk membuat yang pertama."
      />
    </div>
  )
}
