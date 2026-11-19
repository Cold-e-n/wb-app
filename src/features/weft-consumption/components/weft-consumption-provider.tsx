import React from 'react'
import type {
  LedgerRow,
  QuantityUnit,
  YarnMovementType,
} from '@/types/WeftConsumption'

type WeftDialogType =
  | 'mutation'
  | 'requirement'
  | 'movement-edit'
  | 'movement-delete'
  | null

interface WeftConsumptionContextType {
  open: WeftDialogType
  setOpen: (open: WeftDialogType) => void
  mutationType: YarnMovementType
  setMutationType: (type: YarnMovementType) => void
  openMutation: (type?: YarnMovementType) => void
  unit: QuantityUnit
  setUnit: (unit: QuantityUnit) => void
  currentMovement: LedgerRow | null
  setCurrentMovement: (row: LedgerRow | null) => void
}

const WeftConsumptionContext =
  React.createContext<WeftConsumptionContextType | null>(null)

export const useWeftConsumptionContext = () => {
  const context = React.useContext(WeftConsumptionContext)
  if (!context) {
    throw new Error(
      'useWeftConsumptionContext must be used within a WeftConsumptionProvider',
    )
  }
  return context
}

export const WeftConsumptionProvider = ({
  children,
}: {
  children: React.ReactNode
}) => {
  const [open, setOpen] = React.useState<WeftDialogType>(null)
  const [mutationType, setMutationType] =
    React.useState<YarnMovementType>('STOCK')
  const [currentMovement, setCurrentMovement] =
    React.useState<LedgerRow | null>(null)
  const [unit, setUnit] = React.useState<QuantityUnit>('cone')

  const openMutation = (type?: YarnMovementType) => {
    if (type) setMutationType(type)
    setOpen('mutation')
  }

  return (
    <WeftConsumptionContext.Provider
      value={{
        open,
        setOpen,
        mutationType,
        setMutationType,
        openMutation,
        unit,
        setUnit,
        currentMovement,
        setCurrentMovement,
      }}
    >
      {children}
    </WeftConsumptionContext.Provider>
  )
}
