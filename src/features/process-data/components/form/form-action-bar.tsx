import { useState } from 'react'
import { RotateCw } from 'lucide-react'
import { clearDraft } from '../../helpers/form-draft'
import { withProcessDataAppForm } from '../../hooks/use-process-data-app-form'
import { AutoSaveController } from './auto-save-controller'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/confirm-dialog'

export const FormActionBar = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  props: {
    mode: 'create' as 'create' | 'edit',
    onAutoSave: undefined as
      | ((values: WarpingProcessFormValues) => Promise<unknown>)
      | undefined,
  },
  render: function Render({ form, mode, onAutoSave }) {
    const [resetOpen, setResetOpen] = useState(false)

    return (
      <>
        <div className="sticky bottom-0 z-40 -mx-4 flex flex-wrap items-center justify-between gap-4 border-t bg-background/80 p-4 px-4 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] backdrop-blur-md sm:mx-0 sm:px-4 no-print">
          {mode === 'create' ? (
            <Button
              type="button"
              variant="outline"
              className="text-destructive hover:text-destructive! hover:bg-transparent!"
              onClick={() => setResetOpen(true)}
            >
              <RotateCw className="mr-2 h-4 w-4" /> Reset
            </Button>
          ) : (
            <div />
          )}

          <AutoSaveController form={form} mode={mode} onAutoSave={onAutoSave} />

          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(isSubmitting) => (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="font-semibold shadow-sm"
              >
                {isSubmitting
                  ? 'Menyimpan...'
                  : mode === 'edit'
                    ? 'Simpan Perubahan'
                    : 'Buat Process Data'}
              </Button>
            )}
          </form.Subscribe>
        </div>

        <ConfirmDialog
          open={resetOpen}
          onOpenChange={setResetOpen}
          title="Reset Form"
          desc="Semua data yang sudah diisi akan dihapus."
          cancelBtnText="Batal"
          confirmText="Reset"
          handleConfirm={() => {
            form.reset()
            clearDraft()
            setResetOpen(false)
          }}
        />
      </>
    )
  },
})
