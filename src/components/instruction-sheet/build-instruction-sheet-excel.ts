import type ExcelJS from 'exceljs'
import type { ColorContent } from '@/types/ColorLayout'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { buildRollLabels } from '@/lib/instruction-sheet'
import { colorInfo } from '@/lib/color'
import { fringeWidth, isDoubleFabric, normalizeFabricWidth } from '@/lib/utils'
import { specSnapshotSchema } from '@/types/FabricConstruction'

type RowDef = {
  label: string
  labelJp: string
  value: string
  noBorder?: boolean
}

function addSectionHeader(
  sheet: ExcelJS.Worksheet,
  row: number,
  label: string,
  labelJp: string,
  remark?: string,
) {
  sheet.getCell(`A${row}`).value = `(${label})`
  sheet.getCell(`B${row}`).value = `[ ${labelJp} ]`
  sheet.mergeCells(`C${row}:F${row}`)
  const remarkCell = sheet.getCell(`C${row}`)
  remarkCell.value = remark ?? ''
  remarkCell.font = { bold: true }
  for (const col of ['A', 'B', 'C']) {
    sheet.getCell(`${col}${row}`).border = { bottom: { style: 'thin' } }
  }
}

function addInfoRow(sheet: ExcelJS.Worksheet, row: number, def: RowDef) {
  sheet.getCell(`A${row}`).value = def.label
  sheet.getCell(`B${row}`).value = def.labelJp
  sheet.mergeCells(`C${row}:F${row}`)
  sheet.getCell(`C${row}`).value = def.value
  sheet.getCell(`A${row}`).alignment = { wrapText: true, vertical: 'middle' }
  sheet.getCell(`B${row}`).alignment = { wrapText: true, vertical: 'middle' }

  if (!def.noBorder) {
    for (const col of ['A', 'B', 'C']) {
      sheet.getCell(`${col}${row}`).border = {
        bottom: { style: 'thin' },
        right: col !== 'C' ? { style: 'thin' } : undefined,
      }
    }
  }
}

function addBigNote(sheet: ExcelJS.Worksheet, row: number, text: string) {
  sheet.mergeCells(`A${row}:F${row}`)
  const cell = sheet.getCell(`A${row}`)
  cell.value = text
  cell.font = { bold: true, size: 14 }
  cell.alignment = { horizontal: 'center' }
}

/**
 * Port dari instruction-sheet.tsx — asumsi selalu isOrder=true (dipakai
 * khusus buat export dari tabel instructions-order, bukan preview
 * fabric-construction standalone).
 *
 * `colorLayouts`/`colors` di-passing dari luar (hasil query Prisma di route),
 * karena versi asli pakai React Query hooks yang gak jalan di server.
 */
