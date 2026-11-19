import { z } from 'zod'
import type { Yarn } from '@/types/Yarn'
import type { WeavingMachine } from './WeavingMachine'
import { createSlug } from '@/lib/utils'
import {
  Department as DepartmentEnum,
  YarnMovementType as PrismaYarnMovementType,
} from '@/prisma-generated/enums'

// ─── Enums ────────────────────────────────────────────────────────────────────

export const yarnLocationSchema = z.enum(DepartmentEnum)
export type YarnLocation = z.infer<typeof yarnLocationSchema>

export const yarnMovementTypeSchema = z.enum(PrismaYarnMovementType)
export type YarnMovementType = z.infer<typeof yarnMovementTypeSchema>

export type YarnRequirementSource = 'INSTRUCTION_ORDER' | 'MANUAL'
export type YarnRequirementStatus =
  | 'NOT_STARTED'
  | 'IN_PROGRESS'
  | 'DONE'
  | 'CLOSED'
export type SummaryStatus = 'SHORT' | 'ENOUGH' | 'NO_REQUIREMENT'
export type AvailabilityStatus = SummaryStatus
export type QuantityUnit = 'cone' | 'bale'

// ─── Core Entities ────────────────────────────────────────────────────────────

export type YarnLot = {
  id: string
  yarnId: string
  lotNo: string
  slug: string
}

export type YarnMovement = {
  id: string
  lotId: string
  yarnWeftUsedId: string | null
  date: string // yyyy-MM-dd
  type: YarnMovementType
  fromLocation: YarnLocation | null
  toLocation: YarnLocation | null
  cones: number
  kg: number
  kgPerConeUsed: number | null
  note: string | null
}

export type YarnWeftUsed = {
  id: string
  yarnId: string
  instructionOrderId: string | null
  pickPerInch: number
  reedWidth: number
  instructionLength: number
  weightPerConeUsed: number
  note: string | null
}

export type YarnRequirement = {
  id: string
  yarnId: string
  source: YarnRequirementSource
  instructionOrderId: string | null
  wbNo: string | null
  label: string
  pick: number
  reedWidth: number
  length: number // tarikan (m)
  kgPerConeUsed: number
  kgRequired: number
  conesRequired: number
  isOverridden: boolean
  closedAt: string | null
  note: string | null
}

export type WeavingMachineOption = {
  id: string
  name: string
}

export type WeftInstructionOrderOption = {
  id: string
  wbNo: string
  sectionLength: number
  yarnId: string
  pickPerInch: number
  reedWidth: number
  fabricName: string
  weavingMachine: WeavingMachine
}

// ─── Snapshot (aggregate used by all tabs) ───────────────────────────────────

export type WeftSnapshot = {
  yarns: Array<Yarn>
  lots: Array<YarnLot>
  movements: Array<YarnMovement>
  weftUseds: Array<YarnWeftUsed>
  requirements: Array<YarnRequirement>
  machines: Array<WeavingMachineOption>
  instructionOrders: Array<WeftInstructionOrderOption>
}

// ─── Derived / View Types ─────────────────────────────────────────────────────

export type Balance = { cones: number; kg: number }

export type LocationBalances = {
  warehouse: Balance
  weaving: Balance
  total: Balance
}

export type SummaryRow = {
  yarnId: string
  yarnName: string
  yarnSlug: string
  requirementCones: number
  warehouse: Balance
  weaving: Balance
  differenceCones: number
  conesPerBale: number | null
  status: SummaryStatus
}

export type AvailabilityRow = SummaryRow

export type RequirementRow = YarnRequirement & {
  yarnName: string
  consumedCones: number
  remainingCones: number
  status: YarnRequirementStatus
  conesPerBale: number | null
}

export type LedgerRow = YarnMovement & {
  lotNo: string
  description: string
  deltaCones: number
  deltaKg: number
  balanceCones: number
  balanceKg: number
}

// ─── Input / Form Schemas ─────────────────────────────────────────────────────

export type CreateMovementInput = {
  yarnId: string
  lotNo: string
  date: string
  type: YarnMovementType
  fromLocation: YarnLocation | null
  toLocation: YarnLocation | null
  cones: number
  kg: number
  kgPerConeUsed: number | null
  yarnWeftUsedId: string | null
  note: string | null
}

export type CreateRequirementInput = Omit<
  YarnRequirement,
  'id' | 'closedAt' | 'label'
>

export const createMovementSchema = z.object({
  yarnId: z.string().min(1, 'Benang harus diisi.'),
  lotNo: z
    .string()
    .trim()
    .min(1, 'No. lot harus diisi.')
    .refine(
      (v) => createSlug(v) !== '',
      'No. lot harus mengandung huruf atau angka.',
    ),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus yyyy-MM-dd'),
  type: yarnMovementTypeSchema,
  fromLocation: yarnLocationSchema.nullable(),
  toLocation: yarnLocationSchema.nullable(),
  cones: z.number().int().min(0, 'Jumlah cones tidak boleh negatif.'),
  kg: z.coerce.number().min(0, 'Berat tidak boleh negatif.'),
  kgPerConeUsed: z.coerce.number().nullable(),
  yarnWeftUsedId: z.string().nullable(),
  note: z.string().trim().nullable(),
})

export const createMovementsSchema = z.object({
  items: z.array(createMovementSchema).min(1, 'Minimal harus ada 1 mutasi.'),
})

const dateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus yyyy-MM-dd')
export const updateMovementsSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.string(),
        date: dateString.optional(),
        cones: z
          .number()
          .int()
          .min(0, 'Jumlah cones tidak boleh negatif.')
          .optional(),
        kg: z.number().min(0, 'Berat tidak boleh negatif.').optional(),
        note: z.string().trim().nullable().optional(),
      }),
    )
    .min(1, 'Minimal satu mutasi'),
})

export const deleteMovementsSchema = z.object({
  ids: z.array(z.string()).min(1, 'Minimal satu mutasi'),
})

export const createYarnWeftUsedSchema = z.object({
  yarnId: z.string().min(1, 'Benang harus diisi.'),
  instructionOrderId: z.string().nullable(),
  pickPerInch: z.number().int().min(1, 'Pick wajib diisi.'),
  reedWidth: z.coerce.number().min(1, 'Lebar sisir wajib diisi.'),
  instructionLength: z.number().int().min(1, 'Panjang wajib diisi.'),
  weightPerConeUsed: z.coerce
    .number()
    .min(0.0001, 'Berat per cones wajib diisi.'),
  note: z.string().trim().nullable().optional(),
})

export const updateYarnWeftUsedSchema = createYarnWeftUsedSchema.extend({
  id: z.string(),
})

// Consumption
export const createConsumptionsSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal harus yyyy-MM-dd'),
  items: z
    .array(
      z.object({
        instructionOrderId: z.string().min(1),
        yarnId: z.string().min(1),
        lotId: z.string().min(1, 'Pilih lot'),
        fromLocation: yarnLocationSchema,
        pickPerInch: z.number().int().min(1, 'Pick wajib diisi.'),
        reedWidth: z.number().min(0.01, 'Lebar sisir wajib diisi.'),
        instructionLength: z.number().int().min(1, 'Panjang wajib diisi.'),
        weightPerConeUsed: z
          .number()
          .min(0.0001, 'Berat per cone wajib diisi.'),
        cones: z.number().int().min(1, 'Jumlah cone minimal 1.'),
        kg: z.number().min(0, 'Berat tidak boleh negatif.'),
        note: z.string().trim().nullable().optional(),
      }),
    )
    .min(1, 'Minimal satu order'),
})
