"use client"

import * as React from "react"
import * as TabsPrimitive from "@radix-ui/react-tabs"
import { cn } from "@/lib/utils"

function Tabs({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Root>) {
  return (
    <TabsPrimitive.Root
      data-slot="tabs"
      className={cn("flex flex-col gap-4", className)}
      {...props}
    />
  )
}

function TabsList({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      data-slot="tabs-list"
      className={cn(
        "glass inline-flex h-12 items-center justify-center rounded-xl p-1.5 border border-border/50",
        className
      )}
      {...props}
    />
  )
}

function TabsTrigger({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      data-slot="tabs-trigger"
      className={cn(
        "data-[state=active]:bg-accent-primary/20 data-[state=active]:text-accent-primary data-[state=active]:shadow-sm inline-flex h-9 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-medium text-text-secondary transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-primary/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
        className
      )}
      {...props}
    />
  )
}

function TabsContent({
  className,
  ...props
}: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      data-slot="tabs-content"
      className={cn("flex-1 outline-none", className)}
      {...props}
    />
  )
}

// Ant Design-style Tabs wrapper
export interface TabsItem {
  key: string
  label: React.ReactNode
  icon?: React.ReactNode
  children: React.ReactNode
  disabled?: boolean
}

export interface TabsPropsAnt {
  defaultActiveKey?: string
  activeKey?: string
  items: TabsItem[]
  className?: string
  onActiveKeyChange?: (key: string) => void
}

function AntTabs({
  defaultActiveKey,
  activeKey: controlledActiveKey,
  items,
  className,
  onActiveKeyChange,
}: TabsPropsAnt) {
  const [internalActiveKey, setInternalActiveKey] = React.useState(defaultActiveKey || items[0]?.key)

  const activeKey = controlledActiveKey ?? internalActiveKey

  const handleValueChange = (value: string) => {
    if (!controlledActiveKey) {
      setInternalActiveKey(value)
    }
    onActiveKeyChange?.(value)
  }

  return (
    <Tabs value={activeKey} onValueChange={handleValueChange} className={className}>
      <TabsList>
        {items.map((item) => (
          <TabsTrigger
            key={item.key}
            value={item.key}
            disabled={item.disabled}
          >
            {item.icon}
            {item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.key} value={item.key}>
          {item.children}
        </TabsContent>
      ))}
    </Tabs>
  )
}

export { Tabs, TabsList, TabsTrigger, TabsContent, AntTabs as TabsAnt }
