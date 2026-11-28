import { useStore } from '@tanstack/react-form'
import { withProcessDataAppForm } from '../../../hooks/use-process-data-app-form'
import { ChecklistSheet } from '../../checklist/checlist-sheet'
import type { WarpingProcessFormValues } from '@/types/WbProcessData'

/**
 * Tab Checklist di dalam form: membaca nilai live dari store form yang sama
 * dengan tab Data Proses, jadi tiap ketikan langsung tercermin di checklist.
 * Hanya di-mount saat tab aktif, supaya tidak ikut render ulang saat mengetik di tab lain.
 */
export const ChecklistSection = withProcessDataAppForm({
  defaultValues: {} as WarpingProcessFormValues,
  render: function Render({ form }) {
    const values = useStore(form.store, (s) => s.values)
    return <ChecklistSheet data={values} />
  },
})
