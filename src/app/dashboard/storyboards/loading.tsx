export default function StoryboardsSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3, 4, 5, 6].map((i) => (
        <div key={i} className="glass-card h-80 flex flex-col">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center gap-2 flex-1">
              <div className="w-5 h-5 bg-bg-card-hover animate-pulse rounded" />
              <div className="h-6 w-3/4 bg-bg-card-hover animate-pulse rounded" />
            </div>
            <div className="h-5 w-16 bg-bg-card-hover animate-pulse rounded-full" />
          </div>

          <div className="space-y-2 flex-1">
            <div className="h-4 w-full bg-bg-card-hover animate-pulse rounded" />
            <div className="h-4 w-2/3 bg-bg-card-hover animate-pulse rounded" />
            <div className="h-4 w-1/2 bg-bg-card-hover animate-pulse rounded" />
          </div>

          <div className="mt-4 pt-4 border-t border-glass-border">
            <div className="flex items-center justify-between mb-2">
              <div className="h-4 w-16 bg-bg-card-hover animate-pulse rounded" />
              <div className="h-4 w-12 bg-bg-card-hover animate-pulse rounded" />
            </div>
            <div className="h-2 w-full bg-bg-card-hover animate-pulse rounded-full" />
          </div>

          <div className="flex gap-2 mt-4 pt-4 border-t border-glass-border">
            <div className="flex-1 h-9 bg-bg-card-hover animate-pulse rounded-lg" />
            <div className="flex-1 h-9 bg-bg-card-hover animate-pulse rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
