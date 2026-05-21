import { Skeleton } from "@/components/ui/skeleton"

export default function CatalogLoading() {
  return (
    <div className="container mx-auto px-4 py-6">
      <div className="flex gap-6">
        {/* Sidebar skeleton */}
        <aside className="hidden md:block w-56 shrink-0 space-y-3">
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-8 w-full" />
          <Skeleton className="h-24 w-full" />
        </aside>

        {/* Masonry skeleton grid */}
        <div className="flex-1">
          <div className="columns-2 sm:columns-3 lg:columns-4 gap-3 space-y-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div
                key={i}
                className="break-inside-avoid rounded-xl overflow-hidden border border-border/50"
                style={{ breakInside: "avoid", marginBottom: "0.75rem" }}
              >
                <Skeleton
                  className="w-full"
                  style={{
                    aspectRatio:
                      i % 3 === 0 ? "3/4" : i % 3 === 1 ? "1/1" : "4/3",
                  }}
                />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
