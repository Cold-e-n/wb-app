import { useMemo, useState } from 'react'
import { Plus, RotateCw, Trash2 } from 'lucide-react'
import { useFabricConstructionForm } from '../../hooks/use-fabric-constructions-form'
import { FabricConstructionEntryForm } from './fabric-construction-entry-form'
import type {
  FabricConstructionForm,
  FabricConstructionWithRelation,
} from '@/types/FabricConstruction'
import type { FabricSpecWithRelation } from '@/types/FabricSpec'
import { useFabricSpecs } from '@/features/fabric-specs/hooks/use-fabric-specs'
import { calculateUsage, planSectionCounts } from '@/lib/cutmark'
import { cn } from '@/lib/utils'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/confirm-dialog'

export const FabricConstructionsForm = ({
  mode = 'edit',
  initialData,
  parentChain,
  childChain,
}: FabricConstructionForm) => {
  const { data: fabricSpecs } = useFabricSpecs()
  const {
    entries,
    updateEntry,
    addEntry,
    removeEntry,
    resetEntries,
    canAddMore,
    handleSubmit,
    isPending,
  } = useFabricConstructionForm({
    mode,
    initialData: initialData as FabricConstructionWithRelation | undefined,
    parentChain, // Prop chain sekarang diteruskan ke hook
    childChain, // Prop chain sekarang diteruskan ke hook
    initialConeLength: 0,
  })

  // State agar semua form di-expand secara default
  const [expandedCards] = useState<Record<string, boolean>>(() => {
    const initialState: Record<string, boolean> = {}
    // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
    if (entries && entries.length > 0) {
      entries.forEach((entry) => {
        initialState[entry.constructionId] = true // Semua TRUE
      })
    }
    return initialState
  })

  const [resetOpen, setResetopen] = useState(false)

  // const toggleExpand = (id: string, e: React.MouseEvent) => {
  //   e.stopPropagation()
  //   setExpandedCards((prev) => ({
  //     ...prev,
  //     [id]: !prev[id],
  //   }))
  // }

  const handleAddEntryClick = () => {
    addEntry()
  }

  // --- VALIDASI CUTMARK: total roll di kanban harus pas dengan rollCount ---
  const cutmarkIssues = useMemo(() => {
    return entries
      .map((entry, index) => {
        const covered = (entry.formValues.cutMarkSequence ?? [])
          .filter((c) => c.type === 'roll')
          .reduce((sum, c) => sum + c.roll * c.count, 0)
        const target = entry.formValues.rollCount || 0

        return { index, covered, target }
      })
      .filter(({ covered, target }) => covered !== target)
  }, [entries])

  const hasCutmarkIssues = cutmarkIssues.length > 0

  // --- KALKULASI UNTUK SUMMARY CARD ---
  const { initialConeLength, totalUsed, finalRemainder } = useMemo(() => {
    const initialCone = Number(entries[0]?.formValues?.coneLength) || 0
    const used = entries.reduce((acc, entry) => {
      const sCount = Number(entry.formValues.sectionCount) || 0
      const sLength = Number(entry.formValues.sectionLength) || 0
      if (entry.formValues.fabricSpecId && sCount > 0 && sLength > 0) {
        return (
          acc + calculateUsage(sLength, sCount, entry.formValues.warpingMachine)
        )
      }
      return acc + (Number(entry.formValues.totalLength) || 0)
    }, 0)

    return {
      initialConeLength: initialCone,
      totalUsed: used,
      finalRemainder: Math.max(0, initialCone - used),
    }
  }, [entries])

  // Shared sectionCount untuk mode multi-entry:
  // floor(coneLength / total semua sectionLength dari semua entry).
  // Hanya aktif kalau entries > 1 dan semua sectionLength sudah terisi.
  const sharedSectionCount = useMemo(
    () =>
      planSectionCounts(
        Number(entries[0]?.formValues?.coneLength) || 0,
        entries.map((e) => ({
          sectionLength: Number(e.formValues.sectionLength) || 0,
          warpingMachine: e.formValues.warpingMachine,
        })),
      ),
    [entries],
  )

  const planStructureKey = useMemo(
    () =>
      entries
        .map(
          (e) =>
            `${e.formValues.fabricSpecId}:${e.formValues.rollCount}:${e.formValues.warpingMachine}`,
        )
        .join('|'),
    [entries],
  )

  const isOverBudget = initialConeLength > 0 && totalUsed > initialConeLength

  const showSummary = entries.length > 1

  const lengthInfo = (
    <div className="bg-background/50 rounded-lg p-3 border shadow-sm space-y-2">
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Panjang Awal</span>
        <span className="font-mono">
          {initialConeLength.toLocaleString()} m
        </span>
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>Total Terpakai</span>
        <span className="font-mono text-destructive">
          -{totalUsed.toLocaleString()} m
        </span>
      </div>
      <div className="h-px bg-border my-1" />
      <div className="flex justify-between items-center text-sm font-bold pt-1">
        <span className="text-foreground">Sisa Akhir</span>
        <span
          className={cn(
            'font-mono',
            finalRemainder < 2000 ? 'text-destructive' : 'text-primary',
          )}
        >
          {finalRemainder.toLocaleString()} m
        </span>
      </div>
    </div>
  )

  const layoutClass =
    entries.length === 1
      ? 'flex flex-col gap-6'
      : entries.length === 2
        ? 'grid grid-cols-1 xl:grid-cols-2 items-start gap-5'
        : entries.length === 3
          ? 'grid grid-cols-1 xl:grid-cols-3 items-start gap-5'
          : 'grid grid-cols-1 xl:grid-cols-4 items-start gap-5'

  // useEffect(() => {
  //   console.log(
  //     '[plan]',
  //     JSON.stringify({
  //       plan: sharedSectionCount,
  //       entries: entries.map((e, i) => ({
  //         i,
  //         cone: e.formValues.coneLength,
  //         S: e.formValues.sectionCount,
  //         len: e.formValues.sectionLength,
  //         total: e.formValues.totalLength,
  //       })),
  //     }),
  //   )
  // }, [entries, sharedSectionCount])

  return (
    <div className="space-y-6 w-full relative">
      <div
        className={cn(
          'flex flex-col xl:flex-row gap-6 items-start w-full',
          entries.length > 2 && 'xl:px-1',
        )}
      >
        {/* KOLOM KIRI: Daftar Form Kain */}
        <div className={cn('flex-1 min-w-0 w-full gap-4', layoutClass)}>
          {entries.map((entry, index) => {
            const isExpanded = expandedCards[entry.constructionId] ?? true

            return (
              <div key={entry.constructionId} className="min-w-0">
                <Card className="w-full border-border/60 shadow-md relative overflow-hidden transition-all">
                  <div
                    className={cn(
                      'absolute top-0 left-0 right-0 h-0.75',
                      index % 2 ? 'bg-accent' : 'bg-primary',
                    )}
                  />
                  <CardHeader
                    className={cn(
                      'flex flex-row items-center justify-between space-y-0',
                      !isExpanded && 'pb-5',
                    )}
                  >
                    <div className="flex flex-col gap-1.5 pointer-events-none">
                      <CardTitle className="text-lg font-bold flex items-center gap-2 flex-wrap">
                        {`Kain (#${index + 1})`}
                        <span className="text-xs font-mono font-normal bg-muted px-2 py-0.5 rounded text-muted-foreground">
                          ID: {entry.constructionId}
                        </span>
                      </CardTitle>
                    </div>

                    <div className="flex items-center gap-1.5 z-10">
                      {mode === 'create' && index > 0 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation()
                            removeEntry(index)
                          }}
                          className="text-destructive hover:text-destructive! transition-colors h-8 px-2 mr-2"
                        >
                          <Trash2 className="h-4 w-4 sm:mr-1.5" />
                          <span className="hidden sm:inline text-xs">
                            Hapus
                          </span>
                        </Button>
                      )}
                    </div>
                  </CardHeader>

                  {isExpanded && (
                    <CardContent className="pb-6 border-t pt-5 animate-in slide-in-from-top-2 fade-in duration-200">
                      <FabricConstructionEntryForm
                        entry={entry}
                        index={index}
                        onUpdate={(vals) => updateEntry(index, vals)}
                        isEditMode={mode === 'edit'}
                        fabricSpecs={
                          fabricSpecs as unknown as Array<FabricSpecWithRelation>
                        }
                        isSingleEntry={entries.length === 1}
                        showSideBySide={entries.length <= 2}
                        referenceSpecId={
                          index > 0
                            ? entries[0]?.formValues.fabricSpecId
                            : undefined
                        }
                        sharedSectionCount={sharedSectionCount?.[index]}
                        planStructureKey={planStructureKey}
                      />
                    </CardContent>
                  )}
                </Card>
              </div>
            )
          })}
        </div>

        {/* KOLOM KANAN: Summary Card */}
        {showSummary && entries.length >= 2 && (
          <div className="w-full xl:fixed xl:top-20 xl:right-2 xl:w-45 xl:z-30 xl:max-h-[calc(100svh-6rem)] xl:overflow-y-auto">
            {lengthInfo}
          </div>
        )}
        {/*
        {showSummary && entries.length > 4 && (
          <div className="w-full xl:fixed xl:bottom-5 xl:right-6 xl:w-55 xl:z-30 xl:max-h-[calc(100svh-6rem)] xl:overflow-y-auto">
            <Card className="border-primary/20 shadow-lg bg-primary/5">
              <CardHeader className="border-b border-primary/10">
                <CardTitle className="text-sm font-bold text-primary flex items-center gap-2">
                  Ringkasan
                </CardTitle>
              </CardHeader>

              <CardContent className="space-y-5">
                <div className="space-y-3">
                  {entries.map((entry, i) => {
                    const rolls = entry.formValues.rollCount || 1
                    const conesCount = entry.formValues.coneCount || 1
                    const sectionCount =
                      Number(entry.formValues.sectionCount) || 0
                    const sectionLength =
                      Number(entry.formValues.sectionLength) || 0
                    const used =
                      entry.formValues.fabricSpecId &&
                      sectionCount > 0 &&
                      sectionLength > 0
                        ? calculateUsage(
                            sectionLength,
                            sectionCount,
                            entry.formValues.warpingMachine,
                          )
                        : Number(entry.formValues.totalLength) || 0

                    return (
                      <div
                        key={entry.constructionId}
                        className="flex justify-between items-start border-b border-border/50 pb-3 last:border-0 last:pb-0"
                      >
                        <div className="flex flex-col">
                          <span className="text-sm font-semibold text-foreground">
                            Kain #{i + 1} [{rolls} Roll]
                          </span>
                          <span className="text-xs font-jetbrains-mono text-muted-foreground">
                            {conesCount} cones
                          </span>
                          <span className="text-xs font-jetbrains-mono text-muted-foreground">
                            {sectionCount}{' '}
                            {entry.formValues.warpingMachine === 'BENN_KM'
                              ? 'section'
                              : 'beam'}
                          </span>
                          <span className="text-xs font-jetbrains-mono text-muted-foreground">
                            {sectionLength.toLocaleString()} m
                          </span>
                        </div>
                        <div className="flex flex-col items-end">
                          <span className="font-mono text-xs font-medium">
                            {used.toLocaleString()} m
                          </span>

                          <span className="text-[11px] text-muted-foreground">
                            Terpakai
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {lengthInfo}
              </CardContent>
            </Card>
          </div>
        )}*/}
      </div>

      {/* FOOTER ACTIONS (Sticky Bottom) */}
      <div className="sticky bottom-0 z-40 flex flex-wrap items-center justify-between gap-4 border-t bg-background/80 p-4 backdrop-blur-md shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] -mx-4 px-4 sm:mx-0 sm:px-4">
        {mode === 'create' ? (
          <div className="flex gap-5">
            <Button
              type="button"
              variant="outline"
              onClick={handleAddEntryClick}
              className="hover:border-primary hover:bg-primary/5 transition-all"
              disabled={!canAddMore}
            >
              <Plus className="mr-2 h-4 w-4" /> Tambah Kain
            </Button>

            <Button
              className="text-destructive hover:text-destructive!"
              type="button"
              variant="outline"
              onClick={() => setResetopen(true)}
            >
              <RotateCw className="mr-2 h-4 w-4" /> Reset
            </Button>
          </div>
        ) : (
          <div></div> // Spacer untuk edit mode
        )}

        <div className="flex items-center gap-3">
          {hasCutmarkIssues && (
            <div className="text-xs text-destructive font-medium space-y-0.5 text-right">
              {cutmarkIssues.map(({ index, covered, target }) => (
                <div key={index}>
                  Kain #{index + 1}: cutmark {covered}/{target} Roll belum
                  sesuai
                </div>
              ))}
            </div>
          )}

          {isOverBudget && (
            <div className="text-xs text-destructive font-medium text-right">
              Total terpakai ({totalUsed.toLocaleString()} m) melebihi panjang
              cone ({initialConeLength.toLocaleString()} m)
            </div>
          )}

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isPending || hasCutmarkIssues || isOverBudget}
            className="shadow-sm font-semibold"
          >
            {isPending
              ? 'Menyimpan...'
              : mode === 'edit'
                ? 'Simpan Perubahan'
                : 'Buat Konstruksi'}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={resetOpen}
        onOpenChange={setResetopen}
        title="Reset Form"
        desc="Semua data yang sudah diisi akan dihapus."
        cancelBtnText="Batal"
        confirmText="Reset"
        handleConfirm={() => {
          resetEntries()
          setResetopen(false)
        }}
      />
    </div>
  )
}
