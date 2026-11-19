import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'
import { createPageProvider } from '@/providers/create-page-provider'

type InstructionOrderDialogType =
  | 'create'
  | 'update'
  | 'detail'
  | 'delete'
  | 'summary'

export const [InstructionsOrderProvider, useInstructionsOrderContext] =
  createPageProvider<InstructionOrderDialogType, InstructionOrderWithRelation>(
    'InstructionOrder',
  )
