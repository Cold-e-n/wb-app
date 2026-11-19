import { Combobox } from './combobox'
import type { YarnFilter } from '@/types/Yarn'
import { useYarn } from '@/features/yarns/hooks/use-yarn'

export const YarnCombobox = ({
  value,
  fieldName,
  filter,
  valueBy,
  onChange,
}: {
  value?: string
  fieldName?: string
  filter?: YarnFilter
  valueBy?: 'id' | 'slug'
  onChange?: (value: string) => void
}) => {
  const { data: yarns, isLoading, error } = useYarn(filter)
  const items = yarns?.map((yarn) => ({
    value: valueBy === 'slug' ? yarn.slug : yarn.id,
    label: yarn.name,
  }))

  return (
    <Combobox
      items={items}
      isLoading={isLoading}
      error={error}
      value={value}
      fieldName={fieldName ?? 'yarnId'}
      placeholder="Pilih Benang"
      searchPlaceholder="cari benang ..."
      truncateLimit={40}
      onChange={(val) => onChange?.(val)}
    />
  )
}
