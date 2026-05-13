import { setRequestLocale } from "next-intl/server";
import { getAdminCategories } from "@/lib/admin/queries";
import { CategoriesManager } from "@/components/admin/categories-manager";

type Props = { params: Promise<{ locale: string }> };

export default async function AdminCategoriesPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const categories = await getAdminCategories();

  return <CategoriesManager categories={categories} />;
}
