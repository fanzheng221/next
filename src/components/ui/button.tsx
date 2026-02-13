import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { Loader2 } from "lucide-react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-all duration-200 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-2 focus-visible:ring-cta/50 cursor-pointer",
  {
    variants: {
      variant: {
        default: "bg-cta text-white hover:bg-cta/90",
        destructive:
          "bg-error text-white hover:bg-error/90 focus-visible:ring-error/50",
        outline:
          "border border-border bg-bg-card hover:bg-bg-card-hover text-text-primary shadow-sm",
        secondary:
          "bg-bg-card hover:bg-bg-card-hover border border-glass-border text-text-primary",
        ghost:
          "text-text-primary hover:bg-bg-tertiary hover:text-white",
        link: "text-cta underline-offset-4 hover:underline",
        primary: "bg-cta text-white hover:bg-cta/90 shadow-lg hover:shadow-xl",
        glass: "glass text-text-primary hover:bg-bg-card-hover border-glass-border",
      },
      size: {
        default: "h-10 px-6 py-2.5 has-[>svg]:px-4",
        sm: "h-8 rounded-md gap-1.5 px-4 text-xs has-[>svg]:px-3",
        lg: "h-12 rounded-lg px-8 text-base has-[>svg]:px-5",
        icon: "size-10 rounded-lg",
        "icon-sm": "size-8 rounded-md",
        "icon-lg": "size-12 rounded-lg",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ComponentProps<"button">,
    VariantProps<typeof buttonVariants> {
    asChild?: boolean
    icon?: React.ReactNode
    loading?: boolean
    block?: boolean
  }

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  icon,
  loading = false,
  block = false,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(
        buttonVariants({ variant, size, className }),
        block && "w-full"
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="animate-spin shrink-0" />}
      {!loading && icon && <span className="shrink-0">{icon}</span>}
      {children && <span className="flex items-center">{children}</span>}
    </Comp>
  )
}

export { Button, buttonVariants }
