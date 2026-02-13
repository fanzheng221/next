export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      {/* Header Skeleton */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-bg-card-hover animate-pulse rounded-lg" />
          <div className="h-4 w-64 bg-bg-card-hover animate-pulse rounded" />
        </div>
        <div className="h-10 w-32 bg-bg-card-hover animate-pulse rounded-xl" />
      </div>

      {/* Stats Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {[1, 2, 3].map((i) => (
          <div key={i} className="glass-card h-32">
            <div className="flex items-start justify-between mb-4">
              <div className="w-12 h-12 bg-bg-card-hover animate-pulse rounded-xl" />
              <div className="w-16 h-8 bg-bg-card-hover animate-pulse rounded" />
            </div>
            <div className="h-4 w-24 bg-bg-card-hover animate-pulse rounded" />
          </div>
        ))}
      </div>

      {/* Quick Actions Skeleton */}
      <div>
        <div className="h-6 w-32 bg-bg-card-hover animate-pulse rounded mb-6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="glass-card h-40">
              <div className="w-16 h-16 bg-bg-card-hover animate-pulse rounded-xl mb-4" />
              <div className="h-5 w-32 bg-bg-card-hover animate-pulse rounded mb-2" />
              <div className="h-4 w-full bg-bg-card-hover animate-pulse rounded" />
            </div>
          ))}
        </div>
      </div>

      {/* Recent Activity Skeleton */}
      <div className="glass-card">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 w-32 bg-bg-card-hover animate-pulse rounded" />
          <div className="h-4 w-20 bg-bg-card-hover animate-pulse rounded" />
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-4 p-4 rounded-xl bg-bg-elevated/50">
              <div className="w-10 h-10 bg-bg-card-hover animate-pulse rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-48 bg-bg-card-hover animate-pulse rounded" />
                <div className="h-3 w-32 bg-bg-card-hover animate-pulse rounded" />
              </div>
              <div className="h-4 w-12 bg-bg-card-hover animate-pulse rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
