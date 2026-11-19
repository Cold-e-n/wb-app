import { useEffect, useMemo } from 'react'
import { useStore } from '@tanstack/react-form'
import type { FabricConstructionFormValues } from '@/types/FabricConstruction'
import type { CutmarkChunk } from '@/types/Cutmark'
import { withForm } from '@/hooks/use-app-form'
import {
  calculateMaxBeamingLoss,
  calculateMinSectionCount,
  calculateSectionCount,
  calculateTotalLength,
} from '@/lib/cutmark'

const DEFAULT_TEST_TYING = 10
const DEFAULT_TEST_STRETCHING = [35]
const MIN_SECTION_COUNT = 1

const createDefaultSequence = (
  initialRolls: Array<CutmarkChunk>,
  testTying = DEFAULT_TEST_TYING,
  testStretching = DEFAULT_TEST_STRETCHING,
): Array<CutmarkChunk> => [
  {
    id: 'test-tying',
    roll: 0,
    type: 'test-tying',
    length: testTying,
    count: 1,
  },
  ...initialRolls.map((r) => ({ ...r, type: 'roll' as const })),
  ...testStretching.map((length, i) => ({
    id: `test-stretching-${i}`,
    roll: 0,
    type: 'test-stretching' as const,
    length,
    count: 1,
  })),
]

const generateFormula = (sequence: Array<CutmarkChunk>): string =>
  sequence
    .map((item) => {
      if (item.type === 'test-tying' || item.type === 'test-stretching') {
        return `${item.length}m`
      }
      return `( ${Number(item.length).toLocaleString('en-US')}m x ${item.count || 1} )`
    })
    .join(' + ')

