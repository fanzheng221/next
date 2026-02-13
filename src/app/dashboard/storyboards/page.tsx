import Link from 'next/link';
import { Suspense } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import StoryboardsList from './StoryboardsList';
import StoryboardsSkeleton from './loading';

export default function StoryboardsPage() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text-primary mb-2">分镜管理</h1>
          <p className="text-text-secondary">管理和编辑视频分镜</p>
        </div>
        <Link href="/dashboard/storyboards/new">
          <Button size="lg" className="bg-cta hover:bg-cta/90 shadow-lg shadow-cta/25">
            <Plus className="w-5 h-5 mr-2 flex-shrink-0" />
            <span>创建新分镜</span>
          </Button>
        </Link>
      </div>

      <Suspense fallback={<StoryboardsSkeleton />}>
        <StoryboardsList />
      </Suspense>
    </div>
  );
}
