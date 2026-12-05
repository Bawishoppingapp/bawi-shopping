"use client"

import { useActionState, useState } from "react"
import { Button, Checkbox } from "@bawi/ui"
import { uploadImagesAction } from "../actions/upload-images"
import { initialImageUploadState, MAX_PRODUCT_PHOTO_BATCH_BYTES } from "../constants"

export function ImageUploader({ listingId }: { listingId: string }) {
  const [state, formAction, pending] = useActionState(
    uploadImagesAction.bind(null, listingId),
    initialImageUploadState
  )

  const [batchTooLarge, setBatchTooLarge] = useState(false)

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <aside className="flex flex-col gap-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-neutral-700">
        <div>
          <h3 className="font-semibold text-neutral-950">Photos for the catalog</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Upload a sharp, high-resolution front photo showing the entire garment.</li>
            <li>Lay or hang it flat against a plain, contrasting background.</li>
            <li>Use bright, even daylight; avoid shadows, filters, glare, and screenshots.</li>
            <li>Add clear back, side, fabric-texture, label, and special-detail photos.</li>
            <li>Photograph every color separately. Keep people, hands, packaging, and unrelated objects out of frame.</li>
          </ul>
        </div>
        <div>
          <h3 className="font-semibold text-neutral-950">Details you must describe accurately</h3>
          <p className="mt-2">Item type, exact color, material, pattern, fit, length, sleeve and neckline style, closures, pockets, lining, stretch, included pieces, available variants, measurements, care instructions, condition, and logo or decoration placement.</p>
        </div>
        <p className="font-medium text-red-700">Bawi automatically creates a standardized catalog photo from each upload. Check the generated photos in the gallery before submitting your listing for approval.</p>
      </aside>
      <label className="flex flex-col gap-1 text-sm text-neutral-600">
        Add images (JPEG, PNG, or WebP, up to 4 MB per upload)
        <input
          type="file"
          name="files"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(event) => {
            const bytes = Array.from(event.currentTarget.files ?? [])
              .reduce((total, file) => total + file.size, 0)
            setBatchTooLarge(bytes > MAX_PRODUCT_PHOTO_BATCH_BYTES)
          }}
          className="text-sm"
        />
      </label>
      <label className="flex items-center gap-2 text-sm text-neutral-700">
        <Checkbox name="is_primary" />
        Set the first uploaded image as the primary photo
      </label>

      {batchTooLarge && (
        <p role="alert" className="text-sm text-red-600">
          Choose smaller photos or upload them separately.
        </p>
      )}
      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600">
          {state.message}
        </p>
      )}
      {state.status === "success" && (
        <p role="status" className="text-sm text-green-700">
          Catalog photos generated. Check the gallery before submitting for review.
        </p>
      )}

      <Button type="submit" variant="secondary" loading={pending} disabled={batchTooLarge} className="self-start">
        {pending ? "Generating catalog photos…" : "Upload product photos"}
      </Button>
    </form>
  )
}
