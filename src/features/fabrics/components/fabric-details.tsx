import { useFabricById } from '../hooks/use-fabric'
import type { Fabric } from '@/types/Fabric'
import type { ColorContent } from '@/types/ColorLayout'

import { useColorMap } from '@/features/colors/hooks/use-color'
import { colorInfo } from '@/lib/color'

type FabricDetailsProps = {
  fabric: Fabric
}

export const FabricDetails = ({ fabric }: FabricDetailsProps) => {
  const { data: fabricById, isLoading } = useFabricById(fabric.id)
  const { colorMap } = useColorMap()

  return (
    <div className="space-y-4">
      <div className="flex flex-row gap-5">
        <div className="flex flex-col text-muted-foreground">
          <span>Nama</span>
          <span>Benang Warna</span>
        </div>

        <div className="flex flex-1 flex-col text-[15px] font-light">
          <span>{fabric.name}</span>
          <span>
            {fabric.hasColor
              ? isLoading
                ? '...'
                : fabricById?.colorLayout?.colorContent
                  ? colorInfo(
                      fabricById.colorLayout.colorContent as ColorContent,
                      colorMap,
                    )
                  : '-'
              : '-'}
          </span>
        </div>
      </div>
    </div>
  )
}
