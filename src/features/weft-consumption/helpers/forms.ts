import { format } from 'date-fns'
import { z } from 'zod'

import type { AnyFieldApi } from '@tanstack/react-form'
import {
  parseNumberInput,
  roundTo,
  getWeftYarnNe,
} from '@/calculations/WeftConsumption'

import type { CreateMovementInput } from '@/types/WeftConsumption'
import type { SelectOption } from '@/components/form-fields'
import type { Yarn } from '@/types/Yarn'
import type { StockFormValues } from './form-schemas'

export const todayString = () => format(new Date(), 'yyyy-MM-dd')

/** Angka → teks input bergaya Indonesia ("296,6"). */
export const toInputNumber = (value: number, digits = 1) =>
  String(roundTo(value, digits)).replace('.', ',')

export const positiveNumberInput = (label: string) =>
  z
    .string()
    .refine((v) => parseNumberInput(v) > 0, `${label} harus lebih dari 0`)

export const nonNegativeNumberInput = (label: string) =>
  z
    .string()
    .refine(
      (v) => v.trim() !== '' && parseNumberInput(v) >= 0,
      `${label} wajib diisi (minimal 0)`,
    )

type RequiredMovementFields = Pick<
  CreateMovementInput,
  | 'yarnId'
  | 'lotNo'
  | 'date'
  | 'type'
  | 'fromLocation'
  | 'toLocation'
  | 'cones'
  | 'kg'
>

export const buildMovementInput = (
  input: RequiredMovementFields & Partial<CreateMovementInput>,
): CreateMovementInput => ({
  kgPerConeUsed: null,
  yarnWeftUsedId: null,
  note: null,
  ...input,
})

export const toStockMovementInputs = (
  value: StockFormValues,
): Array<CreateMovementInput> =>
  value.rows.map((row) =>
    buildMovementInput({
      yarnId: value.yarnId,
      lotNo: row.lotNo.trim(),
      date: value.date,
      type: 'STOCK',
      fromLocation: null,
      toLocation: value.toLocation,
      cones: Math.round(parseNumberInput(row.cones)),
      kg: parseNumberInput(row.kg),
      note: value.note.trim() || null,
    }),
  )

export const firstError = (field: AnyFieldApi) => {
  const [error] = field.state.meta.errors as Array<unknown>
  return typeof error === 'string'
    ? error
    : (error as { message?: string } | undefined)?.message
}

/** Opsi benang; benang yang Ne-nya tidak terbaca dari nama dinonaktifkan. */
export const buildYarnOptions = (yarns: Array<Yarn>): Array<SelectOption> =>
  yarns.map((yarn) => {
    const readable = getWeftYarnNe(yarn.name) !== null
    return {
      value: yarn.id,
      label: readable ? yarn.name : `${yarn.name} (Ne tidak terbaca)`,
      disabled: !readable,
    }
  })
