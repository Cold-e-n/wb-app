import {
  BEAMING_CHECKLIST,
  WARPING_CHECKLIST,
  formatSheetDate,
  getWarpingOperator,
  getBeamingOperator,
} from '../../helpers/checklist-items'
import { ChecklistBlock } from './checklist-block'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

type ChecklistSheetProps = {
  data: WarpingProcessFormValues
}

/**
 * Lembar Checklist Instruksi Produksi (F.PR.WP.3-R0).
 * Read-only: semua nilai dibaca dari process data, centang & tanda tangan
 * dilakukan di kertas setelah dicetak (tidak disimpan ke database).
 */
export const ChecklistSheet = ({ data }: ChecklistSheetProps) => {
  return (
    <div className="flex w-full flex-col gap-4">
      <h1 className="text-lg tracking-widetext-sm font-black tracking-wider uppercase sm:text-lg text-center">
        Checklist Instruksi Produksi
      </h1>

      <ChecklistBlock
        title="Warping Benninger/Karl Mayer/Tsudakoma/MO Sect."
        fabricName={data.fabricType}
        wbNo={data.wbNo}
        machine={data.weavingMcNo}
        date={formatSheetDate(data.processDate)}
        operator={getWarpingOperator(data)}
        items={WARPING_CHECKLIST}
        data={data}
      />

      <ChecklistBlock
        title="Beaming Tsudakoma/Benninger/Karl Mayer"
        fabricName={data.fabricType}
        wbNo={data.wbNo}
        machine={data.weavingMcNo}
        date={formatSheetDate(data.beaming.processDate)}
        operator={getBeamingOperator(data)}
        items={BEAMING_CHECKLIST}
        data={data}
      />
    </div>
  )
}
