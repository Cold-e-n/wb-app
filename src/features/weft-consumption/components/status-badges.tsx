import { movementTypeLabels, requirementStatusLabels } from '../helpers/labels'
import type {
  SummaryStatus,
  YarnMovementType,
  YarnRequirementStatus,
} from '@/types/WeftConsumption'
import type { Department } from '@/prisma-generated/enums'
import { departmentLabels } from '@/lib/departments'
import { Badge } from '@/components/ui/badge'

const green =
  'border-transparent bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
const amber =
  'border-transparent bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
const blue =
  'border-transparent bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300'

export const SummaryStatusBadge = ({ status }: { status: SummaryStatus }) => {
  if (status === 'SHORT') return <Badge variant="destructive">Kurang</Badge>
  if (status === 'ENOUGH') return <Badge className={green}>Cukup</Badge>
  return <Badge variant="outline">Tanpa kebutuhan</Badge>
}

export const RequirementStatusBadge = ({
  status,
}: {
  status: YarnRequirementStatus
}) => {
  const label = requirementStatusLabels[status]
  if (status === 'IN_PROGRESS') return <Badge className={amber}>{label}</Badge>
  if (status === 'DONE') return <Badge className={green}>{label}</Badge>
  if (status === 'CLOSED') return <Badge variant="secondary">{label}</Badge>
  return <Badge variant="outline">{label}</Badge>
}

export const MovementTypeBadge = ({ type }: { type: YarnMovementType }) => {
  const label = movementTypeLabels[type]
  if (type === 'STOCK') return <Badge className={green}>{label}</Badge>
  if (type === 'CONSUMPTION') return <Badge className={amber}>{label}</Badge>
  return <Badge variant="secondary">{label}</Badge>
}

export const DepartmentBadge = ({
  department,
}: {
  department: Department | null | undefined
}) => {
  if (!department) return null
  return <Badge className={blue}>{departmentLabels[department]}</Badge>
}

export const OverriddenBadge = () => (
  <Badge variant="outline">diubah manual</Badge>
)
