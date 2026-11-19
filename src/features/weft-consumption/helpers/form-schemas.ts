import { z } from 'zod'
import { positiveNumberInput, todayString } from './forms'
import { createSlug } from '@/lib/utils'
import { Department } from '@/prisma-generated/enums'

const stockRowSchema = z.object({
  lotNo: z.string().trim().min(1, 'Wajib diisi'),
  cones: positiveNumberInput('Cone'),
  kg: positiveNumberInput('Kg'),
})

export const stockFormSchema = z
  .object({
    yarnId: z.string().min(1, 'Pilih benang'),
    toLocation: z.enum(Department),
    date: z.string().min(1, 'Tanggal wajib diisi'),
    note: z.string(),
    rows: z.array(stockRowSchema).min(1, 'Minimal satu lot'),
  })
  .superRefine((value, ctx) => {
    const seen = new Set<string>()
    value.rows.forEach((row, index) => {
      const key = createSlug(row.lotNo)
      if (!key) return
      if (seen.has(key)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Lot ganda',
          path: ['rows', index, 'lotNo'],
        })
      }
      seen.add(key)
    })
  })

export type StockFormValues = z.infer<typeof stockFormSchema>

export const emptyStockRow = () => ({ lotNo: '', cones: '', kg: '' })

export const getStockFormDefaults = (
  overrides: Partial<StockFormValues> = {},
): StockFormValues => ({
  yarnId: '',
  toLocation: Department.YARN_WAREHOUSE,
  date: todayString(),
  note: '',
  rows: [emptyStockRow()],
  ...overrides,
})

export const manualRequirementRowSchema = z.object({
  yarnId: z.string().min(1, 'Pilih benang'),
  label: z.string().trim().min(1, 'Wajib diisi'),
  pick: positiveNumberInput('Pick'),
  length: positiveNumberInput('Tarikan'),
  reedWidth: positiveNumberInput('Lebar sisir'),
})

export const manualRequirementFormSchema = z.object({
  rows: z.array(manualRequirementRowSchema).min(1, 'Minimal 1 baris'),
})

export type ManualRequirementRow = z.infer<typeof manualRequirementRowSchema>

export const emptyManualRow = (): ManualRequirementRow => ({
  yarnId: '',
  label: '',
  pick: '',
  length: '',
  reedWidth: '',
})
