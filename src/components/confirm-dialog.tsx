import * as React from 'react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from './ui/alert-dialog'
import { Button } from './ui/button'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  disabled?: boolean
  desc: React.ReactNode
  cancelBtnText?: string
  confirmText?: React.ReactNode
  handleConfirm: () => void
  isLoading?: boolean
  className?: string
  contentClassName?: string
  children?: React.ReactNode
}
export function ConfirmDialog(props: ConfirmDialogProps) {
  const {
    title,
    desc,
    cancelBtnText = 'Cancel',
    confirmText = 'Continue',
    handleConfirm,
    isLoading = false,
    className,
    contentClassName,
    children,
    disabled = false,
    ...actions
  } = props
  return (
    <AlertDialog {...actions}>
      <AlertDialogContent className={contentClassName}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription asChild>
            <div>{desc}</div>
          </AlertDialogDescription>
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isLoading}>
            {cancelBtnText}
          </AlertDialogCancel>
          <Button disabled={disabled || isLoading} onClick={handleConfirm}>
            {confirmText}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
