import { Skeleton } from "@/components/ui/skeleton"

export default function ItemLoading() {
  return (
    <div className="container mx-auto px-4 py-8 lg:py-12 max-w-6xl">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery skeleton */}
        <div className="space-y-3">
          <Skeleton className="w-full aspect-4/3 rounded-3xl" />
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16 w-16 rounded-xl shrink-0" />
            ))}
          </div>
        </div>

        {/* Details skeleton */}
        <div className="space-y-6">
          {/* Eyebrow chips */}
          <div className="flex gap-2">
            <Skeleton className="h-6 w-20 rounded-full" />
            <Skeleton className="h-6 w-16 rounded-full" />
            <Skeleton className="h-6 w-14 rounded-full" />
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Skeleton className="h-10 w-5/6 rounded-xl" />
            <Skeleton className="h-10 w-3/4 rounded-xl" />
          </div>

          {/* Price */}
          <Skeleton className="h-10 w-28 rounded-xl" />

          {/* Description */}
          <div className="space-y-2">
            <Skeleton className="h-3 w-24 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-5/6 rounded" />
            <Skeleton className="h-4 w-4/5 rounded" />
          </div>

          {/* Tags */}
          <div className="flex gap-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-6 w-16 rounded-full" />
            ))}
          </div>

          <div className="border-t border-border/40" />

          {/* CTA */}
          <div className="space-y-3">
            <Skeleton className="h-12 w-full rounded-full" />
            <Skeleton className="h-12 w-full rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}
