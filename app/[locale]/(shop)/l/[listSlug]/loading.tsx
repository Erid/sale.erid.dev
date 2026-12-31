import { Skeleton } from "@/components/ui/skeleton"

export default function CollectionLoading() {
  return (
    <div className="mx-auto max-w-[1440px] px-3 pt-4 pb-8 lg:px-11 lg:pt-6">
      <Skeleton className="h-6 w-48 lg:h-8" />
      <Skeleton className="mt-2 mb-4 h-4 w-full max-w-md" />
      <Skeleton className="mb-3 h-10.5 w-full rounded-full" />
      <div className="columns-2 gap-2.5 md:columns-3 md:gap-3.5 lg:columns-4 lg:gap-4.5">
        {Array.from({ length: 12 }, (_, index) => (
          <div
            key={index}
            className="mb-2.5 break-inside-avoid rounded-2xl border border-border bg-card p-1.5 md:mb-3.5 lg:mb-4.5"
          >
            <Skeleton
              className={["aspect-3/4", "aspect-square", "aspect-4/3"][index % 3] + " w-full"}
            />
            <Skeleton className="mt-3 h-3.5 w-4/5" />
            <Skeleton className="mt-2 mb-1.5 h-3.5 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  )
}
