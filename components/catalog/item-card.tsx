"use client";

import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { useLocale } from "next-intl";
import { cn } from "@/lib/utils";
import { getImagePublicUrl } from "@/lib/catalog/image";
import { pickLocalized } from "@/lib/i18n/localized";
import { Price } from "./price";
import { ConditionBadge } from "./condition-badge";
import { ItemStatusBadge } from "./item-status-badge";
import type { ItemWithDetails } from "@/lib/catalog/types";

interface ItemCardProps {
  item: ItemWithDetails;
  className?: string;
  /** When provided by react-photo-album, the container dimensions */
  style?: React.CSSProperties;
}

export function ItemCard({ item, className, style }: ItemCardProps) {
  const locale = useLocale();
  const displayName = pickLocalized(item, locale as "en" | "es");
  const primaryImage =
    item.images.find((img) => img.is_primary) ?? item.images[0];

  const isSold = item.availability_status === "sold";
  const isRequested = item.availability_status === "requested";

  return (
    <Link href={`/i/${item.slug}`} locale={locale as "en" | "es"}>
      <div
        style={style}
        className={cn(
          "group relative overflow-hidden rounded-xl bg-card border border-border/50",
          "transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer",
          (isSold || isRequested) && "opacity-85",
          className
        )}
      >
        {/* Image */}
        <div className="relative w-full overflow-hidden bg-muted">
          {primaryImage ? (
            <Image
              src={getImagePublicUrl(primaryImage.storage_path)}
              alt={primaryImage.alt_text ?? displayName}
              width={primaryImage.width}
              height={primaryImage.height}
              className={cn(
                "w-full h-auto object-cover transition-transform duration-300 group-hover:scale-[1.02]",
                isSold && "grayscale"
              )}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            />
          ) : (
            <div className="aspect-[4/3] bg-muted flex items-center justify-center">
              <span className="text-muted-foreground text-sm">No image</span>
            </div>
          )}

          {/* Status overlay badge */}
          {(isSold || isRequested) && (
            <div className="absolute top-2 left-2">
              <ItemStatusBadge status={item.availability_status} />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="p-3 space-y-1.5">
          <h3 className="font-medium text-sm leading-tight line-clamp-2 text-foreground">
            {displayName}
          </h3>
          <div className="flex items-center justify-between gap-2">
            <Price
              amount={item.price}
              currency={item.currency}
              className="font-semibold text-sm"
            />
            <ConditionBadge condition={item.condition} className="text-xs" />
          </div>
        </div>
      </div>
    </Link>
  );
}
