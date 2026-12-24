import "server-only"
import { randomUUID } from "node:crypto"
import probe from "probe-image-size"
import type { createClient } from "@/lib/supabase/server"

type Supabase = Awaited<ReturnType<typeof createClient>>

export type PhotoProblem = "imageDownload" | "imageUnreadable" | "imageSave"

/** Copies a photo from the web to an item. Returns what went wrong, if anything did. */
export async function importPhoto(
  supabase: Supabase,
  itemId: string,
  url: string,
  position: number,
): Promise<PhotoProblem | null> {
  const file = await download(url)
  if (!file) return "imageDownload"

  // The address often has no extension or a wrong one, so the type comes from the file itself.
  const image = probe.sync(file)
  if (!image) return "imageUnreadable"

  const bucket = supabase.storage.from("item-images")
  const path = `${itemId}/${randomUUID()}.${image.type}`
  const upload = await bucket.upload(path, file, { contentType: image.mime })
  if (upload.error) {
    console.error("Imported photo upload failed", upload.error)
    return "imageSave"
  }

  const { error } = await supabase.from("item_images").insert({
    item_id: itemId,
    storage_path: path,
    sort_order: position,
    is_primary: position === 0,
    width: image.width,
    height: image.height,
  })
  if (error) {
    console.error("Imported photo record failed", error)
    await bucket.remove([path])
    return "imageSave"
  }
  return null
}

/** Gives up after 8 seconds, because the server has 20 to answer. */
async function download(url: string): Promise<Buffer | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(8_000) })
    return response.ok ? Buffer.from(await response.arrayBuffer()) : null
  } catch {
    return null
  }
}
