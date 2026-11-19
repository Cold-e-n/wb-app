import type { FabricConstructionWithRelation } from '@/types/FabricConstruction'
import type { InstructionOrderWithRelation } from '@/types/InstructionOrder'

export type InstructionSheetData =
  | FabricConstructionWithRelation
  | InstructionOrderWithRelation

export type InstructionHeaderOptions =
  | false
  | {
      instructionNo?: boolean | string
      instructionDate?: boolean | string
      weavingMachine?: boolean | string
      warpingMachine?: boolean | string
    }

export type DocWarpingOptions = {
  warpDate?: boolean | string
  coneCount?: boolean | string
  warpYarn?: boolean | string
  twistingMachine?: boolean | string
  sectionCount?: boolean | string
  sectionLength?: boolean | string
  coneWeightLength?: boolean | string
  color?: boolean | string
}

export type DocBeamingOptions = {
  beamDate?: boolean | string
  beamWidth?: boolean | string
  cutmarkValue?: boolean | string
  beamNo?: boolean | string
}

export type DocWeavingOptions = {
  weavDate?: boolean | string
  fabricName?: boolean | string
  totalEnds?: boolean | string
  reedWidth?: boolean | string
  reedNo?: boolean | string
  pick?: boolean | string | number
  beamNo?: boolean | string
  warpYarn?: boolean | string
  weftYarn?: boolean | string
}

export type DocWeavingReportOptions = {
  remarkLabel?: boolean | string
}
