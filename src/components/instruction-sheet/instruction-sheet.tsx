import React from 'react'
import { X } from 'lucide-react'
import { InstructionHeader } from './instruction-header'
import {
  InstructionRow,
  InstructionSection,
  InstructionWrapper,
} from './instruction-parts'
import { InstructionWeavingReport } from './instruction-weaving-report'
import type {
  DocBeamingOptions,
  DocWarpingOptions,
  DocWeavingOptions,
  DocWeavingReportOptions,
  InstructionHeaderOptions,
  InstructionSheetData,
} from '@/types/InstructionSheet'
import type { ColorContent } from '@/types/ColorLayout'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { useColorLayout } from '@/features/color-layout/hooks/use-color-layout'
import { useColor, useColorMap } from '@/features/colors/hooks/use-color'
import { isInstructionOrder, resolve } from '@/lib/instruction-sheet'
import { colorInfo, isColorLayoutId } from '@/lib/color'
import {
  cn,
  formatFabricSpec,
  fringeWidth,
  getBeamWidthInch,
  isDoubleFabric,
} from '@/lib/utils'

import { specSnapshotSchema } from '@/types/FabricConstruction'

interface InstructionSheetOptions {
  header?: InstructionHeaderOptions
  warping?: DocWarpingOptions
  beaming?: DocBeamingOptions
  weaving?: DocWeavingOptions
  weavingReport?: DocWeavingReportOptions | false
}

