import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createId } from '@paralleldrive/cuid2'
import { Minus, Plus, X } from 'lucide-react'
import type { CutmarkChunk, CutmarkItem } from '@/types/Cutmark'
import { cn } from '@/lib/utils'

import {
  KanbanBoard,
  KanbanBoardCard,
  KanbanBoardCardButton,
  KanbanBoardCardDescription,
  KanbanBoardCardTitle,
  KanbanBoardColumn,
  KanbanBoardColumnButton,
  KanbanBoardColumnFooter,
  KanbanBoardColumnHeader,
  KanbanBoardColumnList,
  KanbanBoardColumnListItem,
  KanbanBoardColumnTitle,
  KanbanBoardProvider,
} from '@/components/ui/kanban'

interface CardData {
  id: string
  title: string
  description: string
  meta: CutmarkChunk
}

interface ColumnData {
  id: string
  title: string
  cards: Array<CardData>
}

interface CutMarkKanbanProps {
  initialRolls: Array<CutmarkChunk>
  testTying: number
  testStretching: Array<number>
  availableCutmarks: Array<CutmarkItem>
  targetRollCount: number
  onChange: (value: {
    sequence: Array<CutmarkChunk>
    formula: string
    coveredRolls: number
    isRollCountValid: boolean
  }) => void
}

const buildFormula = (cols: Array<ColumnData>): string => {
  return cols
    .flatMap((c) => c.cards)
    .map((card) => {
      const { type, length, count } = card.meta
      if (type === 'test-tying' || type === 'test-stretching') {
        return `${length}m`
      }
      return `( ${Number(length).toLocaleString('en-US')}m x ${count} )`
    })
    .join(' + ')
}

const buildSequence = (cols: Array<ColumnData>): Array<CutmarkChunk> => {
  return cols.flatMap((c) =>
    c.cards.map((card) => ({
      id: card.meta.id,
      roll: card.meta.roll,
      length: card.meta.length,
      count: card.meta.count,
      type: card.meta.type,
    })),
  )
}

const buildRollDescription = (chunk: CutmarkChunk): string =>
  `Panjang: ${chunk.length.toLocaleString('en-US')}m\nJumlah: ${chunk.count}x`

const makeRollCard = (chunk: CutmarkChunk): CardData => ({
  id: chunk.id,
  title: `Cutmark: ${chunk.roll} Roll`,
  description: buildRollDescription(chunk),
  meta: { ...chunk, type: 'roll' as const },
})

const computeCoveredRolls = (cols: Array<ColumnData>): number =>
  cols
    .flatMap((c) => c.cards)
    .filter((card) => card.meta.type === 'roll')
    .reduce((sum, card) => sum + card.meta.roll * card.meta.count, 0)

const makeTestTyingCard = (length: number): CardData => {
  return {
    id: 'test-tying',
    title: 'Test Tying',
    description: `Panjang: ${length}m`,
    meta: { id: 'test-tying', roll: 0, length, count: 1, type: 'test-tying' },
  }
}

const makeTestStretchingCard = (length: number, i: number): CardData => {
  return {
    id: `test-stretching-${i}`,
    title: `Test Stretching ${i + 1}`,
    description: `${length}m`,
    meta: {
      id: `test-stretching-${i}`,
      type: 'test-stretching',
      length,
      count: 1,
      roll: 0,
    },
  }
}

