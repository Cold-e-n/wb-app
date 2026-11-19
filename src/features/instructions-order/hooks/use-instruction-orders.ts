import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/instructions-order.api'

// ─── Query Options ────────────────────────────────────────────────────────────

export const getInstructionOrdersQueryOptions = queryOptions({
  queryKey: ['instructionOrders'],
  queryFn: Api.getInstructionOrders,
  staleTime: 0,
})

export const getInstructionOrderByIdQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ['instructionOrders', id],
    queryFn: () => Api.getInstructionOrderById({ data: { id } }),
    enabled: !!id,
    staleTime: 0,
  })

export const getInstructionOrderByWbNoQueryOptions = (wbNo: string) =>
  queryOptions({
    queryKey: ['instructionOrders', 'wbNo', wbNo],
    queryFn: () => Api.getInstructionOrderByWbNo({ data: { wbNo } }),
    enabled: !!wbNo,
    staleTime: 0,
  })

export const getNextWbNoQueryOptions = queryOptions({
  queryKey: ['instructionOrders', 'nextWbNo'],
  queryFn: Api.getNextWbNo,
  staleTime: 0,
})

// ─── Suspense Hooks ───────────────────────────────────────────────────────────

export const useInstructionOrders = () => {
  return useSuspenseQuery(getInstructionOrdersQueryOptions)
}

export const useInstructionOrderById = (id: string) => {
  return useSuspenseQuery(getInstructionOrderByIdQueryOptions(id))
}

export const useInstructionOrderByWbNo = (wbNo: string) => {
  return useSuspenseQuery(getInstructionOrderByWbNoQueryOptions(wbNo))
}

export const useNextWbNo = () => {
  return useQuery(getNextWbNoQueryOptions)
}

// ─── Mutation Hook ────────────────────────────────────────────────────────────

export const useInstructionOrderMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = async () => {
    queryClient.removeQueries({ queryKey: ['instructionOrders', 'nextWbNo'] })
    queryClient.invalidateQueries({ queryKey: ['instructionOrders'] })
    await router.invalidate()
  }

  const createMutation = useMutation({
    mutationFn: async (
      data: Parameters<typeof Api.createInstructionOrder>[0]['data'],
    ) => {
      return Api.createInstructionOrder({ data })
    },
    onSuccess: async () => {
      toast.success('Instruksi order berhasil dibuat')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal membuat instruksi order', {
        description: error.message,
      })
    },
  })

  const createManyMutation = useMutation({
    mutationFn: async (data: {
      entries: Array<Parameters<typeof Api.createInstructionOrder>[0]['data']>
    }) => {
      return Api.createManyInstructionOrders({ data })
    },
    onSuccess: async (result: { count?: number } | undefined) => {
      toast.success(
        result?.count
          ? `${result.count} instruksi order berhasil dibuat`
          : 'Instruksi order berhasil dibuat',
      )
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal membuat instruksi order', {
        description: error.message,
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (
      data: Parameters<typeof Api.updateInstructionOrder>[0]['data'],
    ) => {
      return Api.updateInstructionOrder({ data })
    },
    onSuccess: async () => {
      toast.success('Instruksi order berhasil diupdate')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal memperbarui instruksi order', {
        description: error.message,
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (data: { id: string }) => {
      return Api.deleteInstructionOrder({ data })
    },
    onSuccess: async () => {
      toast.success('Instruksi order berhasil dihapus')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus instruksi order', {
        description: error.message,
      })
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.deleteManyInstructionOrders({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} instruksi order berhasil dihapus`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus instruksi order terpilih', {
        description: error.message,
      })
    },
  })

  const duplicateManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.duplicateManyInstructionOrders({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} instruksi order berhasil diduplikasi`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menduplikasi instruksi order', {
        description: error.message,
      })
    },
  })

  const updateManyMutation = useMutation({
    mutationFn: async (data: {
      ids: Array<string>
      data: Parameters<
        typeof Api.updateManyInstructionOrders
      >[0]['data']['data']
    }) => {
      return Api.updateManyInstructionOrders({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} instruksi order berhasil diperbarui`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal memperbarui instruksi order', {
        description: error.message,
      })
    },
  })

  const updateManyIndividuallyMutation = useMutation({
    mutationFn: async (
      data: Parameters<
        typeof Api.updateManyInstructionOrdersIndividually
      >[0]['data'],
    ) => {
      return Api.updateManyInstructionOrdersIndividually({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} instruksi order berhasil diperbarui`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal memperbarui instruksi order', {
        description: error.message,
      })
    },
  })

  return {
    invalidate,
    createMutation,
    createManyMutation,
    updateMutation,
    updateManyMutation,
    updateManyIndividuallyMutation,
    deleteMutation,
    deleteManyMutation,
    duplicateManyMutation,
    isPending:
      createMutation.isPending ||
      createManyMutation.isPending ||
      updateMutation.isPending ||
      updateManyMutation.isPending ||
      updateManyIndividuallyMutation.isPending ||
      deleteMutation.isPending ||
      deleteManyMutation.isPending ||
      duplicateManyMutation.isPending,
  }
}
