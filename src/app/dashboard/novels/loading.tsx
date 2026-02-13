export default function NovelsLoading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-9 w-36 bg-bg-card-hover animate-pulse rounded-lg" />
          <div className="h-5 w-56 bg-bg-card-hover animate-pulse rounded" />
        </div>
        <div className="h-11 w-32 bg-bg-card-hover animate-pulse rounded-xl" />
      </div>

      {/* Novels Grid Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="glass-card h-64 flex flex-col">
            <div className="flex-1 space-y-4">
              <div className="flex items-start justify-between">
                <div className="h-6 w-3/4 bg-bg-card-hover animate-pulse rounded" />
                <div className="h-5 w-16 bg-bg-card-hover animate-pulse rounded-full" />
              </div>
              <div className="h-4 w-full bg-bg-card-hover animate-pulse rounded" />
              <div className="h-4 w-2/3 bg-bg-card-hover animate-pulse rounded" />
              <div className="flex gap-4">
                <div className="h-4 w-20 bg-bg-card-hover animate-pulse rounded" />
                <div className="h-4 w-20 bg-bg-card-hover animate-pulse rounded" />
              </div>
              <div className="pt-3 border-t border-bg-elevated">
                <div className="h-4 w-24 bg-bg-card-hover animate-pulse rounded" />
              </div>
            </div>
            <div className="flex gap-2 mt-4 pt-4 border-t border-bg-elevated">
              <div className="flex-1 h-9 bg-bg-card-hover animate-pulse rounded-lg" />
              <div className="flex-1 h-9 bg-bg-card-hover animate-pulse rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
