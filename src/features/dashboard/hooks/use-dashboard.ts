import { queryOptions, useSuspenseQuery } from '@tanstack/react-query'
import * as Api from '../api/dashboard.api'

export const getDashboardStatsQueryOptions = queryOptions({
  queryKey: ['dashboardStats'],
  queryFn: Api.getDashboardStats,
  staleTime: 1000 * 60, // 1 minute
})

export const useDashboardStats = () => {
  return useSuspenseQuery(getDashboardStatsQueryOptions)
}
