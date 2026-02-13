// Message notification system using sonner
import { toast } from 'sonner'

export const message = {
  success: (content: string, duration?: number) => toast.success(content, { duration: duration ? duration * 1000 : 4000 }),
  error: (content: string, duration?: number) => toast.error(content, { duration: duration ? duration * 1000 : 4000 }),
  info: (content: string, duration?: number) => toast.info(content, { duration: duration ? duration * 1000 : 4000 }),
  warning: (content: string, duration?: number) => toast.warning(content, { duration: duration ? duration * 1000 : 4000 }),
  loading: (content: string) => toast.loading(content),
}
