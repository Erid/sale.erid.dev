import { Skeleton } from "@/components/ui/skeleton"

export default function AdminDashboardLoading() {
  return (
    <div className="space-y-8 max-w-5xl">
      {/* Header */}
      <div className="space-y-1">
        <Skeleton className="h-7 w-36 rounded-xl" />
        <Skeleton className="h-4 w-48 rounded" />
      </div>

      {/* Inventory section */}
      <section>
        <Skeleton className="h-3 w-20 rounded mb-4" />
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border/50 bg-card p-4 shadow-soft space-y-3"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-2.5 w-20 rounded" />
                <Skeleton className="h-7 w-7 rounded-lg" />
              </div>
              <Skeleton className="h-8 w-16 rounded-xl" />
            </div>
          ))}
        </div>
      </section>

      {/* Revenue section */}
      <section>
        <Skeleton className="h-3 w-16 rounded mb-4" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="rounded-2xl border border-border/50 bg-card p-5 shadow-soft space-y-4"
            >
              <div className="flex items-center justify-between">
                <Skeleton className="h-2.5 w-24 rounded" />
                <Skeleton className="h-7 w-7 rounded-lg" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-7 w-24 rounded-xl" />
                <Skeleton className="h-4 w-28 rounded" />
              </div>
              <div className="border-t border-border/40 pt-3">
                <Skeleton className="h-3 w-40 rounded" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
