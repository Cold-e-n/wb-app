import type {
  YarnLocation,
  YarnMovementType,
  YarnRequirementStatus,
} from '@/types/WeftConsumption'

export const movementTypeLabels: Record<YarnMovementType, string> = {
  STOCK: 'Stok',
  CONSUMPTION: 'Pemakaian',
  ITEM_RETURN: 'Pengembalian',
}

export const requirementStatusLabels: Record<YarnRequirementStatus, string> = {
  NOT_STARTED: 'Belum mulai',
  IN_PROGRESS: 'Berjalan',
  DONE: 'Selesai',
  CLOSED: 'Ditutup',
}

export const locationLabels: Partial<Record<YarnLocation, string>> = {
  YARN_WAREHOUSE: 'Gudang Benang',
  WEAVING: 'Weaving',
  WARPING_BEAMING: 'Warping/Beaming',
  ASSEMBLING_TWISTING: 'Assembling/Twisting',
  INSPECTING: 'Inspecting',
  REWINDING: 'Rewinding',
  WSP: 'WSP',
  STRETCHING: 'Stretching',
  FABRIC_WAREHOUSE: 'Gudang Kain',
}

export const getLocationLabel = (location: YarnLocation | null) =>
  location ? (locationLabels[location] ?? location) : 'Luar'
