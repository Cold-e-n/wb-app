import { useMemo } from 'react'
import { Combobox } from './combobox'
import type { ComboboxItem } from './combobox'
import { useFabric } from '@/features/fabrics/hooks/use-fabric'

interface FabricsComboboxProps {
  value?: string
  fieldName?: string
  onChange?: (value: string, colorLayoutId?: string) => void
  /** Jika diisi, hanya kain dengan id ini yang ditampilkan. */
  allowedFabricIds?: ReadonlySet<string>
}

export const FabricsCombobox = ({
  value = '',
  fieldName = 'fabricName',
  onChange,
  allowedFabricIds,
}: FabricsComboboxProps) => {
  const { data: fabrics, isLoading, error } = useFabric()

  const comboboxItems = useMemo<Array<ComboboxItem>>(() => {
    if (!fabrics) return []

    const visibleFabrics = allowedFabricIds
      ? fabrics.filter((fabric) => allowedFabricIds.has(fabric.id))
      : fabrics

    return visibleFabrics.map((fabric) => ({
      value: fabric.id,
      label: fabric.name,
      searchValue: fabric.name,
      original: fabric,
    }))
  }, [fabrics, allowedFabricIds])

  return (
    <Combobox
      items={comboboxItems}
      value={value}
      fieldName={fieldName}
      isLoading={isLoading}
      error={error}
      truncateLimit={50}
      placeholder="Pilih Kain"
      searchPlaceholder="Cari kain ..."
      emptyText={
        allowedFabricIds
          ? 'Tidak ada kain dengan lusi yang sama'
          : 'Data tidak ditemukan'
      }
      onChange={(newValue, item) => {
        const fabric = item?.original as
          | { colorLayout?: { id: string } }
          | undefined
        onChange?.(newValue, fabric?.colorLayout?.id)
      }}
    />
  )
}
