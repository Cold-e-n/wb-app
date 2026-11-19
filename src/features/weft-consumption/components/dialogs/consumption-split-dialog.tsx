import type { Department } from '@/prisma-generated/enums'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { formatCones, formatKg } from '@/calculations/WeftConsumption'
import { departmentLabels } from '@/lib/departments'

export type SplitConfirmRow = {
  orderId: string
  wbNo: string
  yarnName: string
  lotNo: string
  parts: Array<{ department: Department; cones: number; kg: number }>
}

type ConsumptionSplitDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: Array<SplitConfirmRow>
  isPending: boolean
  onConfirm: () => void
}

export const ConsumptionSplitDialog = ({
  open,
  onOpenChange,
  rows,
  isPending,
  onConfirm,
}: ConsumptionSplitDialogProps) => (
  <AlertDialog open={open} onOpenChange={onOpenChange}>
    <AlertDialogContent>
      <AlertDialogHeader>
        <AlertDialogTitle>Pemakaian dari lebih dari satu stok</AlertDialogTitle>
        <AlertDialogDescription>
          Stok di lokasi yang dipilih tidak mencukupi untuk {rows.length} order.
          Sisanya diambil dari lokasi lain pada lot yang sama, sehingga setiap
          order di bawah dicatat sebagai beberapa mutasi pemakaian.
        </AlertDialogDescription>
      </AlertDialogHeader>

      <div className="max-h-[50vh] space-y-3 overflow-auto">
        {rows.map((row) => (
          <div key={row.orderId} className="rounded-md border p-3 text-sm">
            <div className="font-medium">
              WB {row.wbNo} · Lot {row.lotNo}
            </div>
            <div className="mb-2 text-xs text-muted-foreground">
              {row.yarnName}
            </div>
            <ul className="space-y-1">
              {row.parts.map((part) => (
                <li
                  key={part.department}
                  className="flex justify-between gap-4 tabular-nums"
                >
                  <span>{departmentLabels[part.department]}</span>
                  <span className="font-mono">
                    {formatCones(part.cones)} · {formatKg(part.kg)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <AlertDialogFooter>
        <AlertDialogCancel disabled={isPending}>Batal</AlertDialogCancel>
        <AlertDialogAction
          disabled={isPending}
          onClick={(e) => {
            // tetap terbuka sampai request selesai
            e.preventDefault()
            onConfirm()
          }}
        >
          {isPending ? 'Menyimpan...' : 'Lanjutkan & Simpan'}
        </AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>
)
