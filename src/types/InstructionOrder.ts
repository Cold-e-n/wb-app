import { z } from 'zod'
import { fabricConstructionWithRelationSchema } from './FabricConstruction'
import { weavingMachineSchema } from './WeavingMachine'
import type { FabricConstructionWithRelation } from './FabricConstruction'

export const instructionContentSchema = z.object({
  rollCount: z.number().optional(),
  cone: z.array(z.number()).optional(),
  twistMachine: z.string().optional(),
  section: z.number().optional(),
  sectionLength: z.number().optional(),
  coneWeight: z.number().optional(),
  coneSetting: z.number().optional(),
  spareEnds: z.number().optional(),
  totalEnds: z.number().optional(),
  cutmarkValue: z.string().optional(),
  stretching: z.number().optional(),
  stretchingItems: z.array(z.number().min(0)).optional(),
  tying: z.number().optional(),
  isStretchingManual: z.boolean().optional(),
})

export type InstructionContent = z.infer<typeof instructionContentSchema>

export const instructionOrderSchema = z.object({
  id: z.string(),
  fabricConstructionId: z.string().min(1, 'Fabric Construction ID wajib diisi'),
  weavingMachineid: z.string().min(1, 'Weaving Machine ID wajib diisi'),
  wbNo: z.string().min(1, 'WB No wajib diisi'),
  instructionContent: instructionContentSchema.optional(),
  headerRemark: z.string().optional(),
  warpingRemark: z.string().optional(),
  beamingRemark: z.string().optional(),
  weavingRemark: z.string().optional(),
  instructionDate: z.coerce.date().nullable().optional(),
  warpingDate: z.coerce.date().nullable().optional(),
  beamingDate: z.coerce.date().nullable().optional(),
  weavingDate: z.coerce.date().nullable().optional(),
  createdAt: z.coerce.date().optional(),
  updatedAt: z.coerce.date().nullable().optional(),
})

export const createInstructionOrderSchema = instructionOrderSchema.omit({
  id: true,
  createdAt: true,
  updatedAt: true,
})

export const createManyInstructionOrderSchema = z.object({
  entries: z.array(createInstructionOrderSchema).min(1),
})

export const instructionOrderFormSchema = createInstructionOrderSchema
export type InstructionOrderFormValues = z.infer<
  typeof instructionOrderFormSchema
>
export type InstructionOrder = z.infer<typeof instructionOrderSchema>

export const updateInstructionOrderSchema = createInstructionOrderSchema.extend(
  {
    id: z.string(),
  },
)

export const updateManyInstructionOrderSchema = z.object({
  ids: z.array(z.string()).min(1),
  data: createInstructionOrderSchema.partial(),
})

export const updateManyIndividuallyInstructionOrderSchema = z.object({
  items: z
    .array(
      createInstructionOrderSchema
        .pick({
          weavingMachineid: true,
          instructionDate: true,
          headerRemark: true,
          warpingRemark: true,
          beamingRemark: true,
          weavingRemark: true,
        })
        .partial()
        .extend({ id: z.string() }),
    )
    .min(1),
})

export const instructionOrderWithRelationSchema = instructionOrderSchema.extend(
  {
    fabricConstruction: fabricConstructionWithRelationSchema,
    weavingMachine: weavingMachineSchema,
  },
)

export type InstructionOrderWithRelation = z.infer<
  typeof instructionOrderWithRelationSchema
>

export type InstructionOrderFabricSpecRef = {
  fabric?: {
    name: string
  }
  warpYarn: {
    name: string
  }
}

export type InstructionOrderConstructionRef = {
  id: string
  warpingMachine: FabricConstructionWithRelation['warpingMachine']
  coneCount: number
  rollCount: number
  sectionCount: number
  sectionLength: number
  creelCount: number
  spareEnds: number
  coneLength: number
  cutmarkValue?: string
  parentConstructionId?: string | null
  fabricSpec: InstructionOrderFabricSpecRef
  specSnapshot?: any
  beamWidth?: number | null
}

export type InstructionOrderFormEntry = {
  entryId: string
  construction: InstructionOrderConstructionRef
  lockedFields: {
    fabricConstructionId: boolean
  }
  /**
   * Penanda copy untuk fitur "jumlah entry" (single construction, mode create).
   * Entry dengan copyIndex berbeda = instruksi independen. Default 0.
   * Hanya ada di state form, tidak dikirim ke API.
   */
  copyIndex?: number
  formValues: InstructionOrderFormValues
}
