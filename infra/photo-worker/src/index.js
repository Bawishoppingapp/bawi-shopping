// Uniform catalog photo for Bawi: remove the background, centre the item
// on Bawi's light grey with even margins, and return a 1024x1024 JPEG.
// Only the Bawi backend may call it (shared secret in the Authorization header).

const BACKGROUND = "#F2F2F2"
const ITEM_BOX = 860 // item fits in this square; the rest is margin
const MARGIN = (1024 - ITEM_BOX) / 2
const MAX_BYTES = 20 * 1024 * 1024
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"])

function timingSafeEqual(a, b) {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  if (x.length !== y.length) return false
  let diff = 0
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i]
  return diff === 0
}

export default {
  async fetch(request, env) {
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 })

    const secret = env.PHOTO_WORKER_SECRET
    const auth = request.headers.get("Authorization") ?? ""
    if (!secret || !timingSafeEqual(auth, `Bearer ${secret}`)) {
      return new Response("Unauthorized", { status: 401 })
    }

    const type = (request.headers.get("Content-Type") ?? "").split(";")[0].trim()
    if (!ALLOWED.has(type)) return new Response("Unsupported image type", { status: 415 })
    const length = Number(request.headers.get("Content-Length") ?? 0)
    if (length > MAX_BYTES) return new Response("Image too large", { status: 413 })
    if (!request.body) return new Response("No image", { status: 400 })

    try {
      const result = await env.IMAGES.input(request.body)
        .transform({ segment: "foreground" })
        .transform({ trim: "border" })
        .transform({ width: ITEM_BOX, height: ITEM_BOX, fit: "pad", background: BACKGROUND })
        .transform({ border: { color: BACKGROUND, width: MARGIN } })
        .output({ format: "image/jpeg", quality: 90, background: BACKGROUND })
      const response = result.response()
      return new Response(response.body, {
        headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" },
      })
    } catch (error) {
      console.error("photo processing failed", error)
      return new Response("Photo processing failed", { status: 502 })
    }
  },
}
