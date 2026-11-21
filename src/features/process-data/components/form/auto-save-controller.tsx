// features/process-data/components/form/auto-save-controller.tsx
import * as React from 'react'
import { useStore } from '@tanstack/react-form'
import { toast } from 'sonner'
import { withProcessDataAppForm } from '../../hooks/use-process-data-app-form'
import { warpingProcessSchema } from '@/types/WbProcessData'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { clearDraft, loadDraft, saveDraft } from '../../helpers/form-draft'

const EDIT_IDLE_MS = 5 * 60 * 1000
const DRAFT_DEBOUNCE_MS = 800
const DRAFT_TOAST_ID = 'wb-process-data-draft'

export const AutoSaveController = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  props: {
    mode: 'create' as 'create' | 'edit',
    onAutoSave: undefined as
      | ((values: WarpingProcessFormValues) => Promise<unknown>)
      | undefined,
  },
  render: function Render({ form, mode, onAutoSave }) {
    const values = useStore(form.store, (s) => s.values)
    const isDirty = useStore(form.store, (s) => s.isDirty)
    const isSubmitting = useStore(form.store, (s) => s.isSubmitting)
    const isSubmitSuccessful = useStore(form.store, (s) => s.isSubmitSuccessful)
    const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)

    // Draft lama tidak boleh tertimpa sebelum user memilih Pulihkan / Buang
    const draftDecidedRef = React.useRef(false)

    // ==================== CREATE: pemulihan draft ====================
    React.useEffect(() => {
      if (mode !== 'create') {
        draftDecidedRef.current = true
        return
      }

      const draft = loadDraft()
      if (!draft) {
        draftDecidedRef.current = true
        return
      }

      toast('Ada draft yang belum disimpan', {
        id: DRAFT_TOAST_ID,
        duration: Infinity,
        onDismiss: () => {
          draftDecidedRef.current = true
        },
        action: {
          label: 'Pulihkan',
          onClick: () => {
            // keepDefaultValues: supaya useAppForm tidak menimpa balik dengan defaultValues kosong
            form.reset(draft.values, { keepDefaultValues: true })
            draftDecidedRef.current = true
          },
        },
        cancel: {
          label: 'Buang',
          onClick: () => {
            clearDraft()
            draftDecidedRef.current = true
          },
        },
      })

      return () => {
        toast.dismiss(DRAFT_TOAST_ID)
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    // ==================== CREATE: simpan draft (debounce) ====================
    React.useEffect(() => {
      if (mode !== 'create') return
      if (!isDirty || isSubmitting || isSubmitSuccessful) return
      if (!draftDecidedRef.current) return

      const t = setTimeout(() => saveDraft(values), DRAFT_DEBOUNCE_MS)
      return () => clearTimeout(t)
    }, [mode, values, isDirty, isSubmitting, isSubmitSuccessful])

    // ==================== EDIT: auto save setelah idle 5 menit ====================
    const onAutoSaveRef = React.useRef(onAutoSave)
    React.useEffect(() => {
      onAutoSaveRef.current = onAutoSave
    })

    // Snapshot terakhir yang dianggap tersimpan (awalnya = isi form saat dibuka)
    const savedSnapshotRef = React.useRef<string | null>(null)
    React.useEffect(() => {
      savedSnapshotRef.current = JSON.stringify(form.state.values)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    React.useEffect(() => {
      if (mode !== 'edit' || isSubmitting) return
      if (JSON.stringify(values) === savedSnapshotRef.current) return // tidak ada perubahan

      const t = setTimeout(async () => {
        const current = form.state.values
        // Data belum valid: jangan simpan ke DB
        if (!warpingProcessSchema.safeParse(current).success) return

        try {
          await onAutoSaveRef.current?.(current)
          savedSnapshotRef.current = JSON.stringify(current)
          setLastSavedAt(new Date())
        } catch {
          toast.error('Auto save gagal, data belum tersimpan.')
        }
      }, EDIT_IDLE_MS)

      return () => clearTimeout(t)
    }, [mode, values, isSubmitting, form])

    // ==================== Indikator ====================
    if (mode !== 'edit' || !lastSavedAt) return null

    return (
      <span className="no-print text-[11px] text-muted-foreground">
        Tersimpan otomatis {lastSavedAt.toLocaleTimeString('id-ID')}
      </span>
    )
  },
})
