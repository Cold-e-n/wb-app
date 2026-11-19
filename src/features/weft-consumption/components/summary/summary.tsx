import * as React from 'react'
import { getRouteApi } from '@tanstack/react-router'
import { useWeftConsumptionContext } from '../weft-consumption-provider'
import { WeftConsumptionTable } from '../table/weft-consumption-table'
import { useWeftSummary } from '../../hooks/use-weft-consumption'
import { getSummaryColumns } from './summary-columns'

const route = getRouteApi('/_auth/weft-consumption/')

export const Summary = () => {
  const rows = useWeftSummary()
  const { unit } = useWeftConsumptionContext()
  const [onlyShort] = React.useState(false)

  const columns = React.useMemo(() => getSummaryColumns(unit), [unit])
  const data = React.useMemo(
    () => (onlyShort ? rows.filter((row) => row.status === 'SHORT') : rows),
    [rows, onlyShort],
  )

  return (
    <div className="flex flex-col gap-4">
      <WeftConsumptionTable
        data={data}
        columns={columns}
        search={route.useSearch()}
        navigate={route.useNavigate()}
        searchPlaceholder="Cari benang..."
      />
    </div>
  )
}