export const CutMarkCalculator = withForm({
  defaultValues: {} as FabricConstructionFormValues,
  props: {} as {
    initialRolls: Array<CutmarkChunk>
    isManualSectionCount?: boolean
    /** Shared section count dari parent (hanya multi-entry). Kalau ada,
     *  menggantikan kalkulasi auto per-entry (minimize based on 880 cones). */
    sharedSectionCount?: number
  },

  render: ({
    form,
    initialRolls,
    isManualSectionCount,
    sharedSectionCount,
  }) => {
    const {
      testTying,
      testStretching,
      cutMarkSequence,
      coneLength,
      beamingLoss,
      warpingMachine,
      sectionCount,
      totalEnds,
      creelCount,
    } = useStore(form.store, (state) => state.values)

    const normalizedTestTying = testTying ?? DEFAULT_TEST_TYING
    const currentSequence = cutMarkSequence as Array<CutmarkChunk>

    const normalizedTestStretching = useMemo(() => {
      if (Array.isArray(testStretching)) return testStretching
      if (typeof testStretching === 'number') return [testStretching]
      return DEFAULT_TEST_STRETCHING
    }, [testStretching])

    const { activeSequence, calculations } = useMemo(() => {
      const shouldUseDefault = currentSequence.length === 0

      const sequence = shouldUseDefault
        ? createDefaultSequence(
            initialRolls,
            normalizedTestTying,
            normalizedTestStretching,
          )
        : currentSequence

      const hasRolls =
        initialRolls.length > 0 || sequence.some((item) => item.type === 'roll')

      if (!hasRolls) {
        return {
          activeSequence: sequence,
          calculations: {
            sectionLength: 0,
            sectionCount: MIN_SECTION_COUNT,
            totalLength: 0,
            formula: '',
            maxBeamingLoss: 0,
            clampedBeamingLoss:
              warpingMachine === 'BENN_KM' || beamingLoss == null
                ? beamingLoss
                : 0,
          },
        }
      }

      const rawLength = calculateTotalLength(sequence)
      const hasConeLength = (coneLength ?? 0) > 0

      // Cone sudah habis (atau belum pernah diisi) — jangan diamkan field
      // lama (itu yang bikin totalLength "nyangkut"/stale di summary card).
      // Paksa eksplisit ke 0 supaya kalkulasi turunan (mis. totalUsed di
      // fabric-constructions-form.tsx) selalu merefleksikan kondisi terkini.
      if (!hasConeLength) {
        return {
          activeSequence: sequence,
          calculations: {
            sectionLength: 0,
            sectionCount: MIN_SECTION_COUNT,
            totalLength: 0,
            formula: generateFormula(sequence),
            maxBeamingLoss: 0,
            clampedBeamingLoss:
              warpingMachine === 'BENN_KM' || beamingLoss == null
                ? beamingLoss
                : 0,
          },
        }
      }

      const computeMaxBeamingLoss = (referenceSectionCount: number) =>
        warpingMachine === 'BENN_KM'
          ? 0
          : calculateMaxBeamingLoss(
              coneLength ?? 0,
              rawLength,
              referenceSectionCount,
            )

      const computeClampedBeamingLoss = (maxLoss: number) => {
        if (warpingMachine === 'BENN_KM') return 0
        if (beamingLoss === undefined || beamingLoss === null) {
          return beamingLoss
        }
        return Math.max(0, Math.min(beamingLoss, maxLoss))
      }

      // --- Pass 1: perkiraan awal, pakai sectionCount yang saat ini
      // tersimpan di form (bisa jadi hasil manual user, atau sisa dari
      // clamp render sebelumnya) sekadar sebagai referensi awal.
      const initialReferenceSectionCount =
        sectionCount && sectionCount > 0 ? sectionCount : MIN_SECTION_COUNT

      let maxBeamingLoss = computeMaxBeamingLoss(initialReferenceSectionCount)
      let clampedBeamingLoss = computeClampedBeamingLoss(maxBeamingLoss)
      let sectionLength =
        warpingMachine === 'BENN_KM'
          ? rawLength
          : rawLength + (clampedBeamingLoss ?? 0)

      // Jumlah section maksimum yang secara fisik bisa ditampung coneLength
      const maxSupportedSectionCount = calculateSectionCount(
        coneLength ?? 0,
        sectionLength,
        warpingMachine,
      )

      // Jumlah section MINIMUM agar coneCount tidak melebihi kapasitas mesin (880 cones).
      // Semakin sedikit section → semakin banyak cones per section.
      // Kita cari titik terkecil yang masih aman: coneCount <= 880.
      const minSectionCountForConeLimit = calculateMinSectionCount(
        totalEnds ?? 0,
        warpingMachine,
        creelCount ?? 1,
      )

      let finalSectionCount: number
      if (isManualSectionCount && sectionCount && sectionCount > 0) {
        // Mode manual (per-entry independen): hormati input user,
        // tetap clamp ke batas fisik coneLength.
        finalSectionCount = Math.min(sectionCount, maxSupportedSectionCount)
      } else if (sharedSectionCount !== undefined && sharedSectionCount > 0) {
        // Mode multi-entry (shared): pakai nilai dari parent yang dihitung
        // dari coneLength / sum(sectionLength semua entry).
        // Tetap clamp ke batas fisik agar tidak melebihi kapasitas cone.
        finalSectionCount = Math.min(
          sharedSectionCount,
          maxSupportedSectionCount,
        )
      } else {
        // Mode auto single-entry: pakai section maksimum yang masih ditampung
        // coneLength, asal tidak lebih kecil dari batas minimum cone limit.
        finalSectionCount = Math.max(
          maxSupportedSectionCount,
          minSectionCountForConeLimit,
          MIN_SECTION_COUNT,
        )
      }

      // --- Pass 2: begitu sectionCount final berbeda dari referensi awal,
      // hitung ulang batas beamingLoss supaya angka yang divalidasi/
      // ditampilkan konsisten dengan sectionCount yang benar-benar dipakai
      // (bukan referensi sementara dari pass 1).
      if (finalSectionCount !== initialReferenceSectionCount) {
        maxBeamingLoss = computeMaxBeamingLoss(finalSectionCount)
        clampedBeamingLoss = computeClampedBeamingLoss(maxBeamingLoss)
        sectionLength =
          warpingMachine === 'BENN_KM'
            ? rawLength
            : rawLength + (clampedBeamingLoss ?? 0)
      }

      const totalLength =
        warpingMachine === 'BENN_KM'
          ? sectionLength * finalSectionCount
          : (sectionLength + 8) * finalSectionCount

      const formula = generateFormula(sequence)

      return {
        activeSequence: sequence,
        calculations: {
          sectionLength,
          sectionCount: finalSectionCount,
          totalLength,
          formula,
          maxBeamingLoss,
          clampedBeamingLoss,
        },
      }
    }, [
      currentSequence,
      initialRolls,
      normalizedTestTying,
      normalizedTestStretching,
      coneLength,
      beamingLoss,
      warpingMachine,
      sectionCount,
      isManualSectionCount,
      totalEnds,
      creelCount,
      sharedSectionCount,
    ])

    useEffect(() => {
      const updates: Array<[keyof FabricConstructionFormValues, unknown]> = []

      if (currentSequence.length === 0) {
        updates.push(['cutMarkSequence', activeSequence])
      }
      if (form.getFieldValue('cutmarkValue') !== calculations.formula) {
        updates.push(['cutmarkValue', calculations.formula])
      }
      if (form.getFieldValue('sectionLength') !== calculations.sectionLength) {
        updates.push(['sectionLength', calculations.sectionLength])
      }
      if (form.getFieldValue('sectionCount') !== calculations.sectionCount) {
        updates.push(['sectionCount', calculations.sectionCount])
      }
      if (form.getFieldValue('totalLength') !== calculations.totalLength) {
        updates.push(['totalLength', calculations.totalLength])
      }

      // Clamp beamingLoss kalau nilainya melebihi batas maksimum
      // Hanya set field jika nilainya benar-benar berubah dari state (memungkinkan state kosong)
      if (
        calculations.clampedBeamingLoss !== undefined &&
        form.getFieldValue('beamingLoss') !== calculations.clampedBeamingLoss
      ) {
        updates.push(['beamingLoss', calculations.clampedBeamingLoss])
      }

      if (updates.length > 0) {
        queueMicrotask(() => {
          updates.forEach(([field, value]) => {
            form.setFieldValue(field, value as never)
          })
        })
      }
    }, [activeSequence, calculations, currentSequence.length, form])

    return null
  },
})
