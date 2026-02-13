import { AppLayout } from '@/components/layout/AppLayout'
import { AuthGuard } from '@/components/auth/AuthGuard'
import type { Metadata } from "next"

export const metadata: Metadata = {
  title: "控制台",
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <AuthGuard checkOnMount={true}>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  )
}
