import { useTranslations } from "next-intl"
import { EmptyState } from "@/components/empty-state"
import { cn } from "@/lib/utils"
import { CollectionCard } from "./collection-card"
import type { Collection } from "./queries"

export function Home({ collections }: { collections: Collection[] }) {
  const t = useTranslations("home")
  const count = collections.length

  return (
    <div className="mx-auto max-w-[1320px] px-3.5 pt-4 pb-8 lg:px-11 lg:pt-8 lg:pb-13">
      <div className="mb-3.5 flex flex-col gap-2.5 lg:mb-5.5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-[23px] leading-[1.15] font-extrabold tracking-[-0.025em] lg:text-[32px]">
            {t("publicLists")}
          </h1>
          <p className="mt-1 max-w-[600px] text-[13px] text-muted-foreground lg:text-[14.5px]">
            {t("subtitle")}
          </p>
        </div>
        {count > 0 && (
          <p className="shrink-0 font-mono text-[11px] text-muted-foreground">
            {t("openCount", { count })}
          </p>
        )}
      </div>

      {count === 0 ? (
        <EmptyState title={t("listsEmpty")} description={t("listsEmptyHint")} />
      ) : (
        <div
          className={cn(
            "grid gap-3.5 lg:gap-5",
            count > 1 && "sm:grid-cols-2",
            count > 2 && "lg:grid-cols-3",
          )}
        >
          {collections.map((collection, index) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              isOnly={count === 1}
              isFirst={index === 0}
            />
          ))}
        </div>
      )}
    </div>
  )
}
