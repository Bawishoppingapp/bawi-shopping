import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

/**
 * Public, unauthenticated. Customers must never learn which sellers supply
 * Bawi (docs/SECURITY.md §11), so there is no public list of sellers. The
 * route stays and returns an empty list so older storefront builds that
 * still call it keep working.
 */
export async function GET(_req: MedusaRequest, res: MedusaResponse): Promise<void> {
  res.json({ brands: [] })
}