// Main component
export const InstructionSheet = ({
  data,
  options = {},
}: {
  data: InstructionSheetData
  options?: InstructionSheetOptions
}) => {
  const isOrder = isInstructionOrder(data)
  const fabricConstruction = isOrder ? data.fabricConstruction : data
  const { fabricSpec } = fabricConstruction
  const specSnapshot = fabricConstruction.specSnapshot
    ? specSnapshotSchema.parse(fabricConstruction.specSnapshot)
    : null
  const isBennKm = fabricConstruction.warpingMachine.toLowerCase() === 'benn_km'
  const isMoTs = fabricConstruction.warpingMachine === 'MO_TS'

  const creelCount = fabricConstruction.creelCount ?? 1
  const originalRollCount = fabricConstruction.rollCount

  const instructionContent = React.useMemo(() => {
    if (!isOrder || !data.instructionContent) return null
    if (typeof data.instructionContent === 'string') {
      try {
        return JSON.parse(data.instructionContent)
      } catch (e) {
        console.error('Failed to parse instructionContent:', e)
        return null
      }
    }
    return data.instructionContent
  }, [isOrder, (data as InstructionOrderWithRelation).instructionContent])

  const entryRollCount = isOrder
    ? (instructionContent?.rollCount ?? originalRollCount)
    : originalRollCount

  let computedCutmarkValue =
    instructionContent?.cutmarkValue || fabricConstruction.cutmarkValue
  const hasParent = fabricConstruction.parentConstruction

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
    const newParts = parts.map((part: string) => {
      const testMatch = part.match(/^([\d,.]+)\s*m$/i)
      if (testMatch) {
        if (hasParent) return part
        // Single construction: ikut dibagi creelCount
        const val = Number(testMatch[1].replace(/,/g, ''))
        if (!isNaN(val)) {
          return `${Number((val / creelCount).toFixed(2)).toLocaleString('en-US')}m`
        }
      }

      // Roll chunk: ( 1,305m x 4 )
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
    computedCutmarkValue = newParts.join(' + ')
  }

  const colorParts = (fabricSpec.color ?? '-').split(' ')
  const colorId = colorParts[0]
  const colorDescription = colorParts.slice(1).join(' ')

  const colorLayoutId = isColorLayoutId(colorId) ? colorId : ''
  const { data: colorLayouts } = useColorLayout()
  const { data: colors } = useColor()
  const { colorMap } = useColorMap()

  const colorLayout = colorLayouts.find((l) => l.id === colorLayoutId)
  const colorLayoutContent = colorLayout?.colorContent as
    | ColorContent
    | undefined
  const colorName = colors?.find((c) => c.id === colorId)?.name ?? colorId

  const colorDisplay = () => {
    if (colorLayoutContent) {
      return colorInfo(colorLayoutContent, colorMap, true)
    }

    if (colorId === '-' || !colorId) {
      return '-'
    }

    return `${colorName}${colorDescription ? ` ${colorDescription}` : ''}`
  }

  const coneValue = () => {
    if (!isOrder || !instructionContent) return null

    const { coneCount } = fabricConstruction
    const cone = instructionContent.cone?.[0] ?? coneCount

    if (isMoTs && creelCount > 1) {
      return `${cone} cones x ${creelCount} creel`
    }

    if (isBennKm && instructionContent.cone?.length > 1) {
      return `${instructionContent.cone?.[0]} cones (section 1-${fabricConstruction.sectionCount - 1}) + ${instructionContent.cone?.[1]} cones (section ${fabricConstruction.sectionCount})`
    }

    return `${cone} cones`
  }

  const sectionLengthValue = () => {
    if (!isOrder || !instructionContent) return null
    const constructionLength = data.fabricConstruction.sectionLength
    const { sectionLength } = instructionContent
    if (sectionLength === 0) return '-'
    if (sectionLength == null)
      return `${constructionLength.toLocaleString('en-US')} m`
    return `${sectionLength.toLocaleString('en-US')} m`
  }

  const sectionCountValue = () => {
    if (!isOrder || !instructionContent) return null
    const section =
      instructionContent.sectionCount || data.fabricConstruction.sectionCount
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
    instructionContent.spareEnds !== 0
      ? instructionContent.spareEnds
      : fabricConstruction.spareEnds

  const totalEnds =
    specTotalEnds + spareEnds + (specFringe !== 0 ? (specFringe ?? 0) : 0)
  const totalEndsComputed = [
    specTotalEnds.toLocaleString('en-US'),
    fabricConstruction.spareEnds === 0 ? '' : ` + ${spareEnds}`,
    specFringe !== 0 ? `+ ${specFringe}` : null,
    totalEnds === specTotalEnds
      ? ' Helai'
      : `= ${totalEnds.toLocaleString('en-US')} Helai`,
  ]
    .filter(Boolean)
    .join(' ')

  const fringeWidthValue = fringeWidth({
    fringe: specFringe ?? 1,
    reedNo: specReedNo,
  })

  const beamWidthInch = getBeamWidthInch(fabricConstruction)

  // Warping
  const w = options.warping ?? {}
  const warpingRemarkPart = isOrder ? data.warpingRemark?.split('|') : []
  const plateRemark = warpingRemarkPart?.find((p) => p.startsWith('PIRINGAN'))
  const hasPlate = !!plateRemark

  const warpRows: Array<{
    key: string
    label: string
    labelJp: string
    opt: boolean | string | undefined
    noBorder?: boolean
    computed: React.ReactNode
  }> = [
    {
      key: 'warpDate',
      label: 'Tanggal/Bulan',
      labelJp: '（日/月）',
      opt: w.warpDate,
      computed: (
        <div className="flex">
          <div className="flex-3"></div>
        </div>
      ),
    },
    {
      key: 'coneCount',
      label: 'Jumlah Helai (Cones)',
      labelJp: '（立個数）',
      opt: w.coneCount,
      computed: `${coneValue()}`,
    },
    {
      key: 'warpYarn',
      label: 'Jenis Benang',
      labelJp: '（糸番手・ロット）',
      opt: w.warpYarn,
      computed: `${fabricSpec.warpYarn.name.replace(/\(VENDOR\)/, '')} Lot:`,
    },
    {
      key: 'twistingMachine',
      label: 'Jenis Mesin Twisting',
      labelJp: '（撚糸機）',
      opt: w.twistingMachine,
      computed: (
        <div className="flex">
          <div className="flex-3">
            {isOrder
              ? instructionContent?.twistMachine
                ? instructionContent.twistMachine
                : '-'
              : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'sectionCount',
      label: 'Jumlah Beam / Seksi',
      labelJp: '（取り本数・巻回数）',
      opt: w.sectionCount,
      computed: (
        <div className="flex">
          <div className="flex-3">{sectionCountValue()}</div>
        </div>
      ),
    },
    {
      key: 'sectionLength',
      label: 'Panjang Benang',
      labelJp: '（ワーピング長）',
      opt: w.sectionLength,
      computed: (
        <div className="flex">
          <div className="flex-3">{sectionLengthValue()}</div>
        </div>
      ),
    },
    {
      key: 'coneWeightLength',
      label: 'Berat dan Panjang / Cone',
      labelJp: '（糸全長）',
      opt: w.coneWeightLength,
      computed: (
        <div>
          {`${fabricConstruction.coneLength.toLocaleString('en-US')}`}m{' '}
          {isOrder ? `(${instructionContent?.coneWeight.toFixed(2)} Kg/C)` : ''}{' '}
          {isOrder && instructionContent?.coneSetting > 1
            ? `SETT: ${instructionContent?.coneSetting?.toLocaleString('en-US')} m`
            : ''}
        </div>
      ),
    },
    {
      key: 'color',
      label: 'Benang Warna yang Masuk',
      labelJp: '（色糸入れ方）',
      opt: w.color,
      computed: <>{colorDisplay()}</>,
    },
    {
      key: 'warpingNote',
      label: '',
      labelJp: '',
      opt: undefined,
      noBorder: true,
      computed: (
        <div className="text-center text-[20px] print:text-[22px] items-center align-middle font-bold print:font-black relative top-2 mt-3 print:mt-2">
          {warpingRemarkPart?.[1]}
        </div>
      ),
    },
  ]

  // Beaming
  const b = options.beaming ?? {}

  const beamRows: Array<{
    key: string
    label: string
    labelJp: string
    opt: boolean | string | undefined
    noBorder?: boolean
    computed: React.ReactNode
  }> = [
    {
      key: 'beamDate',
      label: 'Tanggal/Bulan',
      labelJp: '（日/月）',
      opt: b.beamDate,
      computed: '',
    },
    {
      key: 'beamWidth',
      label: 'Lebar Beam',
      labelJp: '（整経幅）',
      opt: b.beamWidth,
      computed: `${Number(beamWidthInch)}" (${fabricConstruction.beamWidth.toLocaleString('en-Us')} mm)`,
    },
    {
      key: 'cutmarkValue',
      label: 'Cut Mark',
      labelJp: '（カットマーク）',
      opt: b.cutmarkValue,
      computed: <div>{computedCutmarkValue}</div>,
    },
    {
      key: 'beamNo',
      label: 'Nomor Beam',
      labelJp: '（ビーム番号）',
      opt: b.beamNo,
      computed: '',
    },
    {
      key: 'beamingNote',
      label: '',
      labelJp: '',
      opt: undefined,
      noBorder: true,
      computed: (
        <div className="text-center text-[20px] print:text-[22px] items-center align-middle font-bold print:font-black mt-2 relative top-2 print:top-2">
          {isOrder && data.beamingRemark}
        </div>
      ),
    },
  ]

  // Weaving
  const wv = options.weaving ?? {}

  const weavRows: Array<{
    key: string
    label: string
    labelJp: string
    opt: boolean | string | number | undefined
    computed: React.ReactNode
  }> = [
    {
      key: 'weavDate',
      label: 'Tanggal/Bulan',
      labelJp: '（日/月）',
      opt: wv.weavDate,
      computed: '',
    },
    {
      key: 'fabricName',
      label: 'Kode Kain',
      labelJp: '（品名）',
      opt: wv.fabricName,
      computed: (
        <div className="font-extrabold">
          {fabricSpec.fabric.name.replace('(PICANOL)', '')} (
          {fabricSpec.fabric.name === 'GUIDE FABRIC 3800'
            ? `${entryRollCount}R`
            : formatFabricSpec(fabricConstruction, entryRollCount)}
          )
        </div>
      ),
    },
    {
      key: 'totalEnds',
      label: 'Jumlah Helai Lusi',
      labelJp: '（経糸総本数）',
      opt: wv.totalEnds,
      computed: totalEndsComputed,
    },
    {
      key: 'reedWidth',
      label: 'Lebar Sisir',
      labelJp: '（オサ入れ幅）',
      opt: wv.reedWidth,
      computed:
        specFringe === 0
          ? `${specReedWidth}'' (${Number(fabricConstruction.beamWidth).toLocaleString('en-Us')} mm)`
          : `${specReedWidth}'' (${Number(Math.floor(specReedWidth * 25.4)).toLocaleString('en-Us')} mm) Total ${beamWidthInch}''`,
    },
    {
      key: 'reedNo',
      label: 'Nomor Sisir',
      labelJp: '（オサ番手）',
      opt: wv.reedNo,
      computed: `#${specReedNo}`,
    },
    {
      key: 'pick',
      label: 'Jumlah Helai Pakan / inch',
      labelJp: '（緯糸密度）',
      opt: wv.pick,
      computed: String(specPickPerInch),
    },
    {
      key: 'beamNo',
      label: 'Nomor Beam',
      labelJp: '（ビーム番号）',
      opt: wv.beamNo,
      computed: '',
    },
    {
      key: 'warpYarn',
      label: 'Lusi',
      labelJp: '（経糸）',
      opt: wv.warpYarn,
      computed: `${fabricSpec.warpYarn.name.replace(/\(VENDOR\)/, '')} Lot:`,
    },
    {
      key: 'weftYarn',
      label: 'Pakan',
      labelJp: '（緯糸）',
      opt: wv.weftYarn,
      computed: fabricSpec.weftYarn.name,
    },
  ]

  const visibleWarpRows = warpRows.filter(
    (r) => resolve(r.opt, r.computed).show,
  )
  const visibleBeamRows = beamRows.filter(
    (r) => resolve(r.opt, r.computed).show,
  )
  const visibleWeavRows = weavRows.filter(
    (r) => resolve(r.opt, r.computed).show,
  )

  return (
    <InstructionWrapper className="print:text-black">
      {/* Header */}
      {options.header !== false && (
        <InstructionHeader
          data={data}
          options={
            options.header && typeof options.header === 'object'
              ? options.header
              : {}
          }
        />
      )}

      {/* Warping */}
      {visibleWarpRows.length > 0 && (
        <InstructionSection
          label="Warping"
          labelJp="ワーピング"
          remark={hasPlate ? plateRemark : undefined}
          className="mt-5 print:mt-5"
        >
          {visibleWarpRows.map((r) => {
            const { value } = resolve(r.opt, r.computed)
            return (
              <InstructionRow
                key={r.key}
                label={r.label}
                labelJp={r.labelJp}
                value={value}
                noBorder={r.noBorder}
              />
            )
          })}
        </InstructionSection>
      )}

      {/* Beaming */}
      {visibleBeamRows.length > 0 && (
        <InstructionSection
          label="Beaming"
          labelJp="ビーミング"
          className={cn(
            (isOrder && data.warpingRemark === '') ||
              (isOrder && data.warpingRemark === null) ||
              !!hasPlate
              ? 'mt-5 print:mt-5'
              : 'mt-0',
          )}
        >
          {visibleBeamRows.map((r) => {
            const { value } = resolve(r.opt, r.computed)
            return (
              <InstructionRow
                key={r.key}
                label={r.label}
                labelJp={r.labelJp}
                value={value}
                noBorder={r.noBorder}
              />
            )
          })}
        </InstructionSection>
      )}

      {/* Weaving */}
      {visibleWeavRows.length > 0 && (
        <InstructionSection
          label="Weaving"
          labelJp="織布"
          className={cn(
            (isOrder && data.beamingRemark === '') ||
              (isOrder && data.beamingRemark === null)
              ? 'mt-5 print:mt-5'
              : '',
          )}
        >
          {visibleWeavRows.map((r) => {
            const { value } = resolve(r.opt, r.computed)
            return (
              <InstructionRow
                key={r.key}
                label={r.label}
                labelJp={r.labelJp}
                value={value}
              />
            )
          })}
        </InstructionSection>
      )}
      {/* Laporan Weaving */}
      {options.weavingReport !== false && (
        <InstructionWeavingReport
          rollCount={entryRollCount}
          cutmarkValue={computedCutmarkValue}
          cutmarkPerRoll={specCutmarkPerRoll}
          options={
            options.weavingReport && typeof options.weavingReport === 'object'
              ? options.weavingReport
              : {}
          }
          isDoubleFabric={isDoubleFabric(fabricSpec.fabric.name)}
        >
          {fabricSpec.fringe !== 0 && (
            <>
              <div className="flex items-center justify-center space-x-5 text-[12px] print:text-[15px] text-center print:mt-5">
                <div className="flex flex-col space-y-1 w-15">
                  <div>{(specFringe ?? 2) / 2} h</div>
                  <div className="border" />
                  <div>{fringeWidthValue}"</div>
                </div>

                <div>
                  <X className="w-4 print:w-7 h-4 print:h-7" />
                </div>

                <div className="flex flex-col space-y-1 w-1/4">
                  <div>{specTotalEnds.toLocaleString('en-US')} helai</div>
                  <div className="border" />
                  <div>{specReedWidth}"</div>
                </div>

                <div>
                  <X className="w-4 print:w-7 h-4 print:h-7" />
                </div>

                <div className="flex flex-col space-y-1 w-15">
                  <div>{(specFringe ?? 2) / 2} h</div>
                  <div className="border" />
                  <div>{fringeWidthValue}"</div>
                </div>
              </div>

              <div className="flex items-center justify-center space-x-30 print:space-x-34 mt-2.5 text-[12px] print:text-[15px] text-center">
                <div>0.474"</div>
                <div>0.474"</div>
              </div>

              <div className="flex items-center justify-center mt-10 print:mt-8">
                Total {beamWidthInch}"
              </div>
            </>
          )}

          {isDoubleFabric(fabricSpec.fabric.name) && (
            <>
              <div className="flex items-center justify-center space-x-15 print:space-x-20 text-[12px] print:text-[15px] text-center print:mt-0.5">
                <div className="flex flex-col space-y-1 w-20">
                  <div>{(specTotalEnds / 2).toLocaleString('en-US')} helai</div>
                  <div className="border" />
                  <div>{((specReedWidth - 0.31) / 2).toFixed(2)}"</div>
                </div>

                <div className="flex flex-col space-y-1 w-20">
                  <div>{(specTotalEnds / 2).toLocaleString('en-US')} helai</div>
                  <div className="border" />
                  <div>{((specReedWidth - 0.31) / 2).toFixed(2)}"</div>
                </div>
              </div>

              <div className="flex items-center justify-center mt-3">0.31"</div>

              <div className="flex items-center justify-center mt-9 print:mt-7">
                Total {beamWidthInch}"
              </div>
            </>
          )}
        </InstructionWeavingReport>
      )}
      <div
        className={cn(
          'flex items-center justify-center text-[13px] pt-2 h-7 uppercase',
          'print:w-full print:text-center print:text-[16px]',
        )}
      >
        Jarak Antara Benang Warna
      </div>
      <div
        className={cn(
          'border-b-3 h-7',
          'print:w-full print:border-b-2 print:h-10',
        )}
      />
      <div className="mt-7 print:mt-10 text-[13px] print:text-[18px]">
        <div>Total Sambungan Yang Terdata di Warping/Beaming:</div>
        <div className="grid grid-cols-[1fr_10rem_10rem_10rem_10rem] print:grid-cols-[18rem_10rem_10rem_10rem_10rem]">
          <div>
            <div>Tape Merah (Sambungan Assembling)</div>
            <div>Tape Kuning (Sambungan Twisting)</div>
            <div>Deffect (Sambungan Warping)</div>
            <div>Deffect (Sambungan Beaming)</div>
          </div>

          <div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>: C1 = </div>
            ))}
          </div>

          <div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>C2 = </div>
            ))}
          </div>

          <div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>C3 = </div>
            ))}
          </div>

          <div>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>C4 = </div>
            ))}
          </div>
        </div>
      </div>
    </InstructionWrapper>
  )
}
