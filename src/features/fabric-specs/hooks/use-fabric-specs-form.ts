import { useCallback, useEffect, useState } from 'react'
import { createId } from '@paralleldrive/cuid2'
import { useNavigate } from '@tanstack/react-router'
import { useFabricSpecMutation } from './use-fabric-specs'
import type { FabricSpec, FabricSpecFormValues } from '@/types/FabricSpec'

export const DEFAULT_FORM_VALUES: FabricSpecFormValues = {
  fabricId: '',
  width: 1,
  length: 1,
  warpYarnId: '',
  weftYarnId: '',
  color: '-',
  cutmarkPerRoll: [{ roll: 1, length: 1 }],
  totalEnds: 1,
  reedWidth: 1.0,
  reedNo: '',
  fringe: 0,
  pickPerInch: 1,
  hasColorLayout: false,
  colorInputType: 'manual',
  manualColorName: '',
  colorDescription: '',
}

export type FabricSpecFormEntry = {
  id: string
  dbId?: string
  formValues: FabricSpecFormValues
}

export const makeNewSpecEntry = (): FabricSpecFormEntry => ({
  id: createId().slice(-7),
  formValues: { ...DEFAULT_FORM_VALUES },
})

/**
 * Gabungkan input warna di form jadi satu string `color` untuk disimpan
 * (format: "<id warna / layout> <keterangan>", atau "-" kalau tidak ada).
 */
export const composeColorValue = (values: FabricSpecFormValues): string => {
  if (!values.hasColorLayout) return '-'
  const desc = values.colorDescription?.trim() ?? ''
  const colorId =
    values.colorInputType === 'layout'
      ? (values.color ?? '')
      : (values.manualColorName ?? '')
  return `${colorId} ${desc}`.trim() || '-'
}

type UseFabricSpecsFormOptions = {
  mode?: 'create' | 'edit'
  initialData?: FabricSpec
}

export const useFabricSpecsForm = ({
  mode = 'create',
  initialData,
}: UseFabricSpecsFormOptions = {}) => {
  const navigate = useNavigate()
  const { createMutation, createManySpecsMutation, updateMutation, isPending } =
    useFabricSpecMutation()

  const getInitialEntries = useCallback((): Array<FabricSpecFormEntry> => {
    if (mode === 'edit' && initialData) {
      const safeColor = initialData.color ?? '-'
      const parts = safeColor.split(' ')
      const colorId = parts[0]
      const description = parts.slice(1).join(' ')

      const isNone = safeColor === '-' || !safeColor
      // Color Layout checking logic will be handled inside component since it depends on hook,
      // but we can initialize with basic assumption
      const isManual = !isNone // We'll default to manual, and fix in component if needed

      return [
        {
          id: createId().slice(-7),
          dbId: initialData.id,
          formValues: {
            ...initialData,
            color: colorId,
            cutmarkPerRoll: initialData.cutmarkPerRoll ?? [
              { roll: 1, length: 1 },
            ],
            hasColorLayout: !isNone,
            // Placeholder — nilai sebenarnya (manual/layout) baru bisa dipastikan
            // di komponen setelah `colorLayouts` selesai di-fetch.
            colorInputType: 'manual',
            manualColorName: isManual ? colorId : '',
            colorDescription: description,
          },
        },
      ]
    }
    return [makeNewSpecEntry()]
  }, [mode, initialData])

  const [entries, setEntries] =
    useState<Array<FabricSpecFormEntry>>(getInitialEntries)

  // Reset entries hanya kalau record yang diedit berganti (id beda).
  // Sebelumnya efek ini jalan setiap identitas `initialData` berubah (mis. data
  // ter-refetch) dan getInitialEntries() membuat `id` entry baru, sehingga card
  // form di-remount dan input yang sudah diubah user kembali ke nilai awal.
  const editedId = mode === 'edit' ? initialData?.id : undefined
  useEffect(() => {
    if (editedId) {
      setEntries(getInitialEntries())
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editedId])

  const updateEntry = useCallback(
    (index: number, values: Partial<FabricSpecFormValues>) => {
      setEntries((prev) => {
        const next = [...prev]
        next[index] = {
          ...next[index],
          formValues: { ...next[index].formValues, ...values },
        }
        return next
      })
    },
    [],
  )

  const addEntry = useCallback(() => {
    setEntries((prev) => [...prev, makeNewSpecEntry()])
  }, [])

  const removeEntry = useCallback((index: number) => {
    if (index === 0) return
    setEntries((prev) => prev.slice(0, index).concat(prev.slice(index + 1)))
  }, [])

  const executeUpdate = useCallback(async () => {
    await Promise.all(
      entries.map(async (entry) => {
        if (entry.dbId) {
          await updateMutation.mutateAsync({
            id: entry.dbId,
            ...entry.formValues,
            color: composeColorValue(entry.formValues),
            reedWidth: Number(entry.formValues.reedWidth),
          })
        }
      }),
    )
    navigate({ to: '/fabric-specs' })
  }, [entries, updateMutation, navigate])

  const executeCreate = useCallback(async () => {
    const payload = entries.map((entry) => {
      return {
        ...entry.formValues,
        color: composeColorValue(entry.formValues),
        reedWidth: Number(entry.formValues.reedWidth),
      }
    })

    if (payload.length === 1) {
      await createMutation.mutateAsync(payload[0])
    } else {
      await createManySpecsMutation.mutateAsync({ entries: payload })
    }
    navigate({ to: '/fabric-specs' })
  }, [entries, createMutation, createManySpecsMutation, navigate])

  const handleSubmit = useCallback(async () => {
    if (mode === 'edit') {
      await executeUpdate()
    } else {
      await executeCreate()
    }
  }, [mode, executeUpdate, executeCreate])

  return {
    entries,
    updateEntry,
    addEntry,
    removeEntry,
    handleSubmit,
    isPending,
  }
}
