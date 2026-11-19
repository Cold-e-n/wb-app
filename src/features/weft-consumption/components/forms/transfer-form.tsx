import { useForm, useStore } from '@tanstack/react-form'
import { z } from 'zod'
import {
  useWeftConsumptionMutation,
  useWeftSnapshot,
} from '../../hooks/use-weft-consumption'
import {
  buildMovementInput,
  positiveNumberInput,
  todayString,
} from '../../helpers/forms'
import { getLocationBalances, getLotMovements } from '../../helpers/stock'
import { buildYarnOptions } from '../../helpers/forms'
import {
  FormFooter,
  HintText,
  SelectField,
  TextField,
  WarningText,
} from '@/components/form-fields'
import {
  formatCones,
  formatKg,
  parseNumberInput,
  roundTo,
} from '@/calculations/WeftConsumption'
import { FieldGroup } from '@/components/ui/field'

const schema = z.object({
  yarnId: z.string().min(1, 'Pilih benang'),
  lotNo: z.string().min(1, 'Pilih lot'),
  date: z.string().min(1, 'Tanggal wajib diisi'),
  cones: positiveNumberInput('Cone'),
  kg: positiveNumberInput('Kg'),
})

export const TransferForm = ({ onDone }: { onDone: () => void }) => {
  const snapshot = useWeftSnapshot()
  const { createMovementMutation } = useWeftConsumptionMutation()

  const form = useForm({
    defaultValues: {
      yarnId: '',
      lotNo: '',
      date: todayString(),
      cones: '',
      kg: '',
    },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      await createMovementMutation.mutateAsync(
        buildMovementInput({
          yarnId: value.yarnId,
          lotNo: value.lotNo,
          date: value.date,
          type: 'TRANSFER',
          fromLocation: 'WAREHOUSE',
          toLocation: 'WEAVING',
          cones: Math.round(parseNumberInput(value.cones)),
          kg: parseNumberInput(value.kg),
        }),
      )
      onDone()
    },
  })

  const values = useStore(form.store, (state) => state.values)

  const lotOptions = snapshot.lots
    .filter((lot) => lot.yarnId === values.yarnId)
    .map((lot) => {
      const { warehouse } = getLocationBalances(
        getLotMovements(snapshot, lot.id),
      )
      return {
        value: lot.lotNo,
        label: `${lot.lotNo} · saldo gudang ${formatCones(warehouse.cones)} · ${formatKg(warehouse.kg)}`,
        disabled: warehouse.cones <= 0 && warehouse.kg <= 0,
        warehouse,
      }
    })
  const selectedLot = lotOptions.find((o) => o.value === values.lotNo)
  const cones = Math.round(parseNumberInput(values.cones))
  const kg = parseNumberInput(values.kg)
  const exceeds =
    !!selectedLot &&
    (cones > selectedLot.warehouse.cones || kg > selectedLot.warehouse.kg)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <FieldGroup className="gap-4">
        <form.Field name="yarnId">
          {(field) => (
            <SelectField
              field={field}
              label="Benang"
              placeholder="Pilih benang"
              options={buildYarnOptions(snapshot.yarns)}
              onValueChange={() => form.setFieldValue('lotNo', '')}
            />
          )}
        </form.Field>

        <form.Field name="lotNo">
          {(field) => (
            <SelectField
              field={field}
              label="Lot"
              placeholder={
                values.yarnId ? 'Pilih lot' : 'Pilih benang terlebih dahulu'
              }
              options={lotOptions}
            />
          )}
        </form.Field>

        <div className="grid grid-cols-3 gap-3">
          <form.Field name="date">
            {(field) => <TextField field={field} label="Tanggal" type="date" />}
          </form.Field>
          <form.Field name="cones">
            {(field) => (
              <TextField field={field} label="Cone" inputMode="numeric" />
            )}
          </form.Field>
          <form.Field name="kg">
            {(field) => (
              <TextField field={field} label="Kg" inputMode="decimal" />
            )}
          </form.Field>
        </div>

        {selectedLot && (
          <>
            <HintText>
              Gudang → Weaving. Sisa di gudang setelah transfer:{' '}
              {formatCones(selectedLot.warehouse.cones - cones)} ·{' '}
              {formatKg(roundTo(selectedLot.warehouse.kg - kg, 1))}
            </HintText>
            {exceeds && (
              <WarningText>
                Melebihi saldo gudang lot ini. Mutasi tetap bisa disimpan.
              </WarningText>
            )}
          </>
        )}

        <FormFooter
          form={form}
          submitLabel="Simpan transfer"
          onCancel={onDone}
        />
      </FieldGroup>
    </form>
  )
}
