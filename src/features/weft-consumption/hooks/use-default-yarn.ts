import { useMemo } from 'react'
import { useParams } from '@tanstack/react-router'
import { useWeftSnapshot } from './use-weft-consumption'

export const useDefaultYarn = () => {
  const { slug } = useParams({
    strict: false,
  })
  const snapshot = useWeftSnapshot()

  return useMemo(
    () => snapshot.yarns.find((yarn) => yarn.slug === slug)?.id ?? '',
    [snapshot.yarns, slug],
  )
}
