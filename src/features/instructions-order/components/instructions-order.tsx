import { Link } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { InstructionsOrderProvider } from './instructions-order-provider'
import { InstructionsOrderTable } from './table/instructions-order-table'
import { InstructionsOrderDeleteDialog } from './instructions-order-delete-dialog'
import { InstructionsOrderSummaryDialog } from './instructions-order-summary-dialog'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'

import { Button } from '@/components/ui/button'

type InstructionsOrderProps = {
  data: Array<InstructionOrderWithRelation>
}

export const InstructionsOrder = ({ data }: InstructionsOrderProps) => {
  return (
    <InstructionsOrderProvider>
      <div className="flex flex-col gap-2 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold tracking-tight">
              Instruksi / Order
            </h1>
            <p className="text-muted-foreground">Data instruksi / order.</p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link to="/instructions-order/add-new">
                Buat baru <Plus className="ml-2" />
              </Link>
            </Button>
          </div>
        </div>

        <InstructionsOrderTable data={data} />
      </div>
      <InstructionsOrderDeleteDialog />
      <InstructionsOrderSummaryDialog />
    </InstructionsOrderProvider>
  )
}
