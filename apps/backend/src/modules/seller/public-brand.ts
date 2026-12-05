// Bawi is the seller of record for every product and order, and customers
// must never learn which vendor supplies an item (see docs/SECURITY.md §11
// and docs/DECISIONS.md). Every customer-facing response that would
// otherwise surface a seller resolves it through this function, which
// always returns Bawi's own name. The seller argument is kept so callers
// stay unchanged; `public_brand_display_approved` no longer reveals a name.
export const PUBLIC_BRAND_LABEL = "Bawi"

export function resolvePublicBrand(_seller: {
  name: string
  public_brand_display_approved: boolean
}): string {
  return PUBLIC_BRAND_LABEL
}
