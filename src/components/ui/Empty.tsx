import React from 'react'
import { cn } from '@/lib/utils'
import { FileX, Inbox } from 'lucide-react'

export interface EmptyProps {
  image?: 'simple' | 'default' | React.ReactNode
  imageStyle?: React.CSSProperties
  description?: React.ReactNode
  children?: React.ReactNode
  className?: string
}

export const Empty = ({
  image = 'default',
  imageStyle,
  description = '暂无数据',
  children,
  className
}: EmptyProps) => {
  const renderImage = () => {
    if (React.isValidElement(image)) {
      return <div style={imageStyle}>{image}</div>
    }

    if (image === 'simple') {
      return (
        <div className="mb-4" style={imageStyle}>
          <FileX className="w-16 h-16 mx-auto text-text-muted" />
        </div>
      )
    }

    // default
    return (
      <div className="mb-6" style={imageStyle}>
        <Inbox className="w-24 h-24 mx-auto text-text-muted opacity-50" />
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col items-center justify-center py-12', className)}>
      {renderImage()}
      {description && (
        <p className="text-text-muted text-center">{description}</p>
      )}
      {children && <div className="mt-6">{children}</div>}
    </div>
  )
}

Empty.displayName = 'Empty'

Empty.PRESENTED_IMAGE_SIMPLE = 'simple'
