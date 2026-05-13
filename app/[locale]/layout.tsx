import { NextIntlClientProvider, hasLocale } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { LocaleSwitcher } from "@/components/locale-switcher";
import { CartHydrator } from "@/components/cart/cart-hydrator";
import { CartHeaderControls } from "@/components/cart/cart-header-controls";
import { Toaster } from "@/components/ui/sonner";
import { PublicHeaderGuard } from "@/components/public-header-guard";

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);

  const messages = (await import(`../../messages/${locale}.json`)).default;

  return (
    <NextIntlClientProvider locale={locale} messages={messages}>
      <CartHydrator />
      <PublicHeaderGuard>
        <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto flex h-14 items-center justify-between px-4">
            <span className="font-semibold text-sm tracking-tight">
              🏷️ Garage Sale
            </span>
            <div className="flex items-center gap-1">
              <CartHeaderControls />
              <LocaleSwitcher />
            </div>
          </div>
        </header>
      </PublicHeaderGuard>
      <main className="flex-1">{children}</main>
      <Toaster />
    </NextIntlClientProvider>
  );
}
