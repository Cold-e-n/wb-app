import { Link } from '@tanstack/react-router'
import { ArrowRight, Inbox } from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { id } from 'date-fns/locale'
import { useDashboardStats } from '../hooks/use-dashboard'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'

export const RecentInstructions = () => {
  const { data } = useDashboardStats()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Instruksi / Order Terbaru</CardTitle>
        <CardDescription>
          5 instruksi / order yang terakhir ditambahkan
        </CardDescription>
      </CardHeader>
      <CardContent>
        {data.recentInstructionOrders.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 gap-2 text-muted-foreground">
            <Inbox className="h-8 w-8" />
            <p className="text-sm">Belum ada data instruksi kerja</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.recentInstructionOrders.map((order, idx) => (
              <div key={order.id}>
                <div className="flex items-center justify-between gap-4">
                  <div className="min-w-0 space-y-0.5">
                    <Link
                      to="/instructions-order/$id"
                      params={{ id: order.id }}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {order.wbNo}
                    </Link>
                    <p className="text-xs text-muted-foreground">
                      Kain:{' '}
                      {order.fabricConstruction?.fabricSpec?.fabric?.name ||
                        '-'}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDistanceToNow(new Date(order.createdAt), {
                      addSuffix: true,
                      locale: id,
                    })}
                  </span>
                </div>
                {idx < data.recentInstructionOrders.length - 1 && (
                  <Separator className="mt-3" />
                )}
              </div>
            ))}
          </div>
        )}

        <div className="mt-4 pt-4 border-t">
          <Link
            to="/instructions-order"
            className="flex items-center gap-1 text-sm text-primary hover:underline"
          >
            Lihat semua instruksi kerja <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </CardContent>
    </Card>
  )
}
