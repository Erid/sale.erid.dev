import { Badge } from "@/components/ui/badge";
import { useTranslations } from "next-intl";
import type { Condition } from "@/lib/catalog/types";

const CONDITION_VARIANT: Record<
  Condition,
  "default" | "secondary" | "outline"
> = {
  new: "default",
  like_new: "default",
  excellent: "secondary",
  good: "secondary",
  fair: "outline",
  needs_repair: "outline",
};

interface ConditionBadgeProps {
  condition: Condition;
  className?: string;
}

export function ConditionBadge({ condition, className }: ConditionBadgeProps) {
  const t = useTranslations("item.condition");
  return (
    <Badge variant={CONDITION_VARIANT[condition]} className={className}>
      {t(condition)}
    </Badge>
  );
}
