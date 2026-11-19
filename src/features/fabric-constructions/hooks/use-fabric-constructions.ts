import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/fabric-constructions.api'

export const fabricConstructionQueryKeys = {
  all: ['fabricConstructions'],
  detail: (id: string) => ['fabricConstructions', 'detail', id],
  byConstructionId: (constructionId: string) => [
    'fabricConstructions',
    'by-construction-id',
    constructionId,
  ],
} as const

export const getFabricConstructionsQueryOptions = queryOptions({
  queryKey: fabricConstructionQueryKeys.all,
  queryFn: Api.getFabricConstructions,
  staleTime: 0,
})

export const getFabricConstructionByIdQueryOptions = (id: string) =>
  queryOptions({
    queryKey: fabricConstructionQueryKeys.detail(id),
    queryFn: () => Api.getFabricConstructionById({ data: { id } }),
    enabled: !!id,
    staleTime: Infinity,
  })

export const getFabricConstructionByConstructionIdQueryOptions = (
  constructionId: string,
) =>
  queryOptions({
    queryKey: fabricConstructionQueryKeys.byConstructionId(constructionId),
    queryFn: () =>
      Api.getFabricConstructionByConstructionId({ data: { constructionId } }),
    enabled: !!constructionId,
    staleTime: Infinity,
  })

export const useFabricConstructions = () => {
  return useSuspenseQuery(getFabricConstructionsQueryOptions)
}

export const useFabricConstructionById = (id: string) => {
  return useSuspenseQuery(getFabricConstructionByIdQueryOptions(id))
}

export const useFabricConstructionMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = async () => {
    await queryClient.invalidateQueries({
      queryKey: fabricConstructionQueryKeys.all,
      refetchType: 'active',
    })
    await router.invalidate()
  }

  const createMutation = useMutation({
    mutationFn: async (
      data: Parameters<typeof Api.createFabricConstruction>[0]['data'],
    ) => {
      return Api.createFabricConstruction({ data })
    },
    onSuccess: async () => {
      toast.success('Konstruksi kain berhasil dibuat')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal membuat konstruksi kain', {
        description: error.message,
      })
    },
  })

  const createManyMutation = useMutation({
    mutationFn: async (
      data: Parameters<typeof Api.createFabricConstructions>[0]['data'],
    ) => {
      return Api.createFabricConstructions({ data })
    },
    onSuccess: async () => {
      toast.success('Konstruksi kain berhasil dibuat')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal membuat konstruksi kain', {
        description: error.message,
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (
      data: Parameters<typeof Api.updateFabricConstruction>[0]['data'],
    ) => {
      return Api.updateFabricConstruction({ data })
    },
    onSuccess: async (result) => {
      toast.success('Konstruksi kain berhasil diupdate.')

      // TAMBAHAN: Tampilkan Toast Info jika ada child yang ikut terpengaruh
      if (result.effectedChildren && result.effectedChildren.length > 0) {
        toast.info('Update Berhasil', {
          description: `Konstruksi otomatis disesuaikan pada: ${result.effectedChildren.join(', ')}`,
          duration: 5000,
        })
      }

      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal memperbarui konstruksi kain', {
        description: error.message,
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (data: { id: string }) => {
      return Api.deleteFabricConstruction({ data })
    },
    onSuccess: async () => {
      toast.success('Konstruksi kain berhasil dihapus')
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus konstruksi kain', {
        description: error.message,
      })
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.deleteManyFabricConstructions({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} konstruksi kain berhasil dihapus`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus konstruksi kain terpilih', {
        description: error.message,
      })
    },
  })

  const duplicateManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.duplicateManyFabricConstructions({ data })
    },
    onSuccess: async (result) => {
      toast.success(`${result.count} konstruksi kain berhasil diduplikasi`)
      await invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menduplikasi konstruksi kain terpilih', {
        description: error.message,
      })
    },
  })

  return {
    invalidate,
    createMutation,
    createManyMutation,
    updateMutation,
    deleteMutation,
    deleteManyMutation,
    duplicateManyMutation,
    isPending:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      deleteManyMutation.isPending ||
      duplicateManyMutation.isPending,
  }
}
