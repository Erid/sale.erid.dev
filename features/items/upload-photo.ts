import type { ItemImage } from "@/lib/catalog/types"
import { orFailed } from "@/lib/or-failed"
import { createClient } from "@/lib/supabase/client"
import { addPhoto } from "./photo-actions"

/** For the `accept` attribute of file inputs. */
export const PHOTO_TYPES = "image/jpeg,image/png,image/webp,image/gif"

export type UploadProblem = "invalidType" | "maxSize" | "uploadError"

type UploadResult =
  { photo: ItemImage; problem?: undefined } | { photo?: undefined; problem: UploadProblem }

/** Sends a photo from the browser straight to storage, then adds it to the item. */
export async function uploadPhoto(itemId: string, file: File): Promise<UploadResult> {
  const extension = extensions[file.type]
  if (!extension) return { problem: "invalidType" }
  // The bucket has the same limit.
  if (file.size > 10 * 1024 * 1024) return { problem: "maxSize" }
  const size = await measure(file)
  if (!size) return { problem: "uploadError" }

  const bucket = createClient().storage.from("item-images")
  const path = `${itemId}/${crypto.randomUUID()}.${extension}`
  const upload = await bucket.upload(path, file)
  if (upload.error) return { problem: "uploadError" }

  const { photo } = await orFailed(addPhoto({ item_id: itemId, storage_path: path, ...size }))
  // The file stays: if only the answer was lost, the photo exists and needs it.
  return photo ? { photo } : { problem: "uploadError" }
}

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
}

/** The size in pixels, or null when the browser can't read the picture. */
async function measure(file: File) {
  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
    return { width: image.naturalWidth, height: image.naturalHeight }
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(image.src)
  }
}
