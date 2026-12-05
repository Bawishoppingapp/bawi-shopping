import { randomUUID } from "node:crypto"

export type PhotoWorkerConfig = { url: string; secret: string }

/**
 * Reads the Cloudflare photo Worker settings (infra/photo-worker). Returns
 * null when either is missing, so callers can refuse uploads instead of
 * saving unprocessed seller photos.
 */
export function photoWorkerConfig(env = process.env): PhotoWorkerConfig | null {
  const url = env.PHOTO_WORKER_URL?.trim()
  const secret = env.PHOTO_WORKER_SECRET?.trim()
  return url && secret ? { url, secret } : null
}

/**
 * Sends a seller photo to the Bawi photo Worker, which removes the
 * background and returns a uniform 1024x1024 catalog JPEG on Bawi's light
 * grey. Only that processed image is ever stored.
 */
export async function standardizeProductImage(
  file: Express.Multer.File,
  config: PhotoWorkerConfig
) {
  const response = await fetch(config.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.secret}`,
      "Content-Type": file.mimetype,
    },
    body: Uint8Array.from(file.buffer),
    signal: AbortSignal.timeout(60_000),
  })

  if (!response.ok) {
    throw new Error(`Photo worker failed with status ${response.status}`)
  }

  const image = Buffer.from(await response.arrayBuffer())
  if (image.length < 3 || image[0] !== 0xff || image[1] !== 0xd8 || image[2] !== 0xff) {
    throw new Error("Photo worker did not return a JPEG image")
  }

  return {
    filename: `${randomUUID()}.jpg`,
    mimeType: "image/jpeg",
    content: image.toString("base64"),
    access: "public" as const,
  }
}
