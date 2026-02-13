import Link from 'next/link';
import { Suspense } from 'react';
import { Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import DashboardStats from './DashboardStats';
import DashboardSkeleton from './DashboardSkeleton';

export default function DashboardPage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold text-text-primary mb-2">欢迎回来</h1>
          <p className="text-lg text-text-secondary">准备好开始新的创作了吗？</p>
        </div>
        <Link href="/dashboard/novels/new">
          <Button size="lg" className="bg-cta hover:bg-cta/90 shadow-lg shadow-cta/25">
            <Sparkles className="w-5 h-5 mr-2 flex-shrink-0" />
            <span>新建项目</span>
          </Button>
        </Link>
      </div>

      <Suspense fallback={<DashboardSkeleton />}>
        <DashboardStats />
      </Suspense>
    </div>
  );
}
