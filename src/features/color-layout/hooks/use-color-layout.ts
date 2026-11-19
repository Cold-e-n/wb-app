import {
  queryOptions,
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/color-layout.api'

export const getColorLayoutQueryOptions = queryOptions({
  queryKey: ['colorLayouts'],
  queryFn: Api.getColorLayout,
  staleTime: 0,
})

export const getColorLayoutByIdQueryOptions = (id: string) =>
  queryOptions({
    queryKey: ['colorLayouts', id],
    queryFn: () => Api.getColorLayoutById({ data: { id } }),
    enabled: !!id,
    staleTime: 0,
  })

export const useColorLayout = () => {
  return useSuspenseQuery(getColorLayoutQueryOptions)
}

export const useColorLayoutById = (id: string) => {
  return useSuspenseQuery(getColorLayoutByIdQueryOptions(id))
}

export const useColorLayoutMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['colorLayouts'] })
    queryClient.invalidateQueries({ queryKey: ['fabrics'] })
    router.invalidate()
  }

  const createMutation = useMutation({
    mutationFn: async (data: { fabricId: string; colorContent: any }) => {
      return Api.createColorLayout({ data })
    },
    onSuccess: () => {
      toast.success('Layout benang warna berhasil ditambahkan')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menambahkan layout', { description: error.message })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: {
      id: string
      fabricId: string
      colorContent: any
    }) => {
      return Api.updateColorLayout({ data })
    },
    onSuccess: () => {
      toast.success('Layout benang warna berhasil diupdate')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal mengupdate layout', { description: error.message })
    },
  })

  const createManyMutation = useMutation({
    mutationFn: async (data: {
      entries: Array<{ fabricId: string; colorContent: any }>
    }) => {
      return Api.createManyColorLayouts({ data })
    },
    onSuccess: (result) => {
      toast.success(`${result.length} layout benang warna berhasil ditambahkan`)
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menambahkan layout', { description: error.message })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (data: { id: string }) => {
      return Api.deleteColorLayout({ data })
    },
    onSuccess: () => {
      toast.success('Layout benang warna berhasil dihapus')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus layout', { description: error.message })
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.deleteManyColorLayouts({ data })
    },
    onSuccess: (result) => {
      toast.success(`${result.count} layout berhasil dihapus`)
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus layout terpilih', {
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
    isPending:
      createMutation.isPending ||
      createManyMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      deleteManyMutation.isPending,
  }
}
