import { Skeleton } from "@/components/ui/skeleton"

export default function HomeLoading() {
  return (
    <div className="mx-auto max-w-[1320px] px-3.5 pt-4 pb-8 lg:px-11 lg:pt-8">
      <Skeleton className="h-7 w-52 lg:h-9 lg:w-72" />
      <Skeleton className="mt-2 mb-9 h-9 w-full max-w-[600px] lg:mb-6 lg:h-5" />
      <div className="rounded-2xl border border-border bg-card p-2">
        <Skeleton className="h-57.5 w-full lg:h-87.5" />
        <div className="space-y-3 p-2 pt-4">
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
      </div>
    </div>
  )
}
