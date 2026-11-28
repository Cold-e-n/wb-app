import type { ColorContent } from '@/types/ColorLayout'

/**
 *
 * @param colorName
 * @returns
 */
export const getColorClass = (colorName: string | undefined): string => {
  if (!colorName) return 'text-gray-900'
  const name = colorName.toUpperCase()
  if (name.includes('RED')) return 'text-red-500'
  if (name.includes('BLACK')) return 'text-black'
  if (name.includes('GREEN')) return 'text-green-500'
  if (name.includes('BLUE')) return 'text-blue-500'
  if (name.includes('YELLOW')) return 'text-yellow-500'
  if (name.includes('ORANGE')) return 'text-orange-500'
  if (name.includes('PURPLE')) return 'text-purple-500'
  if (name.includes('PINK')) return 'text-pink-500'
  if (name.includes('BROWN')) return 'text-amber-800'
  if (name.includes('GRAY') || name.includes('GREY')) return 'text-gray-500'
  if (name.includes('WHITE')) return 'text-slate-300'
  if (name.includes('NAVY')) return 'text-blue-900'
  if (name.includes('TURQ') || name.includes('CYAN')) return 'text-cyan-500'
  if (name.includes('TEAL')) return 'text-teal-500'
  if (name.includes('LIME')) return 'text-lime-500'
  if (name.includes('ROSE')) return 'text-rose-500'
  if (name.includes('EMERALD')) return 'text-emerald-500'
  if (name.includes('VIOLET')) return 'text-violet-500'
  if (name.includes('GOLD')) return 'text-yellow-600'
  if (name.includes('SILVER')) return 'text-slate-400'
  return 'text-gray-900'
}

/**
 *
 * @param colorId
 * @param colorMap
 * @returns
 */
export const getColorClassById = (
  colorId: string,
  colorMap: Map<string, string>,
) => {
  if (!colorId) return 'text-gray-900'
  let colorName = colorMap.get(colorId)
  if (!colorName) colorName = colorId
  return getColorClass(colorName)
}

/**
 *
 * @param markerIdx
 * @param arrowIdx
 * @param colorMap
 * @param colorContent
 * @returns
 */
export const getArrowColorClass = (
  markerIdx: number,
  arrowIdx: number,
  colorMap: Map<string, string>,
  colorContent: ColorContent,
) => {
  const { IN, OUT, color, colorCount } = colorContent
  const inCount = IN?.count ?? 0
  let colorIdx: string | undefined

  if (markerIdx < inCount) {
    // IN markers are sequential: each marker index maps to its color array index
    colorIdx = IN?.color?.[markerIdx] || IN?.color?.[0]
  } else if (markerIdx < inCount + colorCount) {
    // Regular markers: use arrowIdx for pairs/triples
    colorIdx = color?.[arrowIdx] || color?.[0]
  } else {
    // OUT markers are sequential: index relative to start of OUT section
    const outMarkerIdx = markerIdx - (inCount + colorCount)
    colorIdx = OUT?.color?.[outMarkerIdx] || OUT?.color?.[0]
  }

  return getColorClassById(colorIdx ?? '', colorMap)
}

/**
 *
 * @param markerIdx
 * @param colorContent
 * @returns
 */
export const isEdgeMarker = (
  markerIdx: number,
  colorContent: ColorContent,
): boolean => {
  const { type: layoutType, edgeTriple, IN, colorCount } = colorContent
  const inCount = IN?.count ?? 0
  const regularIdx = markerIdx - inCount

  if (!edgeTriple || layoutType !== 'double') return false
  return regularIdx === 0 || regularIdx === colorCount - 1
}

/**
 *
 * @param value
 * @returns
 */
export const isColorLayoutId = (value: string | null | undefined): boolean => {
  return !!value && /^c[a-z0-9]{24,}$/i.test(value)
}

/**
 *
 * @param colorContent
 * @param colorMap
 * @param isOrder
 * @returns
 */
