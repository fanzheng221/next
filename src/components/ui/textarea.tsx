import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        // Base styles
        "flex min-h-20 w-full rounded-lg border border-border bg-bg-tertiary px-4 py-3 text-sm text-text-primary placeholder:text-text-tertiary shadow-sm transition-all duration-200",

        // Focus states
        "focus-visible:border-cta focus-visible:shadow-[0_0_0_2px_rgba(225,29,72,0.2)] focus-visible:outline-none",

        // Disabled state
        "disabled:cursor-not-allowed disabled:opacity-50",

        // Error state
        "aria-invalid:border-error aria-invalid:ring-error/20",

        // Resize
        "resize-y",

        className
      )}
      {...props}
    />
  )
}

export { Textarea }
