import { setRequestLocale } from "next-intl/server";
import { getAdminTags } from "@/lib/admin/queries";
import { TagsManager } from "@/components/admin/tags-manager";

type Props = { params: Promise<{ locale: string }> };

export default async function AdminTagsPage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);

  const tags = await getAdminTags();

  return <TagsManager tags={tags} />;
}
