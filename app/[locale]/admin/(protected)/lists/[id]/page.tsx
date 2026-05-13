import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { getAdminList, getListItemIds } from "@/lib/admin/queries";
import { getAdminItems } from "@/lib/admin/queries";
import { ListEditor } from "@/components/admin/list-editor";

type Props = {
  params: Promise<{ locale: string; id: string }>;
};

export default async function EditListPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);

  const [list, t] = await Promise.all([
    getAdminList(id),
    getTranslations({ locale, namespace: "admin.listEditor" }),
  ]);

  if (!list) notFound();

  const [itemIds, { items: allItems }] = await Promise.all([
    getListItemIds(id),
    getAdminItems({ pageSize: 500 }),
  ]);

  // Fetch current phone from the server route
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "";
  let currentPhone = "";
  try {
    const res = await fetch(`${siteUrl}/api/admin/lists/${id}/phone`, {
      cache: "no-store",
      headers: { cookie: "" },
    });
    if (res.ok) {
      const data = await res.json();
      currentPhone = data.phone ?? "";
    }
  } catch {
    // phone will be empty on SSR if service is unavailable
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <h1 className="text-2xl font-semibold tracking-tight">{t("editTitle")}</h1>
      <ListEditor
        mode="edit"
        initial={{ ...list, whatsapp_phone: currentPhone }}
        initialItemIds={itemIds}
        allItems={allItems}
        locale={locale}
      />
    </div>
  );
}
