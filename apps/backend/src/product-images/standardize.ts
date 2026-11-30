import { randomUUID } from "node:crypto"

const CATALOG_PROMPT = [
  "Edit this seller photo into a square ecommerce catalog photo.",
  "Use a seamless light gray background, soft even studio lighting, and consistent margins.",
  "Center the complete item and preserve its exact color, shape, proportions, texture, logos, lettering, and visible details.",
  "Keep the original viewpoint and do not invent unseen parts. Do not add props, text, borders, or watermarks.",
].join(" ")

export async function standardizeProductImage(
  file: Express.Multer.File,
  apiKey: string
) {
  const form = new FormData()
  form.set("model", "gpt-image-1.5")
  form.set("prompt", CATALOG_PROMPT)
  form.set("input_fidelity", "high")
  form.set("size", "1024x1024")
  form.set("quality", "medium")
  form.set("output_format", "jpeg")
  form.append("image[]", new Blob([Uint8Array.from(file.buffer)], {
    type: file.mimetype,
  }), file.originalname)

  const response = await fetch("https://api.openai.com/v1/images/edits", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
    signal: AbortSignal.timeout(90_000),
  })

  if (!response.ok) {
    throw new Error(`OpenAI image edit failed with status ${response.status}`)
  }

  const result = await response.json() as { data?: { b64_json?: string }[] }
  const content = result.data?.[0]?.b64_json
  if (!content || !content.startsWith("/9j/")) {
    throw new Error("OpenAI did not return a JPEG image")
  }

  return {
    filename: `${randomUUID()}.jpg`,
    mimeType: "image/jpeg",
    content,
    access: "public" as const,
  }
}
