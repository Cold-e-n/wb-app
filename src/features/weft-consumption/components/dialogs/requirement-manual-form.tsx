import { useForm, useStore } from '@tanstack/react-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { positiveNumberInput } from '../../helpers/forms'
import { getYarnKgPerCone } from '../../helpers/stock'
import {
  useWeftConsumptionMutation,
  useWeftSnapshot,
} from '../../hooks/use-weft-consumption'

import {
  FormFooter,
  HintText,
  TextField,
  WarningText,
} from '../../../../components/form-fields'
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field'
import { YarnCombobox } from '@/components/yarn-combobox'
import {
  calculateConesFromKg,
  calculateWeftLength,
  calculateWeftRequirementKg,
  formatBale,
  formatKg,
  getWeftYarnNe,
  parseNumberInput,
  roundTo,
} from '@/calculations/WeftConsumption'

const schema = z.object({
  yarnId: z.string().min(1, 'Pilih benang'),
  label: z.string().trim().min(1, 'Label wajib diisi'),
  pick: positiveNumberInput('Pick'),
  reedWidth: positiveNumberInput('Lebar sisir'),
  length: positiveNumberInput('Tarikan'),
})

export const RequirementManualForm = ({ onDone }: { onDone: () => void }) => {
  const snapshot = useWeftSnapshot()
  const { createRequirementsMutation } = useWeftConsumptionMutation()

  const calculate = (value: {
    yarnId: string
    pick: string
    reedWidth: string
    length: string
  }) => {
    const yarn = snapshot.yarns.find((y) => y.id === value.yarnId)
    const kgPerCone = value.yarnId
      ? getYarnKgPerCone(snapshot, value.yarnId)
      : null
    const kgRequired = roundTo(
      calculateWeftRequirementKg({
        pick: parseNumberInput(value.pick),
        reedWidth: parseNumberInput(value.reedWidth),
        length: calculateWeftLength(parseNumberInput(value.length)),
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
    defaultValues: {
      yarnId: '',
      label: '',
      pick: '',
      reedWidth: '',
      length: '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      const result = calculate(value)
      if (!result.kgPerCone) {
        toast.error(
          'Benang ini belum punya stok masuk, kg per cone belum bisa dihitung',
        )
        return
      }
      await createRequirementsMutation.mutateAsync([
        {
          yarnId: value.yarnId,
          source: 'MANUAL',
          instructionOrderId: null,
          wbNo: null,
          label: value.label.trim(),
          pick: parseNumberInput(value.pick),
          reedWidth: parseNumberInput(value.reedWidth),
          length: calculateWeftLength(parseNumberInput(value.length)),
          kgPerConeUsed: result.kgPerCone,
          kgRequired: result.kgRequired,
          conesRequired: result.conesRequired,
          isOverridden: false,
          note: null,
        },
      ])
      onDone()
    },
  })

  const values = useStore(form.store, (state) => state.values)
  const result = calculate(values)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-4 mt-5">
        <form.Field name="yarnId">
          {(field) => {
            const isInvalid =
              field.state.meta.isTouched && field.state.meta.errors.length > 0
            return (
              <Field data-invalid={isInvalid}>
                <FieldLabel htmlFor={field.name}>Benang</FieldLabel>
                <YarnCombobox
                  fieldName={field.name}
                  value={field.state.value}
                  onChange={(value) => field.handleChange(value)}
                />
                {isInvalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>

        <form.Field name="label">
          {(field) => (
            <TextField
              field={field}
              label="Label"
              placeholder="Contoh: Tes MC weaving"
            />
          )}
        </form.Field>

        <div className="grid grid-cols-3 gap-3 font-mono">
          <form.Field name="pick">
            {(field) => (
              <TextField field={field} label="Pick" inputMode="numeric" />
            )}
          </form.Field>
          <form.Field name="length">
            {(field) => (
              <TextField
                field={field}
                label="Panjang (m)"
                inputMode="numeric"
              />
            )}
          </form.Field>
          <form.Field name="reedWidth">
            {(field) => (
              <TextField
                field={field}
                label="Lebar sisir (inch)"
                inputMode="decimal"
              />
            )}
          </form.Field>
        </div>

        {result.kgRequired > 0 && (
          <HintText>
            <span className="font-mono">
              Kebutuhan {formatKg(result.kgRequired)}
              {' ≈ '}
              {formatBale(result.kgRequired)}
              {result.kgPerCone ? ` ≈ ${result.conesRequired} cones` : ''}
            </span>
          </HintText>
        )}
        {values.yarnId && !result.kgPerCone && (
          <WarningText>
            Benang ini belum punya stok masuk, jadi kg per cone belum bisa
            dihitung.
          </WarningText>
        )}

        <FormFooter form={form} submitLabel="Simpan" onCancel={onDone} />
      </FieldGroup>
    </form>
  )
}
