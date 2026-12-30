import { useTranslations } from "next-intl"
import { ExternalLink, MessageCircle, Phone } from "lucide-react"
import { PhoneDisplay } from "@/components/ui/phone-display"
import { Link } from "@/i18n/navigation"
import { whatsappUrl } from "@/lib/whatsapp"
import type { ItemSale } from "./queries"

interface ItemPanelCustomerProps {
  customer: NonNullable<ItemSale["customer"]>
  /** Notes of the request, not of the customer. */
  notes: string | null
}

/** Who requested or bought the item, and how to reach them. */
export function ItemPanelCustomer({ customer, notes }: ItemPanelCustomerProps) {
  const t = useTranslations("admin.itemPanel")

  return (
    <div className="rounded-xl bg-muted/50 p-3 space-y-1.5">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {t("currentCustomer")}
      </p>
      <p className="text-sm font-medium text-foreground">{customer.name}</p>
      <div className="text-sm text-muted-foreground">
        <PhoneDisplay phone={customer.phone} />
      </div>
      {notes && <p className="text-xs text-muted-foreground italic">{notes}</p>}
      <div className="flex gap-2 pt-1">
        <a
          href={`tel:${customer.phone}`}
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
        >
          <Phone className="h-3 w-3" />
          {t("call")}
        </a>
        <a
          href={whatsappUrl(customer.phone)}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#25D366]/40 bg-card px-2 py-1.5 text-xs font-medium hover:bg-[#25D366]/10 transition-colors"
        >
          <MessageCircle className="h-3 w-3 text-[#25D366]" />
          {t("whatsapp")}
        </a>
        <Link
          href={`/admin/customers/${customer.id}`}
          className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-2 py-1.5 text-xs font-medium hover:bg-muted transition-colors"
          title={t("viewCustomer")}
          aria-label={t("viewCustomer")}
        >
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>
    </div>
  )
}
