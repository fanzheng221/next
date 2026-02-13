export default function VideosSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="glass-card overflow-hidden">
          <div className="aspect-video bg-bg-card-hover animate-pulse" />
          <div className="p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div className="h-5 w-3/4 bg-bg-card-hover animate-pulse rounded" />
              <div className="h-4 w-16 bg-bg-card-hover animate-pulse rounded-full" />
            </div>
            <div className="h-4 w-full bg-bg-card-hover animate-pulse rounded" />
            <div className="space-y-1">
              <div className="h-3 w-full bg-bg-card-hover animate-pulse rounded" />
              <div className="h-3 w-2/3 bg-bg-card-hover animate-pulse rounded" />
            </div>
            <div className="h-2 w-full bg-bg-card-hover animate-pulse rounded-full" />
            <div className="flex gap-2 pt-2">
              <div className="flex-1 h-8 bg-bg-card-hover animate-pulse rounded-lg" />
              <div className="flex-1 h-8 bg-bg-card-hover animate-pulse rounded-lg" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
