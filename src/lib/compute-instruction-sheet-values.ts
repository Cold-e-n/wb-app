import { format } from 'date-fns'
import { enUS } from 'date-fns/locale'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import type { ColorContent } from '@/types/ColorLayout'
import { buildRollLabels } from '@/lib/instruction-sheet'
import { colorInfo } from '@/lib/color'
import {
  fringeWidth,
  getWeavingMachineLabel,
  isDoubleFabric,
  normalizeFabricWidth,
} from '@/lib/utils'

export function computeInstructionSheetValues(
  order: InstructionOrderWithRelation,
  colorLayouts: Array<{ id: string; colorContent: unknown }>,
  colors: Array<{ id: string; name: string }>,
): Record<string, string> {
  const fc = order.fabricConstruction
  const fabricSpec = fc.fabricSpec
  const isBennKm = fc.warpingMachine === 'BENN_KM'
  const isMoTs = fc.warpingMachine === 'MO_TS'
  const creelCount = fc.creelCount ?? 1
  const originalRollCount = fc.rollCount

  const instructionContent =
    typeof order.instructionContent === 'string'
      ? JSON.parse(order.instructionContent)
      : (order.instructionContent as Record<string, any> | null)

  const entryRollCount = instructionContent?.rollCount ?? originalRollCount

  // ─── Redistribusi cutmark per creel — persis baris 76-110 instruction-sheet.tsx ───
  let computedCutmarkValue = instructionContent?.cutmarkValue || fc.cutmarkValue
  const hasParent = !!(fc as any).parentConstruction

  if (
    !instructionContent?.cutmarkValue &&
    isMoTs &&
    creelCount > 1 &&
    computedCutmarkValue
  ) {
    const parts = (computedCutmarkValue as string)
      .split('+')
      .map((p: string) => p.trim())
      .filter(Boolean)

    computedCutmarkValue = parts
      .map((part: string) => {
        const testMatch = part.match(/^([\d,.]+)\s*m$/i)
        if (testMatch) {
          if (hasParent) return part
          const val = Number(testMatch[1].replace(/,/g, ''))
          if (!isNaN(val)) {
            return `${Number((val / creelCount).toFixed(2)).toLocaleString('en-US')}m`
          }
        }

        const chunkMatch = part.match(/^\(\s*([\d,.]+)\s*m\s*x\s*(\d+)\s*\)$/i)
        if (chunkMatch) {
          const lengthStr = chunkMatch[1]
          const count = Number(chunkMatch[2])
          const newCount =
            originalRollCount > 0
              ? Math.round(count * (entryRollCount / originalRollCount))
              : count
          return `( ${lengthStr}m x ${newCount || 1} )`
        }

        return part
      })
      .join(' + ')
  }

  const coneValue = () => {
    const cone = instructionContent?.cone?.[0] ?? fc.coneCount
    if (isMoTs && creelCount > 1) return `${cone} cones x ${creelCount} creel`
    if (isBennKm && instructionContent?.cone?.length > 1) {
      return `${instructionContent.cone[0]} cones (section 1-${fc.sectionCount - 1}) + ${instructionContent.cone[1]} cones (section ${fc.sectionCount})`
    }
    return `${cone} cones`
  }

  const sectionLengthValue = () => {
    const sectionLength = instructionContent?.sectionLength
    if (sectionLength === 0) return '-'
    if (sectionLength == null)
      return `${fc.sectionLength.toLocaleString('en-US')} m`
    return `${sectionLength.toLocaleString('en-US')} m`
  }

  const sectionCountValue = () => {
    const section = instructionContent?.sectionCount || fc.sectionCount
    const sectionUnit = isBennKm ? 'section' : 'beam'
    if (isMoTs && creelCount > 1) {
      return `${section} ${sectionUnit} x ${creelCount} creel = ${section * creelCount} ${sectionUnit}`
    }
    return `${section} ${sectionUnit}`
  }

  const spareEnds =
    instructionContent?.spareEnds !== 0
      ? instructionContent?.spareEnds
      : fc.spareEnds
  const totalEnds =
    fabricSpec.totalEnds +
    spareEnds +
    (fabricSpec.fringe !== 0 ? (fabricSpec.fringe ?? 0) : 0)

  const totalEndsComputed = [
    fabricSpec.totalEnds.toLocaleString('en-US'),
    fc.spareEnds === 0 ? '' : ` + ${spareEnds}`,
    fabricSpec.fringe !== 0 ? ` + ${fabricSpec.fringe}` : '',
    totalEnds === fabricSpec.totalEnds
      ? ' helai'
      : ` = ${totalEnds.toLocaleString('en-US')} helai`,
  ]
    .filter(Boolean)
    .join('')

  const fringeWidthValue =
    fabricSpec.fringe !== 0
      ? fringeWidth({
          fringe: fabricSpec.fringe ?? 1,
          reedNo: fabricSpec.reedNo,
        })
      : 0

  const beamWidthInch =
    fabricSpec.fringe !== 0
      ? Number(
          Number(fabricSpec.reedWidth) + fringeWidthValue * 2 + 0.474 * 2,
        ).toFixed(2)
      : Number(fc.beamWidth / 25.4).toFixed(2)

  const warpingRemarkPart = order.warpingRemark?.split('|') ?? []
  const plateRemark = warpingRemarkPart.find((p) => p.startsWith('PIRINGAN'))

  const headerRemarkParts = order.headerRemark?.split('|') ?? []
  const pickUpPart = headerRemarkParts.find((p) => p.startsWith('NAIK'))

  // REVISED parsing (headerRemarkParts may contain 'REVISED:some note')
  const revisedPart = headerRemarkParts.find((p) => p.startsWith('REVISED'))
  const hasRevised = !!revisedPart
  const [, revisedNote] = revisedPart?.split(':') ?? []

  // colorDisplay — port langsung dari instruction-sheet.tsx
  const colorParts = (fabricSpec.color ?? '-').split(' ')
  const colorId = colorParts[0]
  const colorDescription = colorParts.slice(1).join(' ')
  const colorMap = new Map(colors.map((c) => [c.id, c.name]))
  const colorLayout = colorLayouts.find((l) => l.id === colorId)
  const colorLayoutContent = colorLayout?.colorContent as
    | ColorContent
    | undefined
  const colorName = colorMap.get(colorId) ?? colorId
  const colorDisplayText = colorLayoutContent
    ? colorInfo(colorLayoutContent, colorMap, true)
    : colorId === '-' || !colorId
      ? '-'
      : `${colorName}${colorDescription ? ` ${colorDescription}` : ''}`

  const rollLabels = buildRollLabels({
    cutmarkValue: computedCutmarkValue,
    cutmarkPerRoll: fabricSpec.cutmarkPerRoll,
    rollCount: entryRollCount,
    isDoubleFabric: isDoubleFabric(fabricSpec.fabric.name),
  })

  // Fix: pakai 'x' huruf kecil (konsisten sama CUTMARK_VALUE), bukan '×'.
  // Fix: nama fabric yang udah diakhiri ']' atau ')' (mis. "...[Soaping]",
  // "...(DBL)") gak butuh spasi tambahan sebelum "(WIDTH x LENGTH x ROLL)".
  const fabricNameBase = fabricSpec.fabric.name.replace('(PICANOL)', '')
  const fabricNameSeparator = /[)\]]$/.test(fabricNameBase) ? '' : ' '
  const displayRollCount = !isDoubleFabric(fabricSpec.fabric.name)
    ? entryRollCount
    : entryRollCount * 2

  // ─── Laporan Weaving: baris pinggiran/fringe (37-41) — port dari
  // instruction-sheet.tsx baris 579-648. Sel-sel ini dipakai gantian:
  // baris 38-39 buat fringe (fabricSpec.fringe !== 0), baris 37-39 buat
  // DBL/[DBL] (isDoubleFabric). Kedua skenario ini eksklusif satu sama
  // lain (posisi sel sama, isi beda tergantung skenario), makanya nama
  // token-nya positional (WR_ROWxx_KOLOM) bukan berdasar makna bisnis.
  let wrRow37C = ''
  let wrRow37E = ''
  let wrRow38C = ''
  let wrRow38D = ''
  let wrRow38E = ''
  let wrRow39C = ''
  let wrRow39D = ''
  let wrRow39E = ''
  let wrRow41D = ''

  if (isDoubleFabric(fabricSpec.fabric.name)) {
    const halfEnds = `${(fabricSpec.totalEnds / 2).toLocaleString('en-US')} helai`
    const halfWidth = `${((fabricSpec.reedWidth - 0.31) / 2).toFixed(2)}"`
    wrRow37C = halfEnds
    wrRow37E = halfEnds
    wrRow38C = halfWidth
    wrRow38E = halfWidth
    wrRow39D = '0.31"'
    wrRow41D = `Total ${beamWidthInch}"`
  } else if (fabricSpec.fringe !== 0) {
    const fringeHelai = `${(fabricSpec.fringe ?? 2) / 2} h`
    wrRow38C = fringeHelai
    wrRow38D = `${fabricSpec.totalEnds.toLocaleString('en-US')} helai`
    wrRow38E = fringeHelai
    wrRow39C = `${fringeWidthValue}"`
    wrRow39D = `${fabricSpec.reedWidth}"`
    wrRow39E = `${fringeWidthValue}"`
    wrRow41D = `Total ${beamWidthInch}"`
  }

  // ─── Flat map token -> value, alamat cell persis dari 28-Jul-2026.xlsx
  // (worksheet 'Form', blok A1:E51). Nama token ini yang ditulis di
  // instruction-block-template.xlsx, dibungkus {{ }}. ───
  const values: Record<string, string> = {
    PICKUP_LABEL: pickUpPart ?? '',
    // Revised / revision note — A1: catatan revisi, B2: stempel "REVISED"
    REVISED_NOTE: (revisedNote ?? '').trim(),
    REVISED_LABEL: hasRevised ? 'REVISED' : '',
    HAS_REVISED: hasRevised ? 'REVISED' : '',
    REVISED: hasRevised ? 'REVISED' : '',
    WB_NO: `WB - ${order.wbNo}`,
    INSTRUCTION_DATE: order.instructionDate
      ? format(new Date(order.instructionDate), 'dd-MMM-yy', { locale: enUS })
      : '-',
    WEAVING_MACHINE: `#${getWeavingMachineLabel(order.weavingMachine)}`,
    WARPING_MACHINE: isBennKm ? 'BENN/KARL' : 'MO/TSUDAKOMA',
    PLATE_REMARK: plateRemark ?? '',

    // Warping
    CONE_COUNT: coneValue(),
    WARP_YARN: `${fabricSpec.warpYarn.name.replace(/\(VENDOR\)/, '')} Lot:`,
    TWIST_MACHINE: instructionContent?.twistMachine ?? '-',
    SECTION_COUNT: sectionCountValue(),
    SECTION_LENGTH: sectionLengthValue(),
    CONE_WEIGHT_LENGTH: `${fc.coneLength.toLocaleString('en-US')}m (${instructionContent?.coneWeight?.toFixed(2)} Kg/C)${
      instructionContent?.coneSetting > 1
        ? ` SETT: ${instructionContent.coneSetting.toLocaleString('en-US')} m`
        : ''
    }`,
    COLOR_DISPLAY: colorDisplayText,
    WARPING_REMARK: warpingRemarkPart[1] ?? '',

    // Beaming
    BEAM_WIDTH: `${Number(beamWidthInch)}'' (${fc.beamWidth.toLocaleString('en-US')} mm)`,
    CUTMARK_VALUE: computedCutmarkValue ?? '',
    BEAMING_REMARK: order.beamingRemark ?? '',

    // Weaving
    FABRIC_NAME: `${fabricNameBase}${fabricNameSeparator}(${normalizeFabricWidth(fabricSpec.fabric.name, fabricSpec.width)} x ${fabricSpec.length.toLocaleString('en-US')}m x ${displayRollCount}R)`,
    TOTAL_ENDS: totalEndsComputed,
    REED_WIDTH:
      fabricSpec.fringe === 0
        ? `${fabricSpec.reedWidth}'' (${fc.beamWidth.toLocaleString('en-US')} mm)`
        : `${fabricSpec.reedWidth}'' (${Math.floor(fabricSpec.reedWidth * 25.4).toLocaleString('en-US')} mm) Total ${beamWidthInch}''`,
    REED_NO: `#${fabricSpec.reedNo}`,
    PICK: String(fabricSpec.pickPerInch),
    WEFT_YARN: fabricSpec.weftYarn.name,

    // Laporan Weaving — fringe / DBL
    WR_ROW37_C: wrRow37C,
    WR_ROW37_E: wrRow37E,
    WR_ROW38_C: wrRow38C,
    WR_ROW38_D: wrRow38D,
    WR_ROW38_E: wrRow38E,
    WR_ROW39_C: wrRow39C,
    WR_ROW39_D: wrRow39D,
    WR_ROW39_E: wrRow39E,
    WR_ROW41_D: wrRow41D,
  }

  // Laporan Weaving — ROLL_LABEL_1..8 (digabung sama nomor bulat ①..⑧ di template)
  for (let i = 0; i < 8; i++) {
    values[`ROLL_LABEL_${i + 1}`] = rollLabels[i] ?? ''
  }

  return values
}
