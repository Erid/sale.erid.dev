import { Skeleton } from "@/components/ui/skeleton"

export default function CatalogLoading() {
  return (
    <div>
      {/* List header skeleton */}
      <div className="bg-linear-to-b from-linen to-background border-b border-border/40">
        <div className="container mx-auto px-4 py-8 sm:py-10">
          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6">
            <div className="space-y-3 max-w-xl">
              <Skeleton className="h-3 w-20 rounded-full" />
              <Skeleton className="h-9 w-64 rounded-xl" />
              <Skeleton className="h-4 w-80 rounded-lg" />
            </div>
            <div className="flex gap-1.5 shrink-0">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-6">
        {/* Filter bar skeleton */}
        <div className="mb-5 flex items-center gap-2">
          <Skeleton className="h-9 flex-1 max-w-xs rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
          <Skeleton className="h-9 w-24 rounded-full" />
        </div>

        {/* Masonry skeleton — variable heights for realistic feel */}
        <div className="columns-2 sm:columns-3 lg:columns-4 gap-3">
          {Array.from({ length: 12 }).map((_, i) => {
            const heights = [
              "aspect-3/4",
              "aspect-square",
              "aspect-4/3",
              "aspect-3/4",
              "aspect-square",
            ]
            const h = heights[i % heights.length]
            return (
              <div
                key={i}
                className="break-inside-avoid mb-3 overflow-hidden rounded-2xl bg-card shadow-card"
              >
                <Skeleton className={`w-full ${h}`} />
                <div className="px-3.5 py-3 space-y-1.5">
                  <Skeleton className="h-3.5 w-4/5 rounded" />
                  <Skeleton className="h-3 w-1/3 rounded" />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
