"use client"

import * as React from "react"
import * as LabelPrimitive from "@radix-ui/react-label"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// ============ Field ============
// Wrapper component for form fields with data-invalid support

const Field = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & {
    "data-invalid"?: boolean
  }
>(({ className, "data-invalid": dataInvalid, ...props }, ref) => (
  <div
    ref={ref}
    data-invalid={dataInvalid}
    className={cn("space-y-2", className)}
    {...props}
  />
))
Field.displayName = "Field"

// ============ FieldLabel ============
// Label component for form fields

const FieldLabel = React.forwardRef<
  React.ComponentRef,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root>
>(({ className, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(
      "text-sm font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70 inline-flex leading-5 gap-x-1",
      className
    )}
    {...props}
  />
))
FieldLabel.displayName = "FieldLabel"

// ============ FieldDescription ============
// Helper text description for form fields

const FieldDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn("text-sm text-text-muted", className)}
    {...props}
  />
))
FieldDescription.displayName = "FieldDescription"

// ============ FieldError ============
// Error message display component

const FieldError = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement> & {
    errors?: Array<{ message?: string } | null | undefined>
  }
>(({ className, errors, children, ...props }, ref) => {
    // Filter out null/undefined errors and get the first error message
    const validErrors = errors?.filter((e): e is { message?: string } => e != null)
    if (!validErrors || validErrors.length === 0) return null
    const errorMessage = validErrors[0]?.message || children

    return (
      <p
        ref={ref}
        className={cn("text-sm text-error font-medium", className)}
        {...props}
      >
        {errorMessage}
      </p>
    )
  }
)
FieldError.displayName = "FieldError"

// ============ FieldGroup ============
// Group component for related form fields

const FieldGroup = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("space-y-4", className)}
    {...props}
  />
))
FieldGroup.displayName = "FieldGroup"

// ============ FieldSet ============
// Fieldset component for grouping radio/checkbox inputs

const FieldSet = React.forwardRef<
  HTMLFieldSetElement,
  React.HTMLAttributes<HTMLFieldSetElement> & {
    "data-invalid"?: boolean
  }
>(({ className, "data-invalid": dataInvalid, ...props }, ref) => (
  <fieldset
    ref={ref}
    data-invalid={dataInvalid}
    className={cn("space-y-4", className)}
    {...props}
  />
))
FieldSet.displayName = "FieldSet"

// ============ FieldLegend ============
// Legend component for fieldset

const FieldLegend = React.forwardRef<
  HTMLLegendElement,
  React.HTMLAttributes<HTMLLegendElement>
>(({ className, ...props }, ref) => (
  <legend
    ref={ref}
    className={cn(
      "text-sm font-medium leading-none",
      className
    )}
    {...props}
  />
))
FieldLegend.displayName = "FieldLegend"

// ============ FieldContent ============
// Content wrapper for field inputs

const FieldContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("relative", className)}
    {...props}
  />
))
FieldContent.displayName = "FieldContent"

// ============ FieldTitle ============
// Title component for field sections

const FieldTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement> & {
    level?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6"
  }
>(({ className, level = "h3", ...props }, ref) => {
  const Tag = level
  return (
    <Tag
      ref={ref as React.Ref<HTMLHeadingElement>}
      className={cn("text-lg font-semibold text-text-primary", className)}
      {...props}
    />
  )
})
FieldTitle.displayName = "FieldTitle"

// ============ FieldSeparator ============
// Visual separator for field sections

const FieldSeparator = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("h-px bg-border", className)}
    {...props}
  />
))
FieldSeparator.displayName = "FieldSeparator"

export {
  Field,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldSet,
  FieldLegend,
  FieldContent,
  FieldTitle,
  FieldSeparator,
}
