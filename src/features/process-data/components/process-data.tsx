import { Link } from '@tanstack/react-router'
import { Button } from '@/components/ui/button'

import { Plus } from 'lucide-react'

export const ProcessData = () => {
  return (
    <>
      <div className="flex flex-1 flex-col gap-4 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="space-y-3">
            <h1 className="text-2xl font-bold tracking-tight">Data Proses</h1>
            <p className="text-muted-foreground">
              Data proses Warping & Beaming.
            </p>
          </div>

          <div className="flex gap-2">
            <Button variant="outline" asChild>
              <Link
                to="/process-data/add-new"
                className="hover:text-accent-foreground"
              >
                Buat baru <Plus className="ml-2" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </>
  )
}
