// UI Components - shadcn/ui based

// Toast/Sonner (shadcn)
export { Toaster } from '@/components/ui/sonner'

// Field (shadcn - replaces old Form components)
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
} from '@/components/ui/field'

// Button
export { Button, buttonVariants } from '@/components/ui/button'
export type { VariantProps } from 'class-variance-authority'

// Card (shadcn)
export { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, CardAction } from '@/components/ui/card'
export type { CardProps } from '@/components/ui/card'

// Input & TextArea (shadcn)
export { Input } from '@/components/ui/input'
export { Textarea as TextArea } from '@/components/ui/textarea'

// Label (shadcn)
export { Label } from '@/components/ui/label'


// Progress (shadcn)
export { Progress } from '@/components/ui/progress'
export type { ProgressProps } from '@/components/ui/progress'

// Dialog/Modal (shadcn)
export {
  Dialog,
  DialogPortal,
  DialogOverlay,
  DialogTrigger,
  DialogClose,
  DialogContent,
  DialogHeader,
  DialogFooter,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'

// Modal wrapper
export { Modal, confirm, info, success, error, warning } from '@/components/ui/Modal'
export type { ModalProps } from '@/components/ui/Modal'

// Tabs (shadcn)
export { TabsList, TabsTrigger, TabsContent, TabsAnt as Tabs } from '@/components/ui/tabs'
export type { TabsPropsAnt, TabsItem } from '@/components/ui/tabs'

// Select (shadcn)
export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

// Slider (shadcn)
export { Slider } from '@/components/ui/slider'

// Badge (shadcn)
export { Badge, badgeVariants } from '@/components/ui/badge'

// Custom components (not in shadcn)
export { Spin } from '@/components/ui/Spin'
export type { SpinProps } from '@/components/ui/Spin'

export { Empty } from '@/components/ui/Empty'
export type { EmptyProps } from '@/components/ui/Empty'

export { Tag } from '@/components/ui/Tag'
export type { TagProps, TagColor } from '@/components/ui/Tag'

// Re-export react-hook-form and zod utilities (client-side only)
export { useForm, useFieldArray, useFormContext } from 'react-hook-form'
export type { ControllerProps, FieldPath, FieldPathValue, FieldValues, Path, PathValue } from 'react-hook-form'
export { zodResolver } from '@hookform/resolvers/zod'
export { z } from 'zod'
