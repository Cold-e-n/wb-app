import { Suspense } from 'react'
import { DashboardCard } from './components/dashboard-card'
import { RecentPositions } from './components/recent-positions'
import { RecentInstructions } from './components/recent-instructions'
import {
  DashboardCardSkeleton,
  DashboardListSkeleton,
} from './components/dashboard-skeleton'

export const Dashboard = () => {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Ringkasan data dan aktivitas terbaru.
          </p>
        </div>
      </div>

      <Suspense fallback={<DashboardCardSkeleton />}>
        <DashboardCard />
      </Suspense>

      <div className="grid gap-4 lg:gap-6 grid-cols-1 lg:grid-cols-2">
        <Suspense fallback={<DashboardListSkeleton />}>
          <RecentInstructions />
        </Suspense>

        <Suspense fallback={<DashboardListSkeleton />}>
          <RecentPositions />
        </Suspense>
      </div>
    </div>
  )
}
