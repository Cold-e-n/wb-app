import { useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { toast } from 'sonner'
import { useColorLayoutMutation } from '../hooks/use-color-layout'
import {
  buildColorContent,
  validateColorLayoutEntry,
} from '../hooks/use-color-layout-form'
import { ColorLayoutEntryForm } from './color-layout-form'
import type { ColorContent, ColorLayoutFormValues } from '@/types/ColorLayout'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

type ColorLayoutEditFormProps = {
  initialData: {
    id: string
    fabricId: string
    colorContent: ColorContent
  }
}

const parseInitialValues = (
  initialData: ColorLayoutEditFormProps['initialData'],
): ColorLayoutFormValues => {
  const content = initialData.colorContent
  return {
    fabric: initialData.fabricId,
    // Bug fix: restore saved type instead of hardcoding 'single'
    type: (content.type as 'single' | 'double' | 'triple') || 'single',
    color1: content.color?.[0] || '',
    color2: content.color?.[1] || '',
    colorDistance: content.colorDistance || 1,
    colorPairDistance: content.colorPairDistance || 1,
    colorCount: content.colorCount || 1,
    isEdgeTriple: !!content.edgeTriple,
    edgeTripleColor: content.edgeTriple?.color || '',
    isIn: !!content.IN,
    isOut: !!content.OUT,
    colorInCount: content.IN?.count || 1,
    colorIn: content.IN?.color || [],
    colorInDistance: content.IN?.distance || 0,
    colorOutCount: content.OUT?.count || 1,
    colorOut: content.OUT?.color || [],
    colorOutDistance: content.OUT?.distance || 0,
  }
}

/**
 * Edit form for a single color layout.
 * Uses the same card + sticky-footer UI as ColorLayoutsForm (create mode).
 */
export const ColorLayoutEditForm = ({
  initialData,
}: ColorLayoutEditFormProps) => {
  const navigate = useNavigate()
  const { updateMutation, isPending } = useColorLayoutMutation()

  // Compute once per initialData; stable reference for comparisons
  const initialValues = useMemo(
    () => parseInitialValues(initialData),
    [initialData],
  )

  // useRef so latest values survive re-renders without stale closures
  const latestValuesRef = useRef<ColorLayoutFormValues>(initialValues)

  const [isExpanded, setIsExpanded] = useState(true)
  const [isDirty, setIsDirty] = useState(false)

  const handleUpdate = (values: ColorLayoutFormValues) => {
    latestValuesRef.current = values
    // Mark dirty only if values actually differ from initial
    setIsDirty(JSON.stringify(values) !== JSON.stringify(initialValues))
  }

  const handleSubmit = async () => {
    const value = latestValuesRef.current

    // Validate before mutating
    const error = validateColorLayoutEntry(value)
    if (error) {
      toast.error('Data tidak lengkap', { description: error })
      return
    }

    const colorContent = buildColorContent(value)

    await updateMutation.mutateAsync({
      id: initialData.id,
      fabricId: value.fabric,
      colorContent,
    })

    navigate({ to: '/color-layouts' })
  }

  return (
    <div className="space-y-6 w-full relative">
      <Card className="w-full border-border/60 shadow-md relative overflow-hidden transition-all">
        {/* Accent bar */}
        <div className="absolute top-0 left-0 right-0 h-0.75 bg-primary" />

        <CardHeader
          onClick={() => setIsExpanded((v) => !v)}
          className={cn(
            'flex flex-row items-center justify-between space-y-0 cursor-pointer hover:bg-muted/30 transition-colors',
            !isExpanded && 'pb-5',
          )}
        >
          <div className="flex flex-col gap-1.5 pointer-events-none">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              Detail Layout
              {isDirty && (
                <span
                  className="inline-block h-2 w-2 rounded-full bg-amber-400"
                  title="Ada perubahan yang belum disimpan"
                />
              )}
            </CardTitle>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 text-muted-foreground z-10"
            onClick={(e) => {
              e.stopPropagation()
              setIsExpanded((v) => !v)
            }}
          >
            {isExpanded ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </Button>
        </CardHeader>

        {isExpanded && (
          <CardContent className="pb-6 border-t pt-5 animate-in slide-in-from-top-2 fade-in duration-200">
            <ColorLayoutEntryForm
              formValues={initialValues}
              onUpdate={handleUpdate}
            />
          </CardContent>
        )}
      </Card>

      {/* Sticky Footer */}
      <div className="sticky bottom-0 z-40 flex flex-wrap items-center justify-end gap-4 border-t bg-background/80 p-4 backdrop-blur-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] -mx-4 px-4 sm:mx-0 sm:px-4">
        <Button
          type="button"
          onClick={handleSubmit}
          disabled={isPending || !isDirty}
          className="shadow-sm font-semibold"
        >
          {isPending ? 'Menyimpan...' : 'Simpan Perubahan'}
        </Button>
      </div>
    </div>
  )
}

/**
 * Alias kept for backward-compat with existing imports.
 * @deprecated Use ColorLayoutEditForm directly.
 */
export const ColorLayoutForm = ColorLayoutEditForm
