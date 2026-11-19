import { z } from 'zod'
import { fabricSpecWithRelationSchema } from './FabricSpec'
import type { FabricSpecWithRelation } from './FabricSpec'

export const specSnapshotSchema = fabricSpecWithRelationSchema.pick({
  cutmarkPerRoll: true,
  totalEnds: true,
  reedWidth: true,
  reedNo: true,
  fringe: true,
  pickPerInch: true,
})

export type SpecSnapshot = z.infer<typeof specSnapshotSchema>

export const fabricConstructionSchema = z.object({
  id: z.string(),
  constructionId: z.string(),
  fabricSpecId: z.string(),
  rollCount: z.number(),
  warpingMachine: z.string(),
  coneCount: z.number().transform((val) => {
    return Number(val)
  }),
  sectionCount: z.number(),
  sectionLength: z.number(),
  beamWidth: z.number(),
  spareEnds: z.number(),
  totalEnds: z.number().optional(),
  beamingLoss: z
    .number()
    .nullable()
    .optional()
    .transform((val) => val ?? 0),
  totalLength: z.number().optional(),
  coneLength: z.number(),
  creelCount: z.number().optional(),
  fabricId: z.string(),
  testTying: z.number().optional(),
  testStretching: z.array(z.number()).optional(),
  cutMarkSequence: z
    .array(
      z.object({
        id: z.string(),
        roll: z.number(),
        length: z.number(),
        count: z.number(),
        type: z.enum(['roll', 'test-tying', 'test-stretching']).optional(),
      }),
    )
    .optional(),
  cutmarkValue: z.string(),
  parentConstructionId: z.string().nullable().optional(),
  hasChildren: z.boolean().optional(),
  effectedChildren: z
    .array(z.object({ id: z.string(), constructionId: z.string() }))
    .optional(),
  specSnapshot: specSnapshotSchema.nullable().optional(),
})

export type FabricConstruction = z.infer<typeof fabricConstructionSchema>

export type FabricConstructionWithRelation = FabricConstruction & {
  createdAt?: Date
  updatedAt?: Date | null
  fabricSpec: FabricSpecWithRelation
  parentConstruction?: Pick<
    FabricConstruction,
    'id' | 'constructionId' | 'coneLength' | 'sectionCount' | 'sectionLength'
  > | null
  parentChain?: Array<FabricConstructionWithRelation>
  childChain?: Array<FabricConstructionWithRelation>
}

export const fabricConstructionWithRelationSchema: z.ZodType<FabricConstructionWithRelation> =
  fabricConstructionSchema.extend({
    createdAt: z.coerce.date().optional(),
    updatedAt: z.coerce.date().nullable().optional(),
    fabricSpec: fabricSpecWithRelationSchema,
    parentConstruction: fabricConstructionSchema
      .pick({
        id: true,
        constructionId: true,
        coneLength: true,
        sectionCount: true,
        sectionLength: true,
      })
      .nullable()
      .optional(),
    // Full ordered chain of parent constructions (root → immediate parent)
    parentChain: z
      .array(z.lazy(() => fabricConstructionWithRelationSchema))
      .optional(),
    // Full ordered chain of child constructions (immediate child → leaf)
    childChain: z
      .array(z.lazy(() => fabricConstructionWithRelationSchema))
      .optional(),
  })

export type FabricConstructionForm = {
  mode?: 'create' | 'edit'
  initialData?: FabricConstruction
  parentChain?: Array<FabricConstructionWithRelation>
  childChain?: Array<FabricConstructionWithRelation>
}

export const fabricConstructionFormSchema = fabricConstructionSchema.omit({
  id: true,
})

export type FabricConstructionFormValues = z.infer<
  typeof fabricConstructionFormSchema
>

export type FabricConstructionFormEntry = {
  constructionId: string
  parentConstructionId: string | null | undefined
  effectiveConeLength: number
  formValues: FabricConstructionFormValues
}
