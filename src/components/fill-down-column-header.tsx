import { ChevronsDown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'

type FillDownColumnHeaderProps = {
  label: string
  canFill: boolean
  onFill: () => void
}

export const FillDownColumnHeader = ({
  label,
  canFill,
  onFill,
}: FillDownColumnHeaderProps) => (
  <div className="flex items-center gap-1">
    <span>{label}</span>
    {canFill && (
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-6"
            onClick={onFill}
          >
            <ChevronsDown className="h-3.5 w-3.5" />
            <span className="sr-only">
              Salin nilai baris pertama ke semua baris ({label})
            </span>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          <p>Salin nilai baris pertama ke semua baris</p>
        </TooltipContent>
      </Tooltip>
    )}
  </div>
)