export const colorInfo = (
  colorContent: ColorContent | undefined | null,
  colorMap: Map<string, string>,
  isOrder?: boolean,
): string => {
  if (!colorContent) return ''

  const { IN, OUT, colorCount, color = [], type, edgeTriple } = colorContent

  const getColorName = (colorId: string) => {
    return colorMap.get(colorId) || colorId || '...'
  }

  const parts: Array<string> = []

  if (type === 'double') {
    const isSameColor = color.length === 2 && color[0] === color[1]

    if (isOrder) {
      // isOrder: tampilkan nama warna saja dipisah " & ", tanpa colorCount
      if (isSameColor) {
        parts.push(getColorName(color[0]))
      } else {
        const colorParts: Array<string> = []
        if (color[0]) colorParts.push(getColorName(color[0]))
        if (color[1]) colorParts.push(getColorName(color[1]))
        parts.push(colorParts.join(' & '))
      }
    } else {
      if (isSameColor) {
        parts.push(`${getColorName(color[0])} Double ${colorCount} Helai`)
      } else {
        const colorParts: Array<string> = []
        if (color[0]) colorParts.push(getColorName(color[0]))
        if (color[1]) colorParts.push(getColorName(color[1]))
        parts.push(`${colorParts.join(' + ')} ${colorCount} Helai`)
      }
    }

    if (edgeTriple) {
      parts.push(`Triple ${getColorName(edgeTriple.color)}`)
    }
  } else {
    const firstColor = color[0] ? getColorName(color[0]) : ''
    // isOrder: tanpa colorCount
    parts.push(isOrder ? firstColor : `${firstColor} ${colorCount} Helai`)
  }

  if (IN) {
    const inColors = IN.color.map(getColorName).filter(Boolean)
    parts.push(`IN ${IN.count} Helai (${inColors.join(' + ')})`)
  }

  if (OUT) {
    // Sembunyikan nama warna OUT hanya kalau semua warna OUT sama dengan warna utama (color[0])
    const mainColor = color[0]
    const allOutSameAsMain =
      mainColor !== undefined &&
      OUT.color.length > 0 &&
      OUT.color.every((c) => c === mainColor)

    if (allOutSameAsMain) {
      parts.push(`OUT ${OUT.count} Helai`)
    } else {
      const outColors = OUT.color.map(getColorName).filter(Boolean)
      parts.push(`OUT ${OUT.count} Helai (${outColors.join(' + ')})`)
    }
  }

  return parts.join(' + ')
}

/**
 * Teks tampilan warna dari `fabricSpec.color`.
 * Format `color`: "<colorLayoutId | colorId | '-'> [deskripsi]".
 *  - id layout warna -> diurai lewat colorInfo
 *  - id warna biasa  -> nama warna + deskripsi
 *  - kosong / '-'    -> '-'
 * Fungsi murni (tanpa hook), jadi bisa dipakai di mana saja: komponen, helper, server.
 */
export const getColorDisplay = ({
  color,
  colorLayouts,
  colors,
  colorMap,
  isOrder = true,
}: {
  color: string | null | undefined
  colorLayouts: ReadonlyArray<{ id: string; colorContent: unknown }> | undefined
  colors: ReadonlyArray<{ id: string; name: string }> | undefined
  colorMap: Map<string, string>
  isOrder?: boolean
}): string => {
  const [colorId = '-', ...rest] = (color ?? '-').split(' ')
  const colorDescription = rest.join(' ')

  const colorLayoutId = isColorLayoutId(colorId) ? colorId : ''
  const colorLayoutContent = colorLayouts?.find((l) => l.id === colorLayoutId)
    ?.colorContent as ColorContent | undefined

  if (colorLayoutContent) {
    return colorInfo(colorLayoutContent, colorMap, isOrder)
  }

  if (colorId === '-' || !colorId) {
    return '-'
  }

  const colorName = colors?.find((x) => x.id === colorId)?.name ?? colorId
  return `${colorName}${colorDescription ? ` ${colorDescription}` : ''}`
}
