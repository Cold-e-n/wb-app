import { useMemo } from 'react'
import { Combobox } from '../combobox'
import type { ComboboxItem } from '../combobox'

interface WeavingMachinesWidthComboboxProps {
  value?: number | null
  fieldName?: string
  disabled?: boolean
  onChange?: (value: number) => void
}

const MACHINE_WIDTHS = [
  '230',
  '250',
  '280',
  '330',
  '360',
  '380',
  '390',
] as const

export const WeavingMachinesWidthCombobox = ({
  value,
  fieldName = 'machineWidth',
  disabled = false,
  onChange,
}: WeavingMachinesWidthComboboxProps) => {
  const comboboxItems = useMemo<Array<ComboboxItem>>(() => {
    return MACHINE_WIDTHS.map((width) => ({
      value: width,
      label: width,
    }))
  }, [])

  return (
    <Combobox
      items={comboboxItems}
      value={value !== undefined && value !== null ? String(value) : ''}
      fieldName={fieldName}
      disabled={disabled}
      placeholder="Pilih Lebar Mesin"
      searchPlaceholder="Cari lebar mesin ..."
      emptyText="Data tidak ditemukan"
      onChange={(newValue) => onChange?.(Number(newValue))} // Konversi string balik ke number di sini
    />
  )
}
