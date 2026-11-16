import type { ItemInput } from "./schemas"
import { createClient } from "@/lib/supabase/client"

export async function saveItem(values: ItemInput, existingId?: string) {
  const { tag_ids, list_ids, ...item } = values
  return createClient().rpc("save_item", {
    existing_id: existingId,
    tag_ids,
    list_ids,
    item_data: {
      ...item,
      name_en: item.name_en || null,
      description: item.description || null,
      description_en: item.description_en || null,
      category_id: item.category_id || null,
      comparison_url: item.comparison_url || null,
      location_area: item.location_area || null,
    },
  })
}
