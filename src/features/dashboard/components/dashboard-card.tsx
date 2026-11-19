import {
  AlignHorizontalJustifyCenter,
  Blocks,
  ClipboardList,
  Palette,
  Scroll,
} from 'lucide-react'
import { Link } from '@tanstack/react-router'
import { useDashboardStats } from '../hooks/use-dashboard'
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'

type StatCard = {
  title: string
  value: number
  icon: React.ElementType
  href: string
}

export const DashboardCard = () => {
  const { data } = useDashboardStats()

  const cards: Array<StatCard> = [
    {
      title: 'Total Kain',
      value: data.totalFabrics,
      icon: Scroll,
      href: '/fabrics',
    },
    {
      title: 'Benang Warna',
      value: data.totalColors,
      icon: Palette,
      href: '/colors',
    },
    {
      title: 'Layout Warna',
      value: data.totalColorLayouts,
      icon: AlignHorizontalJustifyCenter,
      href: '/color-layouts',
    },
    {
      title: 'Posisi Warna',
      value: data.totalColorPositions,
      icon: Blocks,
      href: '/color-positions',
    },
    {
      title: 'Instruksi / Order',
      value: data.totalInstructionOrders,
      icon: ClipboardList,
      href: '/instructions-order',
    },
  ]

  return (
    <div className="grid gap-4 lg:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-5">
      {cards.map((card, i) => (
        <Link to={card.href as any} key={`dashboard-card-${i}`}>
          <Card className="hover:shadow-md hover:border-primary/50 transition-all cursor-pointer h-full gap-3">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {card.title}
              </CardTitle>
              <CardAction>
                <card.icon className="h-4 w-4 text-muted-foreground" />
              </CardAction>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}
