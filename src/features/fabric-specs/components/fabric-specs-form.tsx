import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react'
import { useFabricSpecsForm } from '../hooks/use-fabric-specs-form'
import { FabricSpecEntryForm } from './form/fabric-spec-entry-form'
import type { FabricSpecForm } from '@/types/FabricSpec'
import { useColorLayout } from '@/features/color-layout/hooks/use-color-layout'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export const FabricSpecsForm = ({
  mode = 'create',
  initialData,
}: FabricSpecForm) => {
  const { data: colorLayouts } = useColorLayout()
  const {
    entries,
    updateEntry,
    addEntry,
    removeEntry,
    handleSubmit,
    isPending,
  } = useFabricSpecsForm({
    mode,
    initialData,
  })

  // Expand state for cards
  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>(
    () => {
      const initialState: Record<string, boolean> = {}
      if (entries && entries.length > 0) {
        entries.forEach((entry) => {
          initialState[entry.id] = true
        })
      }
      return initialState
    },
  )

  const toggleExpand = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setExpandedCards((prev) => ({
      ...prev,
      [id]: !prev[id],
    }))
  }

  const handleAddEntryClick = () => {
    addEntry()
  }

  return (
    <div className="space-y-6 w-full relative">
      <div
        className={cn(
          'flex flex-col gap-6 items-start w-full',
          entries.length > 2 && 'xl:px-10',
        )}
      >
        <div
          className={cn(
            'flex-1 min-w-0 w-full gap-4',
            entries.length > 1
              ? 'grid grid-cols-1 xl:grid-cols-2 items-start gap-5'
              : 'flex flex-col gap-6',
          )}
        >
          {entries.map((entry, index) => {
            const isExpanded = expandedCards[entry.id] ?? true

            return (
              <div key={entry.id}>
                <Card className="w-full border-border/60 shadow-md relative overflow-hidden transition-all">
                  <div
                    className={cn(
                      'absolute top-0 left-0 right-0 h-0.75',
                      index === 0 ? 'bg-primary' : 'bg-emerald-500',
                    )}
                  />
                  <CardHeader
                    onClick={(e) => toggleExpand(entry.id, e)}
                    className={cn(
                      'flex flex-row items-center justify-between space-y-0 cursor-pointer hover:bg-muted/30 transition-colors',
                      !isExpanded && 'pb-5',
                    )}
                  >
                    <div className="flex flex-col gap-1.5 pointer-events-none">
                      <CardTitle className="text-lg font-bold flex items-center gap-2 flex-wrap">
                        {`Spek Kain (#${index + 1})`}
                      </CardTitle>
                    </div>

                    <div className="flex items-center gap-1.5 z-10">
                      {mode === 'create' && index > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            removeEntry(index)
                          }}
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive transition-colors h-8 px-2 mr-2"
                        >
                          <Trash2 className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline text-xs">
                            Hapus
                          </span>
                        </Button>
                      )}
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-muted-foreground"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="pb-6 border-t pt-5 animate-in slide-in-from-top-2 fade-in duration-200">
                      <FabricSpecEntryForm
                        entry={entry}
                        index={index}
                        onUpdate={(vals) => updateEntry(index, vals)}
                        isEditMode={mode === 'edit'}
                        colorLayouts={colorLayouts}
                      />
                    </CardContent>
                  )}
                </Card>
              </div>
            )
          })}
        </div>
      </div>

      <div className="sticky bottom-0 z-40 flex flex-wrap items-center justify-between gap-4 border-t bg-background/80 p-4 backdrop-blur-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] -mx-4 px-4 sm:mx-0 sm:px-4">
        {mode === 'create' ? (
          <Button
            type="button"
            variant="outline"
            onClick={handleAddEntryClick}
            className="hover:border-primary hover:bg-primary/5 transition-all"
          >
            <Plus className="mr-2 h-4 w-4" /> Tambah Spek
          </Button>
        ) : (
          <div></div> // Spacer
        )}

        <div className="flex items-center gap-3">
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending}
            className="shadow-sm font-semibold"
          >
            {isPending
              ? 'Menyimpan...'
              : mode === 'edit'
                ? 'Simpan Perubahan'
                : 'Simpan Spesifikasi'}
          </Button>
        </div>
      </div>
    </div>
  )
}
