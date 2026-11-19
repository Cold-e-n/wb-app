import type { WbProcessData } from '@/types/WbProcessData'
import { createPageProvider } from '@/providers/create-page-provider'

type ProcessDataDialogType = 'detail' | 'delete'

export const [ProcessDataProvider, useProcessDataContext] = createPageProvider<
  ProcessDataDialogType,
  WbProcessData
>('ProcessData')
