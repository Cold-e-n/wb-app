import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ClassValue } from 'clsx'
import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import { specSnapshotSchema } from '@/types/FabricConstruction'

export function cn(...inputs: Array<ClassValue>) {
  return twMerge(clsx(inputs))
}

export function sleep(ms: number = 1000) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function createSlug(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/\//g, '-')
    .replace(/[^\w\s-]/g, ' ')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Generates page numbers for pagination with ellipsis
 * @param currentPage - Current page number (1-based)
 * @param totalPages - Total number of pages
 * @returns Array of page numbers and ellipsis strings
 *
 * Examples:
 * - Small dataset (≤5 pages): [1, 2, 3, 4, 5]
 * - Near beginning: [1, 2, 3, 4, '...', 10]
 * - In middle: [1, '...', 4, 5, 6, '...', 10]
 * - Near end: [1, '...', 7, 8, 9, 10]
 */
export function getPageNumbers(currentPage: number, totalPages: number) {
  const maxVisiblePages = 5 // Maximum number of page buttons to show
  const rangeWithDots = []

  if (totalPages <= maxVisiblePages) {
    // If total pages is 5 or less, show all pages
    for (let i = 1; i <= totalPages; i++) {
      rangeWithDots.push(i)
    }
  } else {
    // Always show first page
    rangeWithDots.push(1)

    if (currentPage <= 3) {
      // Near the beginning: [1] [2] [3] [4] ... [10]
      for (let i = 2; i <= 4; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    } else if (currentPage >= totalPages - 2) {
      // Near the end: [1] ... [7] [8] [9] [10]
      rangeWithDots.push('...')
      for (let i = totalPages - 3; i <= totalPages; i++) {
        rangeWithDots.push(i)
      }
    } else {
      // In the middle: [1] ... [4] [5] [6] ... [10]
      rangeWithDots.push('...')
      for (let i = currentPage - 1; i <= currentPage + 1; i++) {
        rangeWithDots.push(i)
      }
      rangeWithDots.push('...', totalPages)
    }
  }

  return rangeWithDots
}

export const incrementMachineName = (name: string): string => {
  const match = name.match(/^(.*?)(\d+)$/)

  if (!match) return name

  const prefix = match[1]
  const numberPart = match[2]
  const nextNumber = parseInt(numberPart, 10) + 1
  const hasLeadingZero = numberPart.startsWith('0') && numberPart.length > 1

  if (hasLeadingZero) {
    return `${prefix}${nextNumber.toString().padStart(numberPart.length, '0')}`
  }

  return `${prefix}${nextNumber}`
}

/**
 * Truncates a string to a specified length and appends a suffix.
 */
export function truncate(
  text: string,
  length: number = 40,
  suffix: string = '...',
) {
  if (text.length <= length) return text
  return text.slice(0, length) + suffix
}

/**
 *
 */
export const fringeWidth = ({
  fringe,
  reedNo,
}: {
  fringe: number
  reedNo: string
}): number => {
  const reedNoValue = parseFloat(reedNo.match(/\d+\.?\d*/)?.[0] || '0')
  return fringe !== 0 ? Number((fringe / 2 / reedNoValue / 2).toFixed(2)) : 0
}

/**
 *
 * @param wbNo
 * @returns
 */
export const encodeWbNo = (wbNo: string): string => {
  return wbNo.toLocaleLowerCase().replace(/\s+/g, '-')
}

/**
 *
 * @param wbNo
 * @returns
 */
export const decodeWbNo = (wbNo: string): string => {
  return wbNo.toUpperCase().replace(/-/g, ' ')
}

/**
 *
 * @param machine
 * @returns
 */
export const getWeavingMachineLabel = (machine: {
  name: string
  width: number
  type: string
}) => {
  let processedType = machine.type
  if (machine.width !== 380) {
    processedType = 'ZAX'
  } else if (machine.type !== 'ZAX-9100') {
    processedType = 'ZAX'
  } else {
    processedType = machine.type.replace(/\(.*?\)/g, '').trim()
  }

  if (machine.type === 'PICANOL') {
    processedType = 'PICANOL'
  }

  return `${machine.name} (${machine.width}) ${processedType}`
}

/**
 *
 * @param id
 * @returns
 */
export const getWarpingMachineLabel = (id: string) => {
  return id === 'BENN_KM' ? 'BENN/KM' : 'MO/TS'
}

/**
 *
 * @param fabricName
 * @returns
 */
export const isCB = (fabricName: string) => {
  return ['(CB)', 'TB2012-', 'TB3012-', 'OEMB'].some((pattern) =>
    fabricName.includes(pattern),
  )
}

/**
 *
 * @param fabricName
 * @returns
 */
export const isHSM = (fabricName: string) => {
  return ['(H)', '(LLL)', '(L)'].some((pattern) => fabricName.includes(pattern))
}

/**
 *
 * @param fabricName
 * @returns
 */
export const isDoubleFabric = (fabricName: string) => {
  return ['(DBL)', '[DBL]'].some((pattern) => fabricName.includes(pattern))
}

/**
 *
 * @param fabricName
 * @returns
 */
export const isDayUsa = (fabricName: string) => {
  return ['RF7122-', 'RF7123'].some((pattern) => fabricName.includes(pattern))
}

/**
 *
 * @param fabricName
 * @param width
 * @returns
 */
export const normalizeFabricWidth = (fabricName: string, width: number) => {
  let normalizedWidth = ''
  if (isCB(fabricName) || isDayUsa(fabricName)) {
    normalizedWidth = `${(width / 25.4).toFixed(0)}"`
  } else if (isHSM(fabricName) || fabricName.includes('CPY-')) {
    normalizedWidth = `${width}mm`
  } else {
    normalizedWidth = `${width / 10}cm`
  }

  return normalizedWidth
}

/**
 *
 * @param fabricName
 * @param length
 * @returns
 */
export const normalizeFabricLength = (fabricName: string, length: number) => {
  let normalizedLength = ''
  if (isDayUsa(fabricName)) {
    normalizedLength = `${(length / 0.9144).toFixed(0)}y`
  } else {
    normalizedLength = `${length.toLocaleString('en-US')}m`
  }

  return normalizedLength
}

/**
 *
 * @param fabricConstruction
 * @returns
 */
export const getBeamWidthInch = (
  fabricConstruction: FabricConstructionWithRelation,
) => {
  const { fabricSpec } = fabricConstruction
  const spec = fabricConstruction.specSnapshot
    ? specSnapshotSchema.parse(fabricConstruction.specSnapshot)
    : null

  const effectiveFringe = spec?.fringe ?? fabricSpec.fringe ?? 0
  const effectiveReedNo = spec?.reedNo ?? fabricSpec.reedNo
  const effectiveReedWidth = spec?.reedWidth ?? fabricSpec.reedWidth

  if (effectiveFringe === 0) {
    return Number(fabricConstruction.beamWidth / 25.4).toFixed(2)
  }

  const fringeWidthValue = fringeWidth({
    fringe: effectiveFringe,
    reedNo: String(effectiveReedNo),
  })

  return Number(effectiveReedWidth + fringeWidthValue * 2 + 0.474 * 2).toFixed(
    2,
  )
}

/**
 *
 * @param construction
 * @param rollCount
 * @returns
 */
export const formatFabricSpec = (
  construction: FabricConstructionWithRelation,
  rollCount: number,
) => {
  const spec = construction.fabricSpec
  const effectiveRollCount = isDoubleFabric(spec.fabric.name)
    ? rollCount * 2
    : rollCount

  const width = normalizeFabricWidth(spec.fabric.name, spec.width)
  const length = normalizeFabricLength(spec.fabric.name, spec.length)

  return `${width} x ${length} x ${effectiveRollCount}R`
}

/**
 * Extracts the yarn Ne (English Cotton Count) from yarn name.
 * Format: [numerator]/[denominator]
 * @param yarnName - The name of the yarn.
 * @returns number or null
 */
export const getNeYarn = (yarnName: string): number | null => {
  const match =
    yarnName.match(/^(\d+)\/(\d+)/) ?? yarnName.match(/(\d+)\/(\d+)/)
  if (!match) return null

  const numerator = Number(match[1])
  const denominator = Number(match[2])

  if (numerator === 0) return null

  return numerator / denominator
}

/**
 * Extracts the inverted Ne from yarn name.
 * @param yarnName - The name of the yarn.
 * @returns number or null
 */
export const getInvertNeYarn = (yarnName: string): number | null => {
  const match = yarnName.match(/^(\d+)\/(\d+)/)
  if (!match) return null

  const numerator = Number(match[1])
  const denominator = Number(match[2])

  if (numerator === 0) return null

  return denominator / numerator
}

/**
 * Calculates the cone weight based on cone length and yarn name.
 * Formula: length / 2.2 / 840 / Ne / 0.9144
 * @param coneLength - The length of the cone.
 * @param yarnName - The name of the yarn.
 * @returns number
 */
export const getConeWeight = ({
  coneLength,
  yarnName,
}: {
  coneLength: number
  yarnName: string
}): number => {
  const ne =
    yarnName !== '150/1-48 PE MUTU GADING TEX' ? getNeYarn(yarnName) : 34.4
  if (!ne || !coneLength) return 0

  return Number(coneLength / 2.2 / 840 / ne / 0.9144)
}

/**
 * 
 * @param yarnName 
 * @returns 
 */
export const getDtexYarn = (yarnName: string) => {
  const ne = getNeYarn(yarnName)
  if (!ne) return 0
  return (590.54 / ne) * 10
}
