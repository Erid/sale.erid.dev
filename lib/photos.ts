/** The public address of a file in the `item-images` bucket. */
export function getImagePublicUrl(storagePath: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/item-images/${storagePath}`
}

/** The photo that stands for an item: the seller's choice, or else the first one. */
export function mainPhoto<T extends { is_primary: boolean }>(photos: T[]): T | undefined {
  return photos.find((photo) => photo.is_primary) ?? photos[0]
}
