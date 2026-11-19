import { useWeftConsumptionContext } from './weft-consumption-provider'
import type { QuantityUnit } from '@/types/WeftConsumption'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'

export const UnitToggle = () => {
  const { unit, setUnit } = useWeftConsumptionContext()

  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={unit}
      onValueChange={(value) => {
        // Radix mengirim '' saat item yang aktif diklik lagi
        if (value) setUnit(value as QuantityUnit)
      }}
      aria-label="Satuan tampilan"
    >
      <ToggleGroupItem value="cone">Cone</ToggleGroupItem>
      <ToggleGroupItem value="bale">B-C</ToggleGroupItem>
    </ToggleGroup>
  )
}
