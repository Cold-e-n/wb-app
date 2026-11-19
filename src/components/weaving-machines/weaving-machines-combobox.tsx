import { useMemo } from 'react'
import { Combobox } from '../combobox'
import type { ComboboxItem } from '../combobox'
import { useWeavingMachine } from '@/features/weaving-machines/hooks/use-weaving-machine'
import { getWeavingMachineLabel, truncate } from '@/lib/utils'

// Lebar mesin disimpan dalam cm, beamWidth dalam mm
const CM_TO_MM = 10

interface WeavingMachinesComboboxProps {
  value?: string
  fieldName?: string
  disabled?: boolean
  minWidthMm?: number | null
  onChange?: (value: string) => void
}

export const WeavingMachinesCombobox = ({
  value = '',
  fieldName = 'weavingMachineId',
  disabled = false,
  minWidthMm,
  onChange,
}: WeavingMachinesComboboxProps) => {
  const { data: machines, isLoading, error } = useWeavingMachine()

  const isFiltered = minWidthMm != null && minWidthMm > 0

  const comboboxItems = useMemo<Array<ComboboxItem>>(() => {
    if (!machines) return []

    const visibleMachines = isFiltered
      ? machines.filter(
          (m) =>
            // Mesin yang sedang terpilih tetap tampil (mode edit / ganti construction)
            m.id === value || m.width * CM_TO_MM >= minWidthMm,
        )
      : machines

    return visibleMachines.map((m) => ({
      value: m.id,
      label: getWeavingMachineLabel(m),
      original: m,
    }))
  }, [machines, isFiltered, minWidthMm, value])

  return (
    <Combobox
      items={comboboxItems}
      value={value}
      fieldName={fieldName}
      disabled={disabled || isLoading}
      isLoading={isLoading}
      error={error}
      placeholder={truncate('Pilih Mesin Weaving', 30)}
      searchPlaceholder="Cari mesin weaving ..."
      emptyText={
        isFiltered
          ? `Tidak ada mesin dengan lebar ≥ ${minWidthMm} mm`
          : 'Data tidak ditemukan'
      }
      onChange={(newValue) => onChange?.(newValue)}
    />
  )
}
