// ---------------------------------------------------------------------------
// Supabase Storage public URL helper
// ---------------------------------------------------------------------------

export function getImagePublicUrl(storagePath: string): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  return `${base}/storage/v1/object/public/item-images/${storagePath}`;
}

/**
 * Returns a transform URL for thumbnails using Supabase Image Transforms.
 * Falls back to the full URL if width/quality aren't needed.
 */
export function getImageTransformUrl(
  storagePath: string,
  opts: { width?: number; quality?: number } = {}
): string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const params = new URLSearchParams();
  if (opts.width) params.set("width", String(opts.width));
  if (opts.quality) params.set("quality", String(opts.quality));
  const query = params.toString();
  return `${base}/storage/v1/render/image/public/item-images/${storagePath}${query ? `?${query}` : ""}`;
}
