import type { Currency } from "@/lib/catalog/types";

interface PriceProps {
  amount: number;
  currency: Currency;
  className?: string;
}

const formatters: Record<Currency, Intl.NumberFormat> = {
  USD: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }),
  CRC: new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }),
};

export function Price({ amount, currency, className }: PriceProps) {
  const formatted = formatters[currency]?.format(amount) ?? `${currency} ${amount}`;
  return <span className={className}>{formatted}</span>;
}
