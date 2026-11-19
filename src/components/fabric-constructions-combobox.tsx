import * as React from 'react'
import { Combobox, HighlightText } from './combobox'
import type { ComboboxItem } from './combobox'
import { getWarpingMachineLabel } from '@/lib/utils'
import { useFabricConstructions } from '@/features/fabric-constructions/hooks/use-fabric-constructions'

interface FabricConstructionsComboboxProps {
  value?: string
  fieldName?: string
  disabled?: boolean
  onChange?: (value: string) => void
}

export const FabricConstructionsCombobox = ({
  value = '',
  fieldName = 'fabricConstructionId',
  disabled = false,
  onChange,
}: FabricConstructionsComboboxProps) => {
  const { data: constructions, isLoading, error } = useFabricConstructions()

  const comboboxItems = React.useMemo<Array<ComboboxItem>>(() => {
    return constructions.map((c) => ({
      value: c.id,
      label: (searchTerm: string) => (
        <div className="flex flex-1 items-center justify-between gap-2">
          <span className="truncate">
            <HighlightText
              text={c.fabricSpec.fabric.name}
              highlight={searchTerm}
            />{' '}
            <span className="text-primary font-jetbrains-mono">
              ({c.rollCount}R)
            </span>
          </span>
          <span className="text-primary font-jetbrains-mono shrink-0">
            [{getWarpingMachineLabel(c.warpingMachine)}] | (#
            <HighlightText text={c.constructionId} highlight={searchTerm} />)
          </span>
        </div>
      ),
      searchValue: `${c.fabricSpec.fabric.name} ${c.constructionId}`,
      original: c,
    }))
  }, [constructions])

  return (
    <Combobox
      items={comboboxItems}
      value={value}
      fieldName={fieldName}
      disabled={disabled || isLoading}
      isLoading={isLoading}
      error={error}
      placeholder="Pilih Konstruksi Kain"
      searchPlaceholder="Cari konstruksi kain ..."
      emptyText="Data tidak ditemukan"
      onChange={(newValue) => onChange?.(newValue)}
    />
  )
}
