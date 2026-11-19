import React from 'react'
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useRouter } from '@tanstack/react-router'
import { toast } from 'sonner'
import * as Api from '../api/yarns.api'
import type { YarnFilter } from '@/types/Yarn'

export const getYarnsQueryOptions = queryOptions({
  queryKey: ['yarns'],
  queryFn: () => Api.getYarn(),
})

export const getYarnByIdQueryOptions = (id: string | undefined) =>
  queryOptions({
    queryKey: ['yarns', id],
    queryFn: () => Api.getYarnById({ data: { id: id! } }),
    enabled: !!id,
  })

export const getFilteredYarnsQueryOptions = (filter: YarnFilter) =>
  queryOptions({
    queryKey: ['yarns', 'filtered', filter],
    queryFn: () => Api.getYarn({ data: filter }),
  })

export const useYarn = (filter?: YarnFilter) => {
  return useQuery({
    queryKey: filter ? ['yarns', 'filtered', filter] : ['yarns'],
    queryFn: () => Api.getYarn({ data: filter }),
  })
}

export const useYarnById = (yarnId: string | undefined) => {
  return useQuery(getYarnByIdQueryOptions(yarnId))
}

export const useYarnMap = () => {
  const { data: yarns = [] } = useYarn()
  const yarnMap = React.useMemo(() => {
    return new Map(yarns.map((y) => [y.id, y.name]))
  }, [yarns])

  return { yarnMap }
}

export const useYarnsMutation = () => {
  const queryClient = useQueryClient()
  const router = useRouter()

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['yarns'] })
    router.invalidate()
  }

  const createMutation = useMutation({
    mutationFn: async (data: {
      yarns: Array<{ name: string; slug: string }>
    }) => {
      return Api.createYarn({ data })
    },
    onSuccess: (_, items) => {
      toast.success('Benang berhasil ditambahkan', {
        description: items.yarns.map((yarn) => yarn.name).join(', '),
      })
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menambahkan benang', {
        description: error.message,
      })
    },
  })

  const updateMutation = useMutation({
    mutationFn: async (data: { id: string; name: string }) => {
      return Api.updateYarn({ data })
    },
    onSuccess: () => {
      toast.success('Benang berhasil diupdate')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal mengupdate benang', {
        description: error.message,
      })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async (data: { id: string }) => {
      return Api.deleteYarn({ data })
    },
    onSuccess: () => {
      toast.success('Benang berhasil dihapus')
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus benang', {
        description: error.message,
      })
    },
  })

  const deleteManyMutation = useMutation({
    mutationFn: async (data: { ids: Array<string> }) => {
      return Api.deleteManyYarns({ data })
    },
    onSuccess: (result) => {
      toast.success(`${result.count} benang berhasil dihapus`)
      invalidate()
    },
    onError: (error) => {
      toast.error('Gagal menghapus benang terpilih', {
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
