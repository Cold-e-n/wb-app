import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/weft-consumption.api'
import { buildRequirementRows, buildSummaryRows } from '../helpers/stock'

const QUERY_KEY = ['weft-consumption'] as const

// ─── Query Options ────────────────────────────────────────────────────────────

export const weftSnapshotQueryOptions = queryOptions({
  queryKey: [...QUERY_KEY, 'snapshot'],
  queryFn: () => Api.getWeftSnapshot(),
  staleTime: 0,
})

// ─── Suspense Hooks ───────────────────────────────────────────────────────────

export const useWeftSnapshot = () =>
  useSuspenseQuery(weftSnapshotQueryOptions).data

export const useWeftSummary = () =>
  useSuspenseQuery({
    ...weftSnapshotQueryOptions,
    select: buildSummaryRows,
  }).data

// Hapus bersama tabel kebutuhan setelah UI-nya dibuang
export const useWeftRequirements = () =>
  useSuspenseQuery({
    ...weftSnapshotQueryOptions,
    select: buildRequirementRows,
  }).data

// ─── Mutation Hooks ───────────────────────────────────────────────────────────

export const useWeftConsumptionMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = async () => {
    queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    queryClient.invalidateQueries({ queryKey: ['yarns'] })
    await router.invalidate()
  }

  const createMovementMutation = useMutation({
    mutationFn: (input: Parameters<typeof Api.createMovement>[0]['data']) =>
      Api.createMovement({ data: input }),
    onSuccess: async () => {
      toast.success('Mutasi berhasil dicatat')
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal mencatat mutasi', { description: error.message }),
  })

  const createMovementsMutation = useMutation({
    mutationFn: (data: Parameters<typeof Api.createMovements>[0]['data']) =>
      Api.createMovements({ data }),
    onSuccess: async (result) => {
      toast.success(`${result.count} mutasi berhasil dicatat`)
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal mencatat mutasi', { description: error.message }),
  })

  const createConsumptionsMutation = useMutation({
    mutationFn: (data: Parameters<typeof Api.createConsumptions>[0]['data']) =>
      Api.createConsumptions({ data }),
    onSuccess: async (result) => {
      toast.success(`${result.count} pemakaian berhasil dicatat`)
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal mencatat pemakaian', { description: error.message }),
  })

  const updateMovementsMutation = useMutation({
    mutationFn: (data: Parameters<typeof Api.updateMovements>[0]['data']) =>
      Api.updateMovements({ data }),
    onSuccess: async (result) => {
      toast.success(`${result.count} mutasi berhasil diperbarui`)
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal memperbarui mutasi', { description: error.message }),
  })

  const deleteMovementMutation = useMutation({
    mutationFn: (data: { id: string }) => Api.deleteMovement({ data }),
    onSuccess: async () => {
      toast.success('Mutasi berhasil dihapus')
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal menghapus mutasi', { description: error.message }),
  })

  const deleteMovementsMutation = useMutation({
    mutationFn: (data: { ids: Array<string> }) => Api.deleteMovements({ data }),
    onSuccess: async (result) => {
      toast.success(`${result.count} mutasi berhasil dihapus`)
      await invalidate()
    },
    onError: (error) =>
      toast.error('Gagal menghapus mutasi', { description: error.message }),
  })

  return {
    invalidate,
    createMovementMutation,
    createMovementsMutation,
    createConsumptionsMutation,
    updateMovementsMutation,
    deleteMovementMutation,
    deleteMovementsMutation,
    isPending:
      createMovementMutation.isPending ||
      createMovementsMutation.isPending ||
      createConsumptionsMutation.isPending ||
      updateMovementsMutation.isPending ||
      deleteMovementMutation.isPending ||
      deleteMovementsMutation.isPending,
  }
}
