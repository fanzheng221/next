import React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'
import { X } from 'lucide-react'

export type TagColor =
  | 'default'
  | 'primary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'purple'
  | 'secondary'

export interface TagProps {
  color?: TagColor
  children?: React.ReactNode
  closable?: boolean
  onClose?: () => void
  className?: string
  icon?: React.ReactNode
  size?: 'sm' | 'md' | 'lg'
}

const tagVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border font-medium transition-colors',
  {
    variants: {
      color: {
        default: 'bg-secondary text-secondary-foreground border-border',
        primary: 'bg-primary/20 text-primary border-primary/30',
        success: 'bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30',
        warning: 'bg-yellow-500/20 text-yellow-700 dark:text-yellow-400 border-yellow-500/30',
        error: 'bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30',
        info: 'bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30',
        purple: 'bg-purple-500/20 text-purple-700 dark:text-purple-400 border-purple-500/30',
        secondary: 'bg-orange-500/20 text-orange-700 dark:text-orange-400 border-orange-500/30'
      },
      size: {
        sm: 'px-2 py-0.5 text-xs',
        md: 'px-2.5 py-1 text-sm',
        lg: 'px-3 py-1.5 text-base'
      }
    },
    defaultVariants: {
      color: 'default',
      size: 'md'
    }
  }
)

export const Tag = ({
  color = 'default',
  children,
  closable = false,
  onClose,
  className,
  icon,
  size = 'md'
}: TagProps) => {
  return (
    <span className={cn(tagVariants({ color, size }), className)}>
      {icon}
      {children}
      {closable && (
        <button
          type="button"
          onClick={onClose}
          className="hover:opacity-70 transition-opacity rounded-full"
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </span>
  )
}

Tag.displayName = 'Tag'