export function buildInstructionSheet(
  sheet: ExcelJS.Worksheet,
  order: InstructionOrderWithRelation,
  colorLayouts: Array<{ id: string; colorContent: unknown }>,
  colors: Array<{ id: string; name: string }>,
) {
  const fc = order.fabricConstruction
  const fabricSpec = fc.fabricSpec
  const specSnapshot = fc.specSnapshot
    ? specSnapshotSchema.parse(fc.specSnapshot)
    : null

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

  // ─── coneValue / sectionLengthValue / sectionCountValue — port langsung ───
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

  const specCutmarkPerRoll =
    specSnapshot?.cutmarkPerRoll ?? fabricSpec.cutmarkPerRoll
  const specTotalEnds = specSnapshot?.totalEnds ?? fabricSpec.totalEnds
  const specReedWidth = specSnapshot?.reedWidth ?? Number(fabricSpec.reedWidth)
  const specReedNo = specSnapshot?.reedNo ?? fabricSpec.reedNo
  const specFringe = specSnapshot?.fringe ?? fabricSpec.fringe
  const specPickPerInch = specSnapshot?.pickPerInch ?? fabricSpec.pickPerInch

  const spareEnds =
    instructionContent?.spareEnds !== 0
      ? instructionContent?.spareEnds
      : fc.spareEnds
  const totalEnds =
    specTotalEnds + spareEnds + (specFringe !== 0 ? (specFringe ?? 0) : 0)
  const totalEndsComputed = [
    specTotalEnds.toLocaleString('en-US'),
    fc.spareEnds === 0 ? '' : ` + ${spareEnds}`,
    specFringe !== 0 ? `+ ${specFringe}` : null,
    totalEnds === specTotalEnds
      ? ' Helai'
      : `= ${totalEnds.toLocaleString('en-US')} Helai`,
  ]
    .filter(Boolean)
    .join(' ')

  const beamWidthInch =
    specFringe !== 0
      ? Number(
          specReedWidth +
            fringeWidth({ fringe: specFringe ?? 1, reedNo: specReedNo }) * 2 +
            0.474 * 2,
        ).toFixed(2)
      : Number(fc.beamWidth / 25.4).toFixed(2)

  const warpingRemarkPart = order.warpingRemark?.split('|') ?? []
  const plateRemark = warpingRemarkPart.find((p) => p.startsWith('PIRINGAN'))

  // ─── colorDisplay — port langsung dari instruction-sheet.tsx ───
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

  // ─── Mulai nulis ke sheet ───────────────────────────────────────────────
  sheet.columns = [
    { width: 26 },
    { width: 20 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
    { width: 12 },
  ]

  let row = 1

  sheet.mergeCells(`A${row}:F${row}`)
  sheet.getCell(`A${row}`).value = 'F.PR.1'
  sheet.getCell(`A${row}`).alignment = { horizontal: 'right' }
  row += 2

  addInfoRow(sheet, row++, {
    label: 'Instruksi No.',
    labelJp: '（整経指示番号）',
    value: `WB - ${order.wbNo}`,
  })
  addInfoRow(sheet, row++, {
    label: 'Tanggal/Bulan Instruksi',
    labelJp: '（指図月日）',
    value: order.instructionDate
      ? new Date(order.instructionDate).toLocaleDateString('en-GB')
      : '-',
  })
  addInfoRow(sheet, row++, {
    label: 'Weaving Mesin No.',
    labelJp: '（織機番号）',
    value: `#${order.weavingMachine.name}`,
  })
  addInfoRow(sheet, row++, {
    label: 'Warping/Beaming Mesin',
    labelJp: '',
    value: isBennKm ? 'BENN/KARL' : 'MO/TSUDAKOMA',
  })
  row += 1

  // ─── Warping ───
  addSectionHeader(sheet, row++, 'Warping', 'ワーピング', plateRemark)
  addInfoRow(sheet, row++, {
    label: 'Tanggal/Bulan',
    labelJp: '（日/月）',
    value: '',
  })
  addInfoRow(sheet, row++, {
    label: 'Jumlah Helai (Cones)',
    labelJp: '（立個数）',
    value: coneValue(),
  })
  addInfoRow(sheet, row++, {
    label: 'Jenis Benang',
    labelJp: '（糸番手・ロット）',
    value: `${fabricSpec.warpYarn.name.replace(/\(VENDOR\)/, '')} Lot:`,
  })
  addInfoRow(sheet, row++, {
    label: 'Jenis Mesin Twisting',
    labelJp: '（撚糸機）',
    value: instructionContent?.twistMachine ?? '-',
  })
  addInfoRow(sheet, row++, {
    label: 'Jumlah Beam / Seksi',
    labelJp: '（取り本数・巻回数）',
    value: sectionCountValue(),
  })
  addInfoRow(sheet, row++, {
    label: 'Panjang Benang',
    labelJp: '（ワーピング長）',
    value: sectionLengthValue(),
  })
  addInfoRow(sheet, row++, {
    label: 'Berat dan Panjang / Cone',
    labelJp: '（糸全長）',
    value: `${fc.coneLength.toLocaleString('en-US')}m (${instructionContent?.coneWeight?.toFixed(2)} Kg/C)${
      instructionContent?.coneSetting > 1
        ? ` SETT: ${instructionContent.coneSetting.toLocaleString('en-US')} m`
        : ''
    }`,
  })
  addInfoRow(sheet, row++, {
    label: 'Benang Warna yang Masuk',
    labelJp: '（色糸入れ方）',
    value: colorDisplayText,
  })
  if (warpingRemarkPart[1]) {
    addBigNote(sheet, row++, warpingRemarkPart[1])
  }
  row += 1

  // ─── Beaming ───
  addSectionHeader(sheet, row++, 'Beaming', 'ビーミング')
  addInfoRow(sheet, row++, {
    label: 'Tanggal/Bulan',
    labelJp: '（日/月）',
    value: '',
  })
  addInfoRow(sheet, row++, {
    label: 'Lebar Beam',
    labelJp: '（整経幅）',
    value: `${Number(beamWidthInch)}'' (${fc.beamWidth.toLocaleString('en-US')} mm)`,
  })
  addInfoRow(sheet, row++, {
    label: 'Cut Mark',
    labelJp: '（カットマーク）',
    value: computedCutmarkValue ?? '',
  })
  addInfoRow(sheet, row++, {
    label: 'Nomor Beam',
    labelJp: '（ビーム番号）',
    value: '',
  })
  if (order.beamingRemark) {
    addBigNote(sheet, row++, order.beamingRemark)
  }
  row += 1

  // ─── Weaving ───
  addSectionHeader(sheet, row++, 'Weaving', '織布')
  addInfoRow(sheet, row++, {
    label: 'Tanggal/Bulan',
    labelJp: '（日/月）',
    value: '',
  })
  addInfoRow(sheet, row++, {
    label: 'Kode Kain',
    labelJp: '（品名）',
    value: `${fabricSpec.fabric.name.replace('(PICANOL)', '')} (${normalizeFabricWidth(fabricSpec.fabric.name, fabricSpec.width)} × ${fabricSpec.length.toLocaleString('en-US')}m × ${
      !isDoubleFabric(fabricSpec.fabric.name)
        ? entryRollCount
        : entryRollCount * 2
    }R)`,
  })
  addInfoRow(sheet, row++, {
    label: 'Jumlah Helai Lusi',
    labelJp: '（経糸総本数）',
    value: totalEndsComputed,
  })
  addInfoRow(sheet, row++, {
    label: 'Lebar Sisir',
    labelJp: '（オサ入れ幅）',
    value:
      specFringe === 0
        ? `${specReedWidth}'' (${fc.beamWidth.toLocaleString('en-US')} mm)`
        : `${specReedWidth}'' (${Math.floor(specReedWidth * 25.4).toLocaleString('en-US')} mm) Total ${beamWidthInch}''`,
  })
  addInfoRow(sheet, row++, {
    label: 'Nomor Sisir',
    labelJp: '（オサ番手）',
    value: `#${specReedNo}`,
  })
  addInfoRow(sheet, row++, {
    label: 'Jumlah Helai Pakan / inch',
    labelJp: '（緯糸密度）',
    value: String(specPickPerInch),
  })
  addInfoRow(sheet, row++, {
    label: 'Nomor Beam',
    labelJp: '（ビーム番号）',
    value: '',
  })
  addInfoRow(sheet, row++, {
    label: 'Lusi',
    labelJp: '（経糸）',
    value: `${fabricSpec.warpYarn.name.replace(/\(VENDOR\)/, '')} Lot:`,
  })
  addInfoRow(sheet, row++, {
    label: 'Pakan',
    labelJp: '（緯糸）',
    value: fabricSpec.weftYarn.name,
  })
  row += 1

  // ─── Laporan Weaving — 8 baris nomor + remark ───
  const rollLabels = buildRollLabels({
    cutmarkValue: computedCutmarkValue,
    cutmarkPerRoll: specCutmarkPerRoll,
    rollCount: entryRollCount,
    isDoubleFabric: isDoubleFabric(fabricSpec.fabric.name),
  })

  sheet.getCell(`A${row}`).value = 'Laporan Weaving (織機記入)'
  sheet.getCell(`A${row}`).font = { bold: true }
  row++

  for (let i = 0; i < 8; i++) {
    sheet.getCell(`A${row}`).value = i + 1
    sheet.mergeCells(`B${row}:F${row}`)
    sheet.getCell(`B${row}`).value = rollLabels[i] ?? ''
    row++
  }
  row += 1

  // ─── Footer: Total Sambungan C1-C4 ───
  sheet.getCell(`A${row}`).value =
    'Total Sambungan Yang Terdata di Warping/Beaming:'
  sheet.getCell(`A${row}`).font = { bold: true }
  row++

  const sambunganLabels = [
    'Tape Merah (Sambungan Assembling)',
    'Tape Kuning (Sambungan Twisting)',
    'Deffect (Sambungan Warping)',
    'Deffect (Sambungan Beaming)',
  ]

  for (const label of sambunganLabels) {
    sheet.getCell(`A${row}`).value = label
    sheet.getCell(`C${row}`).value = 'C1 ='
    sheet.getCell(`D${row}`).value = 'C2 ='
    sheet.getCell(`E${row}`).value = 'C3 ='
    sheet.getCell(`F${row}`).value = 'C4 ='
    row++
  }
}
