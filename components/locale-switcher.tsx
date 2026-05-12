"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { routing } from "@/i18n/routing";

export function LocaleSwitcher() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();

  const otherLocale = routing.locales.find((l) => l !== locale) ?? "en";

  function switchLocale() {
    router.replace(pathname, { locale: otherLocale });
  }

  return (
    <Button variant="ghost" size="sm" onClick={switchLocale}>
      {t("switchLanguage")}
    </Button>
  );
}
