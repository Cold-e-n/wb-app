import { useCallback, useState } from 'react'
import { createId } from '@paralleldrive/cuid2'
import { useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useColorLayoutMutation } from './use-color-layout'
import type { ColorLayoutFormValues } from '@/types/ColorLayout'

export const DEFAULT_COLOR_LAYOUT_FORM_VALUES: ColorLayoutFormValues = {
  fabric: '',
  type: 'single',
  color1: '',
  color2: '',
  colorDistance: 1,
  colorPairDistance: 1,
  colorCount: 1,
  isEdgeTriple: false,
  edgeTripleColor: '',
  isIn: false,
  isOut: false,
  colorInCount: 1,
  colorIn: [],
  colorInDistance: 0,
  colorOutCount: 0,
  colorOut: [],
  colorOutDistance: 0,
}

export type ColorLayoutFormEntry = {
  id: string
  formValues: ColorLayoutFormValues
}

export const makeNewColorLayoutEntry = (): ColorLayoutFormEntry => ({
  id: createId().slice(-7),
  formValues: { ...DEFAULT_COLOR_LAYOUT_FORM_VALUES },
})

type UseColorLayoutFormOptions = {
  mode?: 'create' | 'edit'
}

/**
 * Builds the colorContent payload from form values,
 * matching the logic inside color-layout-form.tsx onSubmit.
 */
export const buildColorContent = (value: ColorLayoutFormValues) => {
  return {
    type: value.type,
    ...(value.type === 'single' || value.type === 'triple'
      ? {
          color: [value.color1 ?? ''],
          colorDistance: value.colorDistance,
          colorCount: value.colorCount,
        }
      : {}),
    ...(value.type === 'double'
      ? {
          color: [value.color1 ?? '', value.color2 ?? ''],
          colorDistance: value.colorDistance,
          colorPairDistance: value.colorPairDistance,
          colorCount: value.colorCount,
        }
      : {}),
    ...(value.type === 'double' && value.isEdgeTriple && value.edgeTripleColor
      ? {
          edgeTriple: {
            color: value.edgeTripleColor,
          },
        }
      : {}),
    ...(value.isIn && {
      IN: {
        color: value.colorIn ?? [],
        distance: value.colorInDistance ?? 0,
        count: value.colorInCount ?? 1,
      },
    }),
    ...(value.isOut && {
      OUT: {
        color: value.colorOut ?? [],
        distance: value.colorOutDistance ?? 0,
        count: value.colorOutCount ?? 1,
      },
    }),
  }
}

/**
 * Validates a single entry's form values.
 * Returns an error message string if invalid, undefined if valid.
 */
export const validateColorLayoutEntry = (
  values: ColorLayoutFormValues,
  index?: number,
): string | undefined => {
  const label = index !== undefined ? ` (Layout #${index + 1})` : ''

  if (!values.fabric || values.fabric.trim() === '') {
    return `Kain harus dipilih${label}`
  }

  if (values.type === 'single' || values.type === 'triple') {
    if (!values.color1 || values.color1.trim() === '') {
      return `Benang warna harus dipilih${label}`
    }
  }

  if (values.type === 'double') {
    if (!values.color1 || values.color1.trim() === '') {
      return `Benang Warna 1 harus dipilih${label}`
    }
    if (!values.color2 || values.color2.trim() === '') {
      return `Benang Warna 2 harus dipilih${label}`
    }
  }

  return undefined
}

export const useColorLayoutForm = ({
  mode = 'create',
}: UseColorLayoutFormOptions = {}) => {
  const navigate = useNavigate()
  const { createMutation, createManyMutation, isPending } =
    useColorLayoutMutation()

  const [entries, setEntries] = useState<Array<ColorLayoutFormEntry>>([
    makeNewColorLayoutEntry(),
  ])

  const updateEntry = useCallback(
    (index: number, values: Partial<ColorLayoutFormValues>) => {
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
    setEntries((prev) => [...prev, makeNewColorLayoutEntry()])
  }, [])

  const removeEntry = useCallback((index: number) => {
    if (index === 0) return
    setEntries((prev) => prev.slice(0, index).concat(prev.slice(index + 1)))
  }, [])

  const handleSubmit = useCallback(async () => {
    if (mode !== 'create') return

    // Validate all entries before submitting
    for (let i = 0; i < entries.length; i++) {
      const error = validateColorLayoutEntry(
        entries[i].formValues,
        entries.length > 1 ? i : undefined,
      )
      if (error) {
        toast.error('Data tidak lengkap', { description: error })
        return
      }
    }

    const payload = entries.map((entry) => ({
      fabricId: entry.formValues.fabric,
      colorContent: buildColorContent(entry.formValues),
    }))

    if (payload.length === 1) {
      await createMutation.mutateAsync({
        fabricId: payload[0].fabricId,
        colorContent: payload[0].colorContent,
      })
    } else {
      await createManyMutation.mutateAsync({ entries: payload })
    }

    navigate({ to: '/color-layouts' })
  }, [mode, entries, createMutation, createManyMutation, navigate])

  return {
    entries,
    updateEntry,
    addEntry,
    removeEntry,
    handleSubmit,
    isPending,
  }
}
