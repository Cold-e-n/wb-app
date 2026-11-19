import { createFileRoute } from '@tanstack/react-router'
import { WeftConsumptionLayout } from '@/features/weft-consumption'

export const Route = createFileRoute('/_auth/weft-consumption')({
  component: WeftConsumptionLayout,
})
