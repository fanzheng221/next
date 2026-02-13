'use client'

import * as React from 'react'
import { X } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

export interface ModalProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  title?: React.ReactNode
  description?: React.ReactNode
  footer?: React.ReactNode
  closable?: boolean
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full' | number
  children?: React.ReactNode
  className?: string
  // Ant Design compatible props
  onCancel?: () => void
  onOk?: () => void
  okText?: React.ReactNode
  cancelText?: React.ReactNode
  width?: number | string
}

const Modal = ({
  open,
  onOpenChange,
  title,
  description,
  footer,
  closable = true,
  size = 'md',
  children,
  className,
  // Ant Design compatible props
  onCancel,
  onOk,
  okText = '确定',
  cancelText = '取消',
  width,
}: ModalProps) => {
  // Handle Ant Design style props
  const handleCancel = () => {
    onCancel?.()
    onOpenChange?.(false)
  }

  const handleOk = () => {
    onOk?.()
    // Only close if onOk doesn't prevent it
    if (!onOk) {
      onOpenChange?.(false)
    }
  }

  // Convert width to size class
  const getWidthClass = () => {
    if (width) return undefined // Will use inline style
    if (typeof size === 'number') return undefined
    return size === 'sm' ? 'max-w-sm' :
           size === 'md' ? 'max-w-md' :
           size === 'lg' ? 'max-w-lg' :
           size === 'xl' ? 'max-w-xl' :
           size === 'full' ? 'max-w-full' :
           'max-w-md'
  }

  const widthStyle = width ? { maxWidth: typeof width === 'number' ? `${width}px` : width } : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          getWidthClass(),
          className
        )}
        style={widthStyle}
        onPointerDownOutside={(e) => {
          if (!closable) e.preventDefault()
        }}
        onEscapeKeyDown={(e) => {
          if (!closable) e.preventDefault()
        }}
      >
        {title && closable && (
          <DialogClose
            className="absolute top-4 right-4 rounded-lg opacity-70 transition-opacity hover:opacity-100 focus:ring-2 focus:ring-cta/50 focus:ring-offset-2 focus:outline-hidden disabled:pointer-events-none hover:bg-bg-tertiary p-2 z-10"
            aria-label="关闭"
          >
            <X className="w-4 h-4" />
            <span className="sr-only">关闭</span>
          </DialogClose>
        )}
        {(title || description) && (
          <DialogHeader>
            {title && <DialogTitle>{title}</DialogTitle>}
            {description && <DialogDescription>{description}</DialogDescription>}
          </DialogHeader>
        )}
        {children}
        {(footer || onOk || onCancel) && (
          <DialogFooter>
            {footer || (
              <>
                {onCancel && (
                  <button
                    onClick={handleCancel}
                    className="px-6 py-3 rounded-lg border border-glass-border text-text-primary hover:bg-bg-tertiary transition-colors cursor-pointer"
                  >
                    {cancelText}
                  </button>
                )}
                {onOk && (
                  <button
                    onClick={handleOk}
                    className="px-6 py-3 rounded-lg bg-cta text-white hover:bg-cta/90 transition-colors cursor-pointer hover:scale-105 duration-200"
                  >
                    {okText}
                  </button>
                )}
              </>
            )}
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  )
}

Modal.displayName = 'Modal'

// Utility functions for modals
const confirm = (options: {
  title?: React.ReactNode
  description?: React.ReactNode
  onConfirm?: () => void
  onCancel?: () => void
}) => {
  // For now, this is a placeholder. In a real implementation,
  // you would use a state management solution or context
  console.warn('Modal.confirm not yet implemented')
}

const info = (options: {
  title?: React.ReactNode
  description?: React.ReactNode
}) => {
  console.warn('Modal.info not yet implemented')
}

const success = (options: {
  title?: React.ReactNode
  description?: React.ReactNode
}) => {
  console.warn('Modal.success not yet implemented')
}

const error = (options: {
  title?: React.ReactNode
  description?: React.ReactNode
}) => {
  console.warn('Modal.error not yet implemented')
}

const warning = (options: {
  title?: React.ReactNode
  description?: React.ReactNode
}) => {
  console.warn('Modal.warning not yet implemented')
}

export { Modal, confirm, info, success, error, warning }
