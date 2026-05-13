import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { AvailabilityStatus } from "@/lib/catalog/types";

interface ItemStatusBadgeProps {
  status: AvailabilityStatus;
  className?: string;
}

export function ItemStatusBadge({ status, className }: ItemStatusBadgeProps) {
  const t = useTranslations("item.availability");

  if (status === "available") return null;

  return (
    <Badge
      variant={status === "sold" ? "destructive" : "secondary"}
      className={className}
    >
      {t(status)}
    </Badge>
  );
}
