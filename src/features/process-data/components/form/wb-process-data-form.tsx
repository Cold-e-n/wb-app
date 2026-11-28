import * as React from 'react'
import { useWbProcessDataForm } from '../../hooks/use-wb-process-data-form'
import { SheetFrame } from '../sheet/sheet-components'
import { WarpingSection } from './sections/warping-section'
import { BeamingSection } from './sections/beaming-section'
import { GeneralDataSection } from './sections/general-data-section'
import { ChecklistSection } from './sections/checklist-section'
import { MachineStopSection } from './sections/machine-stop-section'
import { FormActionBar } from './form-action-bar'
import { HeaderSection } from './sections/header-section'
import type { WbProcessData } from '@/types/WbProcessData'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

type ProcessDataFormProps = {
  mode?: 'create' | 'edit'
  initialData?: WbProcessData
}

type FormTab = 'data' | 'stop' | 'checklist'

const tabList =
  'min-[1920px]:fixed min-[1920px]:flex min-[1920px]:flex-col min-[1920px]:gap-2 min-[1920px]:top-65 min-[1920px]:right-10'
const tabActive =
  'data-[state=active]:bg-accent data-[state=active]:dark:bg-accent data-[state=active]:dark:text-accent-foreground data-[state=active]:text-accent-foreground data-[state=active]:shadow-sm data-[state=active]:ring-1 data-[state=active]:ring-border'

export const WbProcessDataForm = ({
  mode = 'create',
  initialData,
}: ProcessDataFormProps) => {
  const { form, executeUpdate } = useWbProcessDataForm({ mode, initialData })
  const [tab, setTab] = React.useState<FormTab>('data')

  return (
    <form
      className="w-full space-y-6 pb-20"
      onSubmit={(e) => {
        e.preventDefault()
        e.stopPropagation()
        // Kalau submit dari tab Checklist dan ada field tidak valid, balik ke tab Data
        // supaya error-nya terlihat.
        void form.handleSubmit().then(() => {
          if (!form.state.isValid) setTab('data')
        })
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
          e.preventDefault()
        }
      }}
    >
      <Tabs value={tab} onValueChange={(v) => setTab(v as FormTab)}>
        <TabsList
          variant="default"
          className={cn('bg-transparent font-mono', tabList)}
        >
          <TabsTrigger value="data" className={tabActive}>
            Data Proses
          </TabsTrigger>
          <TabsTrigger value="checklist" className={tabActive}>
            Checklist
          </TabsTrigger>
          <TabsTrigger value="stop" className={tabActive}>
            Stop Mesin
          </TabsTrigger>
        </TabsList>

        <TabsContent
          value="data"
          className="data-[state=inactive]:hidden pt-5"
          forceMount
        >
          <SheetFrame className="[--sheet-label-w:8rem] xl:[--sheet-label-w:9rem] [--section-no-w:6rem]">
            <HeaderSection form={form} />

            <GeneralDataSection form={form} mode={mode} />

            <WarpingSection form={form} />

            <BeamingSection form={form} />
          </SheetFrame>
        </TabsContent>

        <TabsContent value="checklist">
          <ChecklistSection form={form} />
        </TabsContent>

        {/* Tab input: nilainya disimpan di store form (bukan di komponen), jadi aman di-unmount */}
        <TabsContent value="stop" className="pt-5">
          <MachineStopSection form={form} />
        </TabsContent>
      </Tabs>

      {/* Di luar Tabs: Reset / Simpan / auto-save tetap aktif di kedua tab */}
      <FormActionBar form={form} mode={mode} onAutoSave={executeUpdate} />
    </form>
  )
}
