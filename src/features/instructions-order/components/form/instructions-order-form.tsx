import { useEffect, useState } from 'react'
import { useQueries } from '@tanstack/react-query'
import { Trash2 } from 'lucide-react'
import {
  getConstructionGroup,
  useInstructionOrdersForm,
} from '../../hooks/use-instruction-order-form'
import { InstructionOrderEntryForm } from '../form/instructions-order-entry-form'
import type {
  InstructionOrderConstructionRef,
  InstructionOrderWithRelation,
} from '@/types/InstructionOrder'
import {
  getFabricConstructionByIdQueryOptions,
  useFabricConstructionById,
} from '@/features/fabric-constructions/hooks/use-fabric-constructions'
import { cn, truncate } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

const MAX_ENTRY_COPIES = 10

interface InstructionsOrderFormProps {
  mode?: 'create' | 'edit'
  initialData?: InstructionOrderWithRelation
}

export const InstructionsOrderForm = ({
  mode = 'create',
  initialData,
}: InstructionsOrderFormProps) => {
  const [constructions, setConstructions] = useState<
    Array<InstructionOrderConstructionRef>
  >(() => {
    if (mode === 'edit' && initialData) {
      return [
        {
          id: initialData.fabricConstruction.id,
          warpingMachine: initialData.fabricConstruction.warpingMachine,
          coneCount: initialData.fabricConstruction.coneCount,
          rollCount: initialData.fabricConstruction.rollCount,
          sectionCount: initialData.fabricConstruction.sectionCount,
          sectionLength: initialData.fabricConstruction.sectionLength,
          creelCount: initialData.fabricConstruction.creelCount ?? 1,
          spareEnds: initialData.fabricConstruction.spareEnds,
          coneLength: initialData.fabricConstruction.coneLength,
          cutmarkValue: initialData.fabricConstruction.cutmarkValue,
          parentConstructionId:
            initialData.fabricConstruction.parentConstructionId,
          fabricSpec: {
            fabric: {
              name:
                initialData.fabricConstruction.fabricSpec?.fabric?.name ?? '',
            },
            warpYarn: {
              name:
                initialData.fabricConstruction.fabricSpec?.warpYarn?.name ?? '',
            },
          },
          specSnapshot:
            typeof initialData.fabricConstruction.specSnapshot === 'string'
              ? JSON.parse(initialData.fabricConstruction.specSnapshot)
              : initialData.fabricConstruction.specSnapshot,
          beamWidth: initialData.fabricConstruction.beamWidth,
        },
      ]
    }
    return []
  })

  // Jumlah entry dengan construction yang sama (hanya single construction).
  // Disimpan sebagai string supaya input bisa dikosongkan saat mengetik.
  const [copyCountInput, setCopyCountInput] = useState('1')
  const parsedCopyCount = Math.floor(Number(copyCountInput))
  const copyCount = Number.isFinite(parsedCopyCount)
    ? Math.min(MAX_ENTRY_COPIES, Math.max(1, parsedCopyCount))
    : 1
  const canSetEntryCount = mode === 'create' && constructions.length === 1
  const isMoTs = constructions[0]?.warpingMachine === 'MO_TS'

  const {
    entries,
    isRollModified,
    updateEntry,
    removeEntry,
    handleSubmit,
    isPending,
  } = useInstructionOrdersForm({
    mode,
    initialData,
    constructions,
    copyCount: canSetEntryCount ? copyCount : 1,
  })

  // Construction yang dipilih user di combobox entry 0 — udah otomatis
  // ke-sync ke entries[0] lewat onUpdate di InstructionOrderEntryForm,
  // jadi tinggal dibaca dari sini buat trigger resolve chain-nya.
  const pickedConstructionId =
    mode === 'create' ? entries[0]?.formValues.fabricConstructionId : ''

  // ASUMSI: useFabricConstructionById(id) mengembalikan object yang juga
  // include `hasChildren`/`effectedChildren`, selain `warpingMachine`/
  // `coneCount`.
  const { data: pickedConstruction } = useFabricConstructionById(
    pickedConstructionId || '',
  )

  // effectedChildren dari getFabricConstructionById cuma { id, constructionId }
  // (lightweight chain pointer), BUKAN full record — warpingMachine &
  // coneCount tiap child harus di-fetch terpisah.
  const childIds = (pickedConstruction?.effectedChildren ?? []).map((c) => c.id)

  const childQueries = useQueries({
    queries: childIds.map((id) => getFabricConstructionByIdQueryOptions(id)),
  })

  const childrenReady =
    childIds.length === 0 || childQueries.every((q) => q.data)

  useEffect(() => {
    if (mode !== 'create') return
    if (!pickedConstruction) return
    if (pickedConstruction.id !== pickedConstructionId) return // hasil query stale
    if (!childrenReady) return // tunggu semua detail child kebaca dulu

    const chain: Array<InstructionOrderConstructionRef> = [
      {
        id: pickedConstruction.id,
        warpingMachine: pickedConstruction.warpingMachine,
        coneCount: pickedConstruction.coneCount,
        rollCount: pickedConstruction.rollCount,
        sectionCount: pickedConstruction.sectionCount,
        sectionLength: pickedConstruction.sectionLength,
        creelCount: pickedConstruction.creelCount ?? 1,
        spareEnds: pickedConstruction.spareEnds,
        coneLength: pickedConstruction.coneLength,
        cutmarkValue: pickedConstruction.cutmarkValue,
        parentConstructionId: pickedConstruction.parentConstructionId,
        fabricSpec: {
          fabric: {
            name: pickedConstruction.fabricSpec?.fabric?.name ?? '',
          },
          warpYarn: {
            name: pickedConstruction.fabricSpec?.warpYarn?.name ?? '',
          },
        },
        specSnapshot:
          typeof pickedConstruction.specSnapshot === 'string'
            ? JSON.parse(pickedConstruction.specSnapshot)
            : pickedConstruction.specSnapshot,
        beamWidth: pickedConstruction.beamWidth,
      },
      ...childQueries.map((q) => ({
        id: q.data!.id,
        warpingMachine: q.data!.warpingMachine,
        coneCount: q.data!.coneCount,
        rollCount: q.data!.rollCount,
        sectionCount: q.data!.sectionCount,
        sectionLength: q.data!.sectionLength,
        creelCount: q.data!.creelCount ?? 1,
        spareEnds: q.data!.spareEnds,
        coneLength: q.data!.coneLength,
        cutmarkValue: q.data!.cutmarkValue,
        parentConstructionId: q.data!.parentConstructionId,
        fabricSpec: {
          fabric: {
            name: q.data!.fabricSpec?.fabric?.name ?? '',
          },
          warpYarn: {
            name: q.data!.fabricSpec?.warpYarn?.name ?? '',
          },
        },
        specSnapshot:
          typeof q.data!.specSnapshot === 'string'
            ? JSON.parse(q.data!.specSnapshot)
            : q.data!.specSnapshot,
        beamWidth: q.data!.beamWidth,
      })),
    ]

    setConstructions((prev) => {
      const isSame =
        prev.length === chain.length &&
        prev.every((c, i) => c.id === chain[i].id)
      return isSame ? prev : chain
    })
  }, [
    pickedConstruction,
    pickedConstructionId,
    mode,
    childrenReady,
    childQueries,
  ])

  const onSubmit = async () => {
    if (isPending) return
    try {
      await handleSubmit()
    } catch {
      // error toast sudah ditampilkan oleh mutation hook, gak perlu diulang
    }
  }

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault()
        onSubmit()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onSubmit, isPending])

  return (
    <div className="w-full relative space-y-6">
      <div className="flex flex-col xl:flex-row gap-6 items-start w-full">
        <div
          className={cn(
            'min-w-0 w-full grid gap-6',
            entries.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1',
          )}
        >
          {entries.map((entry, index) => {
            // Group boundary (construction sama + copy sama)
            const { start: groupStart, end: groupEnd } = getConstructionGroup(
              entries,
              index,
            )

            const groupSize = groupEnd - groupStart + 1
            const isRollSplitChain =
              entry.construction.warpingMachine === 'MO_TS'
            const totalRoll = entries[groupStart].construction.rollCount

            // Per-entry max roll untuk roll-split:
            // budget = totalRoll - jumlah roll entry di atas (dalam grup)
            // max = budget - downstreamCount (tiap entry downstream min 1)
            let rollSplitMaxRoll: number | undefined
            if (isRollSplitChain) {
              const upstreamSum = entries
                .slice(groupStart, index)
                .reduce(
                  (sum, e) =>
                    sum + (e.formValues.instructionContent?.rollCount ?? 0),
                  0,
                )
              const budget = totalRoll - upstreamSum
              const downstreamCount = groupEnd - index
              rollSplitMaxRoll = Math.max(1, budget - downstreamCount)
            }

            return (
              <div className="relative" key={entry.entryId}>
                <Card className="w-full border-border/60 shadow-md transition-all duration-300 relative overflow-hidden">
                  <div
                    className={cn(
                      'absolute top-0 left-0 right-0 h-0.75',
                      index === 0 ? 'bg-primary' : 'bg-accent',
                    )}
                  />
                  <CardHeader
                    className={cn(
                      'flex flex-row items-center justify-between space-y-0',
                    )}
                  >
                    <div className="flex flex-col gap-1.5">
                      <CardTitle className="text-lg font-bold flex items-center gap-2 flex-wrap">
                        {entries.length === 1
                          ? 'Form Instruksi'
                          : `Form Instruksi #${index + 1}`}
                        <span className="text-xs font-mono font-normal bg-muted px-2 py-0.5 rounded text-primary">
                          ID: {truncate(entry.entryId, 7)}
                        </span>
                      </CardTitle>
                    </div>

                    {index === 0 && canSetEntryCount && (
                      <div
                        className="flex flex-col items-end gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-2">
                          <label
                            htmlFor="entry-count"
                            className="text-xs font-medium text-muted-foreground whitespace-nowrap"
                            title={`Buat beberapa instruksi dengan construction yang sama (maks. ${MAX_ENTRY_COPIES})`}
                          >
                            Jumlah Entry
                          </label>
                          <Input
                            id="entry-count"
                            type="number"
                            min={1}
                            max={MAX_ENTRY_COPIES}
                            value={copyCountInput}
                            onChange={(e) => setCopyCountInput(e.target.value)}
                            onBlur={() => setCopyCountInput(String(copyCount))}
                            disabled={isRollModified}
                            className="h-8 w-16 text-center font-jetbrains-mono"
                          />
                        </div>
                        {(isRollModified || (isMoTs && copyCount > 1)) && (
                          <p className="max-w-56 text-right text-[11px] leading-tight text-muted-foreground">
                            {isRollModified
                              ? 'Dinonaktifkan karena jumlah roll diubah dari default construction.'
                              : 'Jumlah roll dikunci sesuai construction.'}
                          </p>
                        )}
                      </div>
                    )}

                    {groupSize > 1 && index !== 0 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={(e) => {
                          e.stopPropagation()
                          removeEntry(index)
                        }}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive transition-colors h-8 px-2"
                        title="Hapus form instruksi ini"
                      >
                        <Trash2 className="h-4 w-4 sm:mr-1.5" />
                        <span className="hidden sm:inline text-xs">Hapus</span>
                      </Button>
                    )}
                  </CardHeader>

                  <CardContent className="pb-6 border-t pt-5 animate-in slide-in-from-top-2 fade-in duration-200">
                    <InstructionOrderEntryForm
                      key={entry.entryId}
                      entry={entry}
                      index={index}
                      mode={mode}
                      groupSize={groupSize}
                      isRollSplitChain={isRollSplitChain}
                      rollSplitMaxRoll={rollSplitMaxRoll}
                      isRollLocked={canSetEntryCount && copyCount > 1}
                      onUpdate={(values) => updateEntry(index, values)}
                    />
                  </CardContent>
                </Card>
              </div>
            )
          })}
        </div>
      </div>

      {/* Footer */}
      <div className="sticky bottom-0 z-40 flex flex-wrap items-center justify-end gap-4 border-t bg-background/80 p-4 backdrop-blur-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] -mx-4 px-4 sm:mx-0 sm:px-4">
        <Button
          type="submit"
          onClick={onSubmit}
          disabled={isPending}
          className="shadow-sm font-semibold flex items-center gap-2"
        >
          {isPending
            ? 'Menyimpan...'
            : mode === 'edit'
              ? 'Simpan Perubahan'
              : 'Buat Instruksi'}
        </Button>
      </div>
    </div>
  )
}
