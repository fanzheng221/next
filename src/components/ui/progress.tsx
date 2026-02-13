"use client"

import * as React from "react"
import * as ProgressPrimitive from "@radix-ui/react-progress"

import { cn } from "@/lib/utils"

export interface ProgressProps extends React.ComponentProps<typeof ProgressPrimitive.Root> {
  status?: 'normal' | 'active' | 'success' | 'exception'
  size?: 'sm' | 'default' | 'lg'
  percent?: number
}

function Progress({
  className,
  value,
  percent,
  status = 'normal',
  size = 'default',
  ...props
}: ProgressProps) {
  const progressValue = percent ?? value ?? 0

  const sizeStyles = {
    sm: 'h-1.5',
    default: 'h-2',
    lg: 'h-3'
  }

  const statusStyles = {
    normal: 'from-accent-primary to-accent-primary/80',
    active: 'from-accent-primary to-accent-primary/80 animate-pulse',
    success: 'from-success to-success/80',
    exception: 'from-error to-error/80'
  }

  const glowStyles = {
    normal: 'shadow-glow-primary',
    active: 'shadow-glow-primary',
    success: '',
    exception: ''
  }

  return (
    <ProgressPrimitive.Root
      data-slot="progress"
      className={cn(
        "bg-bg-elevated relative w-full overflow-hidden rounded-full border border-border/50 shadow-sm",
        sizeStyles[size],
        className
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className={cn(
          "h-full w-full flex-1 transition-all duration-300 bg-linear-to-r",
          statusStyles[status],
          glowStyles[status]
        )}
        style={{ transform: `translateX(-${100 - Math.min(100, Math.max(0, progressValue))}%)` }}
      />
    </ProgressPrimitive.Root>
  )
}

export { Progress }
