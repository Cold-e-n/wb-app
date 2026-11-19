import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/fabrics.api'

export const getFabricsQueryOptions = queryOptions({
  queryKey: ['fabrics'],
  queryFn: () => Api.getFabrics(),
})

export const getFabricByIdQueryOptions = (fabricId: string) =>
  queryOptions({
    queryKey: ['fabrics', fabricId],
    queryFn: () => Api.getFabricById({ data: { id: fabricId } }),
    enabled: !!fabricId,
  })

export const useFabric = () => {
  return useQuery(getFabricsQueryOptions)
}

export const useFabricById = (fabricId: string) => {
  return useQuery(getFabricByIdQueryOptions(fabricId))
}

export const useFabricsMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['fabrics'] })
    queryClient.invalidateQueries({ queryKey: ['colorPositions'] })
    router.invalidate()
  }

  const createMutation = useMutation({
    mutationFn: async (data: { fabrics: Array<{ name: string }> }) => {
      return Api.createFabrics({ data })
    },
    onSuccess: (_, items) => {
      toast.success('Kain berhasil ditambahkan', {
        description: items.fabrics.map((fabric) => fabric.name).join(', '),
        descriptionClassName: 'text-blue-900',
      })
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menambahkan kain', { description: error.message })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: {
      id: string
      name: string
      hasColor?: boolean
      colorName?: string
      colorNote?: string
    }) => {
      return Api.updateFabric({ data })
    },
    onSuccess: () => {
      toast.success('Kain berhasil diupdate')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal mengupdate kain', { description: error.message })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (data: { id: string }) => {
      return Api.deleteFabric({ data })
    },
    onSuccess: () => {
      toast.success('Kain berhasil dihapus')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus kain', { description: error.message })
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.deleteManyFabrics({ data })
    },
    onSuccess: (result) => {
      toast.success(`${result.count} kain berhasil dihapus`)
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus kain terpilih', {
        description: error.message,
      })
    },
  })

  return {
    invalidate,
    createMutation,
    updateMutation,
    deleteMutation,
    deleteManyMutation,
    isPending:
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      deleteManyMutation.isPending,
  }
}
