import { Department } from '@/prisma-generated/enums'

export const departmentLabels: Record<Department, string> = {
  YARN_WAREHOUSE: 'Gudang Benang',
  ASSEMBLING_TWISTING: 'Assembling & Twisting',
  WARPING_BEAMING: 'Warping & Beaming',
  WEAVING: 'Weaving',
  INSPECTING: 'Inspecting',
  REWINDING: 'Rewinding',
  WSP: 'WSP',
  STRETCHING: 'Stretching',
  FABRIC_WAREHOUSE: 'Gudang Kain',
}

export const departmentItems = Object.values(Department).map((value) => ({
  value,
  label: departmentLabels[value],
}))
