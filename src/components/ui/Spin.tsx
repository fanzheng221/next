import React from 'react'
import { cn } from '@/lib/utils'
import { Loader2 } from 'lucide-react'

export interface SpinProps {
  spinning?: boolean
  size?: 'sm' | 'md' | 'lg' | number
  className?: string
  children?: React.ReactNode
  tip?: string
  fullscreen?: boolean
}

export const Spin = ({
  spinning = true,
  size = 'md',
  className,
  children,
  tip,
  fullscreen
}: SpinProps) => {
  const getSize = () => {
    if (typeof size === 'number') return { width: size, height: size }
    switch (size) {
      case 'sm': return { width: 16, height: 16 }
      case 'lg': return { width: 32, height: 32 }
      default: return { width: 24, height: 24 }
    }
  }

  const sizeStyles = getSize()

  const spinner = (
    <div className={cn('flex flex-col items-center justify-center gap-3', className)}>
      <Loader2
        className="animate-spin text-accent-primary"
        style={sizeStyles}
      />
      {tip && (
        <p className="text-sm text-text-secondary">{tip}</p>
      )}
    </div>
  )

  if (fullscreen) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-bg-primary/80 backdrop-blur-sm z-50">
        {spinner}
      </div>
    )
  }

  if (children) {
    return (
      <div className="relative">
        <div className={cn(
          'transition-opacity duration-200',
          spinning ? 'opacity-50 pointer-events-none' : 'opacity-100'
        )}>
          {children}
        </div>
        {spinning && (
          <div className="absolute inset-0 flex items-center justify-center bg-bg-card/50 backdrop-blur-[1px]">
            {spinner}
          </div>
        )}
      </div>
    )
  }

  return spinner
}

Spin.displayName = 'Spin'
