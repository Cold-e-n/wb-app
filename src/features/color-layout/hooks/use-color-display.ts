import { useColorLayout } from './use-color-layout'
import { useColor, useColorMap } from '@/features/colors/hooks/use-color'
import { getColorDisplay } from '@/lib/color'

/**
 * Versi hook dari getColorDisplay: mengambil layout warna, daftar warna, dan colorMap
 * sendiri, jadi cukup kirim string `fabricSpec.color`.
 */
export const useColorDisplay = (
  color: string | null | undefined,
  isOrder = true,
): string => {
  const { data: colorLayouts } = useColorLayout()
  const { data: colors } = useColor()
  const { colorMap } = useColorMap()

  return getColorDisplay({ color, colorLayouts, colors, colorMap, isOrder })
}