import { useTranslations } from "next-intl"
import { Price } from "@/components/price"
import { AddToCartButton } from "@/features/cart/add-to-cart-button"
import { AskButtons } from "@/features/cart/ask-buttons"
import { cn } from "@/lib/utils"
import type { ItemPage } from "./queries"

/** The ways to request an item. A phone shows the cart button in the bar below instead. */
export function ItemActions({ item, className }: { item: ItemPage; className?: string }) {
  const t = useTranslations()
  const isAvailable = item.availability_status === "available"

  return (
    <div className={cn("space-y-2.5 rounded-2xl border border-border bg-card p-3.5", className)}>
      <AddToCartButton
        itemId={item.id}
        listSlugs={item.lists.map(({ slug }) => slug)}
        isAvailable={isAvailable}
        className="hidden w-full lg:inline-flex"
      />
      <p className="text-[11.5px] font-semibold text-muted-foreground">{t("item.askDirectly")}</p>
      <AskButtons itemId={item.id} listSlug={item.lists[0].slug} isAvailable={isAvailable} />
      <p className="text-[11.5px] text-muted-foreground lg:text-center">{t("cart.draftNote")}</p>
    </div>
  )
}

/** Keeps the price and the ways to request the item under the thumb while a phone scrolls. */
export function ItemActionBar({ item }: { item: ItemPage }) {
  const t = useTranslations("item.availability")
  const isAvailable = item.availability_status === "available"

  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex items-center gap-2 border-t border-border bg-header-bg px-3 pt-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
      <div className="min-w-14">
        <Price
          amount={item.price}
          currency={item.currency}
          className="block text-[15.5px] leading-none font-extrabold"
        />
        <p
          className={cn(
            "mt-1 text-[10px] leading-none font-bold",
            isAvailable ? "text-sage-fg" : "text-muted-foreground",
          )}
        >
          {t(item.availability_status)}
        </p>
      </div>
      <AskButtons
        itemId={item.id}
        listSlug={item.lists[0].slug}
        isAvailable={isAvailable}
        compact
      />
      <AddToCartButton
        itemId={item.id}
        listSlugs={item.lists.map(({ slug }) => slug)}
        isAvailable={isAvailable}
        className="h-11 min-w-0 flex-1 px-3 text-[13px]"
      />
    </div>
  )
}
