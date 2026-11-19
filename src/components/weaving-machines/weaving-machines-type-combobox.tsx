import { useMemo } from 'react'
import { Combobox } from '../combobox'
import type { ComboboxItem } from '../combobox'

interface WeavingMachinesTypeComboboxProps {
  value?: string | null
  fieldName?: string
  disabled?: boolean
  onChange?: (value: string) => void
}

const MACHINE_TYPES = [
  'ZA205(-60)',
  'ZA203(-60)',
  'ZAX-N',
  'ZAX-E',
  'ZAX-E(-60)',
  'ZAX-E(-90)',
  'ZAX',
  'ZAX-N(-90)',
  'ZAX(-90)',
  'PICANOL',
  'ZAX-9200i',
  'ZAX-9100',
] as const

export const WeavingMachinesTypeCombobox = ({
  value = '',
  fieldName = 'machineType',
  disabled = false,
  onChange,
}: WeavingMachinesTypeComboboxProps) => {
  const comboboxItems = useMemo<Array<ComboboxItem>>(() => {
    return MACHINE_TYPES.map((type) => ({
      value: type,
      label: type,
    }))
  }, [])

  return (
    <Combobox
      items={comboboxItems}
      value={value ?? ''}
      fieldName={fieldName}
      disabled={disabled}
      placeholder="Pilih Tipe Mesin"
      searchPlaceholder="Cari tipe mesin ..."
      emptyText="Data tidak ditemukan"
      onChange={(newValue) => onChange?.(newValue)}
    />
  )
}