export const CutMarkKanban = ({
  initialRolls,
  testTying,
  testStretching,
  availableCutmarks,
  targetRollCount,
  onChange,
}: CutMarkKanbanProps) => {
  const [columns, setColumns] = useState<Array<ColumnData>>([])
  const isInitialized = useRef(false)

  const notifyChange = useCallback(
    (updatedColumns: Array<ColumnData>) => {
      const covered = computeCoveredRolls(updatedColumns)
      onChange({
        sequence: buildSequence(updatedColumns),
        formula: buildFormula(updatedColumns),
        coveredRolls: covered,
        isRollCountValid: covered === targetRollCount,
      })
    },
    [onChange, targetRollCount],
  )

  // Effect 1: Inisialisasi awal saat komponen dimuat atau initialRolls berubah
  useEffect(() => {
    const newColumns: Array<ColumnData> = [
      {
        id: 'col-cutmark',
        title: 'Item Cutmark',
        cards: [
          makeTestTyingCard(testTying),
          ...initialRolls.map((r) => makeRollCard(r)),
          ...testStretching.map((length, i) =>
            makeTestStretchingCard(length, i),
          ),
        ],
      },
    ]

    setColumns(newColumns)
    isInitialized.current = true
  }, [initialRolls])

  // Effect 2: Sinkronisasi adaptif saat nilai testTying atau jumlah array testStretching berubah
  useEffect(() => {
    if (!isInitialized.current) return

    setColumns((prev) => {
      return prev.map((col) => {
        let stretchingCount = 0

        // Filter kartu lama, buang yang melebihi jumlah testStretching baru
        let newCards = col.cards.filter((card) => {
          if (card.meta.type !== 'test-stretching') return true
          const keep = stretchingCount < testStretching.length
          stretchingCount++
          return keep
        })

        // Perbarui nilai panjang meter berdasarkan urutan tampilannya
        stretchingCount = 0
        newCards = newCards.map((card) => {
          if (card.meta.type === 'test-tying') {
            return {
              ...card,
              description: `Panjang: ${testTying}m`,
              meta: { ...card.meta, length: testTying },
            }
          }
          if (card.meta.type === 'test-stretching') {
            const newLength = testStretching[stretchingCount]
            const idx = stretchingCount
            stretchingCount++
            return {
              ...card,
              id: `test-stretching-${idx}`,
              title: `Test Stretching ${idx + 1}`,
              description: `Panjang: ${newLength}m`,
              meta: {
                ...card.meta,
                id: `test-stretching-${idx}`,
                length: newLength,
              },
            }
          }
          return card
        })

        // Jika ada item baru ditambahkan di form, buatkan kartu baru di posisi bawah
        for (let i = stretchingCount; i < testStretching.length; i++) {
          newCards.push(makeTestStretchingCard(testStretching[i], i))
        }

        return { ...col, cards: newCards }
      })
    })
  }, [testTying, testStretching])

  // Effect 3: Amankan notifikasi ke parent agar berjalan terpusat
  useEffect(() => {
    if (!isInitialized.current) return
    notifyChange(columns)
  }, [columns, notifyChange])

  const handleAdjustRollCount = useCallback((cardId: string, delta: number) => {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.map((card) => {
          if (card.id !== cardId || card.meta.type !== 'roll') return card
          const nextMeta = {
            ...card.meta,
            count: Math.max(1, card.meta.count + delta),
          }
          return {
            ...card,
            description: buildRollDescription(nextMeta),
            meta: nextMeta,
          }
        }),
      })),
    )
  }, [])

  const handleRemoveRollCard = useCallback((cardId: string) => {
    setColumns((prev) =>
      prev.map((col) => ({
        ...col,
        cards: col.cards.filter(
          (card) => !(card.id === cardId && card.meta.type === 'roll'),
        ),
      })),
    )
  }, [])

  const handleAddRollCard = useCallback((item: CutmarkItem) => {
    setColumns((prev) =>
      prev.map((col) => {
        if (col.id !== 'col-cutmark') return col
        const newCard = makeRollCard({
          id: createId(),
          roll: item.roll,
          length: item.length,
          count: 1,
          type: 'roll',
        })
        // Sisipkan sebelum kartu test-stretching, biar rolls tetap ngumpul
        // di tengah (setelah test-tying, sebelum test-stretching).
        const insertAt = col.cards.findIndex(
          (c) => c.meta.type === 'test-stretching',
        )
        const newCards = [...col.cards]
        if (insertAt === -1) {
          newCards.push(newCard)
        } else {
          newCards.splice(insertAt, 0, newCard)
        }
        return { ...col, cards: newCards }
      }),
    )
  }, [])

  const coveredRolls = useMemo(() => computeCoveredRolls(columns), [columns])
  const isRollCountValid = coveredRolls === targetRollCount

  const handleDropOverColumn = (columnId: string, cardDataStr: string) => {
    const cardData = JSON.parse(cardDataStr) as CardData
    setColumns((prev) => {
      let updated = prev.map((col) => ({
        ...col,
        cards: col.cards.filter((c) => c.id !== cardData.id),
      }))
      updated = updated.map((col) => {
        if (
          col.id === columnId &&
          !col.cards.some((c) => c.id === cardData.id)
        ) {
          return { ...col, cards: [...col.cards, cardData] }
        }
        return col
      })
      return updated
    })
  }

  const handleDropOverListItem = (
    columnId: string,
    targetCardId: string,
    dropDirection: 'none' | 'top' | 'bottom',
    cardDataStr: string,
  ) => {
    const cardData = JSON.parse(cardDataStr) as CardData
    // Drop ke posisi diri sendiri: diamkan saja, tidak perlu update state
    if (cardData.id === targetCardId) return
    setColumns((prev) => {
      let updated = prev.map((col) => ({
        ...col,
        cards: col.cards.filter((c) => c.id !== cardData.id),
      }))
      updated = updated.map((col) => {
        if (col.id !== columnId) return col
        const targetIndex = col.cards.findIndex((c) => c.id === targetCardId)
        if (targetIndex === -1) {
          return { ...col, cards: [...col.cards, cardData] }
        }
        const newCards = [...col.cards]
        const insertAt =
          dropDirection === 'bottom' ? targetIndex + 1 : targetIndex
        newCards.splice(insertAt, 0, cardData)
        return { ...col, cards: newCards }
      })
      return updated
    })
  }

  return (
    <KanbanBoardProvider>
      <KanbanBoard>
        {columns.map((column) => (
          <KanbanBoardColumn
            key={column.id}
            columnId={column.id}
            onDropOverColumn={(data) => handleDropOverColumn(column.id, data)}
            className="w-full"
          >
            <KanbanBoardColumnHeader className="text-xs font-bold text-muted-foreground tracking-wider border-b pb-2 mb-2">
              <KanbanBoardColumnTitle columnId={column.id}>
                {column.title}
              </KanbanBoardColumnTitle>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums',
                  isRollCountValid
                    ? 'bg-emerald-500/15 text-emerald-600'
                    : 'bg-amber-500/15 text-amber-600',
                )}
              >
                {coveredRolls}/{targetRollCount} Roll
              </span>
            </KanbanBoardColumnHeader>
            <KanbanBoardColumnList>
              {column.cards.map((card) => (
                <KanbanBoardColumnListItem
                  key={card.id}
                  cardId={card.id}
                  onDropOverListItem={(data, direction) =>
                    handleDropOverListItem(column.id, card.id, direction, data)
                  }
                >
                  <KanbanBoardCard data={card}>
                    <KanbanBoardCardTitle>{card.title}</KanbanBoardCardTitle>
                    <KanbanBoardCardDescription>
                      {card.description}
                    </KanbanBoardCardDescription>
                    {card.meta.type === 'roll' && (
                      <div
                        className="mt-1 flex items-center justify-between"
                        onMouseDown={(event) => event.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <KanbanBoardCardButton
                            draggable={false}
                            tooltip="Kurangi jumlah"
                            onClick={(event) => {
                              event.stopPropagation()
                              handleAdjustRollCount(card.id, -1)
                            }}
                          >
                            <Minus className="size-3" />
                          </KanbanBoardCardButton>
                          <span className="w-4 text-center text-xs tabular-nums">
                            {card.meta.count}
                          </span>
                          <KanbanBoardCardButton
                            draggable={false}
                            tooltip="Tambah jumlah"
                            onClick={(event) => {
                              event.stopPropagation()
                              handleAdjustRollCount(card.id, 1)
                            }}
                          >
                            <Plus className="size-3" />
                          </KanbanBoardCardButton>
                        </div>
                        <KanbanBoardCardButton
                          draggable={false}
                          tooltip="Hapus item"
                          onClick={(event) => {
                            event.stopPropagation()
                            handleRemoveRollCard(card.id)
                          }}
                        >
                          <X className="size-3" />
                        </KanbanBoardCardButton>
                      </div>
                    )}
                  </KanbanBoardCard>
                </KanbanBoardColumnListItem>
              ))}
            </KanbanBoardColumnList>
            <KanbanBoardColumnFooter className="flex-col items-stretch gap-1 px-2 pt-2">
              {availableCutmarks.map((item) => (
                <KanbanBoardColumnButton
                  key={item.roll}
                  type="button"
                  className="text-xs"
                  onClick={() => handleAddRollCard(item)}
                >
                  <Plus className="size-3 mr-1" />
                  {item.roll}R / {item.length.toLocaleString('en-US')}m
                </KanbanBoardColumnButton>
              ))}
            </KanbanBoardColumnFooter>
          </KanbanBoardColumn>
        ))}
      </KanbanBoard>
    </KanbanBoardProvider>
  )
}
