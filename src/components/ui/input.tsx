import * as React from "react"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        // Base styles
        "flex h-10 w-full rounded-lg border border-border bg-bg-tertiary px-4 py-2.5 text-sm text-text-primary placeholder:text-text-tertiary shadow-sm transition-all duration-200",

        // Focus states
        "focus-visible:border-cta focus-visible:shadow-[0_0_0_2px_rgba(225,29,72,0.2)] focus-visible:outline-none",

        // Disabled state
        "disabled:cursor-not-allowed disabled:opacity-50",

        // Error state
        "aria-invalid:border-error aria-invalid:ring-error/20",

        className
      )}
      {...props}
    />
  )
}

// Lazy load Textarea to avoid circular dependency
let TextareaComponent: React.ComponentType<React.ComponentProps<"textarea">> | null = null

function getTextarea() {
  if (!TextareaComponent) {
    TextareaComponent = require("./textarea").Textarea
  }
  return TextareaComponent
}

// Add TextArea as a namespace property
Input.TextArea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<"textarea">>(
  (props, ref) => {
    const Textarea = getTextarea()
    return <textarea ref={ref} {...props} />
  }
)

export { Input }
