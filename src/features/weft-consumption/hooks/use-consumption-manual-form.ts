import { useForm } from '@tanstack/react-form'
import { toast } from 'sonner'
import {
  emptyManualRow,
  manualRequirementFormSchema,
} from '../helpers/form-schemas'
import { getYarnKgPerCone } from '../helpers/stock'
import {
  useWeftConsumptionMutation,
  useWeftSnapshot,
} from './use-weft-consumption'
import type { ManualRequirementRow } from '../helpers/form-schemas'
import {
  calculateConesFromKg,
  calculateWeftLength,
  calculateWeftRequirementKg,
  getWeftYarnNe,
  parseNumberInput,
  roundTo,
} from '@/calculations/WeftConsumption'

export const useConsumptionManualForm = ({
  onDone,
}: {
  onDone: () => void
}) => {
  const snapshot = useWeftSnapshot()
  const { createRequirementsMutation } = useWeftConsumptionMutation()

  const calculateRow = (
    row: Pick<ManualRequirementRow, 'yarnId' | 'pick' | 'reedWidth' | 'length'>,
  ) => {
    const yarn = snapshot.yarns.find((y) => y.id === row.yarnId)
    const kgPerCone = row.yarnId ? getYarnKgPerCone(snapshot, row.yarnId) : null
    const kgRequired = roundTo(
      calculateWeftRequirementKg({
        pick: parseNumberInput(row.pick),
        reedWidth: parseNumberInput(row.reedWidth),
        length: calculateWeftLength(parseNumberInput(row.length)),
        ne: yarn ? getWeftYarnNe(yarn.name) : null,
      }),
      1,
    )
    return {
      kgPerCone,
      kgRequired,
      conesRequired: calculateConesFromKg(kgRequired, kgPerCone),
    }
  }

  const form = useForm({
    defaultValues: { rows: [emptyManualRow()] },
    validators: { onSubmit: manualRequirementFormSchema },
    onSubmit: async ({ value }) => {
      const items = []
      const missingStock: Array<number> = []

      value.rows.forEach((row, index) => {
        const result = calculateRow(row)
        if (!result.kgPerCone) {
          missingStock.push(index + 1)
          return
        }
        items.push({
          yarnId: row.yarnId,
          source: 'MANUAL' as const,
          instructionOrderId: null,
          wbNo: null,
          label: row.label.trim(),
          pick: parseNumberInput(row.pick),
          reedWidth: parseNumberInput(row.reedWidth),
          length: calculateWeftLength(parseNumberInput(row.length)),
          kgPerConeUsed: result.kgPerCone,
          kgRequired: result.kgRequired,
          conesRequired: result.conesRequired,
          isOverridden: false,
          note: null,
        })
      })

      if (missingStock.length > 0) {
        toast.error(
          `Baris ${missingStock.join(', ')}: benang belum punya stok masuk, kg per cone belum bisa dihitung`,
        )
        return
      }

      await createRequirementsMutation.mutateAsync(items)
      onDone()
    },
  })

  return { form, calculateRow }
}
