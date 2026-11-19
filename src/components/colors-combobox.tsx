import { useMemo } from 'react'
import { Combobox } from './combobox'
import type { ComboboxItem } from './combobox'
import { useColor } from '@/features/colors/hooks/use-color'

interface ColorsComboboxProps {
  value?: string | null
  fieldName?: string
  onChange?: (value: string) => void
}

export const ColorsCombobox = ({
  value = '',
  fieldName = 'colorName',
  onChange,
}: ColorsComboboxProps) => {
  const { data: colors, isLoading, error } = useColor()

  const comboboxItems = useMemo<Array<ComboboxItem>>(() => {
    if (!colors) return []
    return colors.map((color) => ({
      value: color.id,
      label: color.name,
      searchValue: color.name,
      original: color,
    }))
  }, [colors])

  return (
    <Combobox
      items={comboboxItems}
      value={value ?? ''}
      fieldName={fieldName}
      isLoading={isLoading}
      error={error}
      truncateLimit={50}
      placeholder="Pilih Benang Warna"
      searchPlaceholder="Cari benang warna ..."
      emptyText="Data tidak ditemukan"
      onChange={(newValue) => onChange?.(newValue)}
    />
  )
}
