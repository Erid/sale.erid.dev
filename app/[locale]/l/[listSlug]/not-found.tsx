import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { buttonVariants } from "@/components/ui/button";
import { PackageOpen } from "lucide-react";
import { cn } from "@/lib/utils";

export default async function ListNotFound() {
  const t = await getTranslations("common");

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-32 text-center px-4">
      <div className="rounded-full bg-muted p-5">
        <PackageOpen className="h-10 w-10 text-muted-foreground" />
      </div>
      <div className="space-y-1">
        <h2 className="text-xl font-semibold">Collection not found</h2>
        <p className="text-muted-foreground text-sm max-w-xs">
          This collection may be private or no longer available.
        </p>
      </div>
      <Link href="/" className={cn(buttonVariants({ variant: "outline" }))}>
        {t("back")}
      </Link>
    </div>
  );
}
