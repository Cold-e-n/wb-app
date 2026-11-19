import type { WarpingProcessFormValues } from '@/types/WbProcessData'

const DRAFT_KEY = 'wb-process-data:draft'
const DRAFT_TTL_MS = 60 * 60 * 1000 // 1 jam

type Draft = { savedAt: number; values: WarpingProcessFormValues }

export const loadDraft = (): Draft | null => {
  if (typeof window === 'undefined') return null // TanStack Start: aman dari SSR
  try {
    const raw = localStorage.getItem(DRAFT_KEY)
    if (!raw) return null
    const draft = JSON.parse(raw) as Draft
    if (Date.now() - draft.savedAt > DRAFT_TTL_MS) {
      localStorage.removeItem(DRAFT_KEY)
      return null
    }
    return draft
  } catch {
    return null
  }
}

export const saveDraft = (values: WarpingProcessFormValues) => {
  try {
    localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({ savedAt: Date.now(), values } satisfies Draft),
    )
  } catch {
    /* storage penuh / diblok: abaikan */
  }
}

export const clearDraft = () => {
  if (typeof window !== 'undefined') localStorage.removeItem(DRAFT_KEY)
}
