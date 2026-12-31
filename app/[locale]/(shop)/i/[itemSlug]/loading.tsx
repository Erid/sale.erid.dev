import { Skeleton } from "@/components/ui/skeleton"

export default function ItemLoading() {
  return (
    <div className="mx-auto max-w-[1280px] px-3.25 pt-3 pb-24 lg:px-11 lg:pt-6">
      <Skeleton className="mb-3 h-8.5 w-48 rounded-full" />
      <div className="grid gap-3.5 lg:grid-cols-[1.18fr_1fr] lg:gap-10">
        <Skeleton className="h-75 rounded-2xl lg:h-135" />
        <div className="space-y-3.5">
          <Skeleton className="h-6 w-44 rounded-full" />
          <Skeleton className="h-7 w-4/5 lg:h-9" />
          <Skeleton className="h-8 w-24" />
          <Skeleton className="h-28 rounded-2xl" />
          <Skeleton className="h-28 rounded-2xl" />
        </div>
      </div>
    </div>
  )
}
