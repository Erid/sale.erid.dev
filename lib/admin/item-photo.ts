import { createClient } from "@/lib/supabase/client"

export async function uploadItemPhoto(
  itemId: string,
  file: File,
  position: number
) {
  const extension = extensions[file.type]
  if (!extension) throw new Error("invalidType")
  if (file.size > 10 * 1024 * 1024) throw new Error("maxSize")

  const image = new Image()
  image.src = URL.createObjectURL(file)
  try {
    await image.decode()
  } finally {
    URL.revokeObjectURL(image.src)
  }

  const db = createClient()
  const bucket = db.storage.from("item-images")
  const path = `${itemId}/${crypto.randomUUID()}.${extension}`
  const upload = await bucket.upload(path, file)
  if (upload.error) throw upload.error

  const result = await db
    .from("item_images")
    .insert({
      item_id: itemId,
      storage_path: path,
      width: image.naturalWidth,
      height: image.naturalHeight,
      sort_order: position,
      is_primary: position === 0,
    })
    .select("*")
    .single()
  if (result.error) {
    await bucket.remove([path])
    throw result.error
  }
  return result.data
}

const extensions: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
}

export function photoErrorMessage(error: unknown) {
  if (
    error instanceof Error &&
    (error.message === "invalidType" || error.message === "maxSize")
  ) {
    return error.message
  }
  return "uploadError"
}
