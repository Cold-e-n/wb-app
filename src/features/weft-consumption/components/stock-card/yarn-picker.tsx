import * as React from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useWeftSnapshot } from '../../hooks/use-weft-consumption'
import { Combobox } from '@/components/combobox'
import { getWeftYarnNe } from '@/calculations/WeftConsumption'

type YarnPickerProps = {
  /** slug benang yang sedang aktif */
  value?: string
}

/** Pilih benang lalu pindah ke kartu stoknya. Benang tanpa Ne terbaca dinonaktifkan. */
export const YarnPicker = ({ value }: YarnPickerProps) => {
  const snapshot = useWeftSnapshot()
  const navigate = useNavigate()

  const items = React.useMemo(
    () =>
      snapshot.yarns.map((yarn) => {
        const readable = getWeftYarnNe(yarn.name) !== null
        return {
          value: yarn.slug,
          label: readable ? yarn.name : `${yarn.name} (Ne tidak terbaca)`,
          searchValue: yarn.name,
          disabled: !readable,
        }
      }),
    [snapshot.yarns],
  )

  return (
    <Combobox
      items={items}
      value={value}
      placeholder="Pilih benang"
      searchPlaceholder="Cari benang ..."
      truncateLimit={40}
      onChange={(slug) => {
        // Combobox mengirim '' saat item yang sama diklik lagi (toggle off)
        if (!slug) return
        navigate({
          to: '/weft-consumption/stock-card/$slug',
          params: { slug },
        })
      }}
    />
  )
}
