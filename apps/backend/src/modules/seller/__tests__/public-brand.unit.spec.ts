import { resolvePublicBrand } from "../public-brand"

describe("resolvePublicBrand", () => {
  test("always shows Bawi, even when the old public-display flag is on", () => {
    expect(
      resolvePublicBrand({ name: "Luna Boutique", public_brand_display_approved: true })
    ).toBe("Bawi")
  })

  test("shows Bawi when public display is not approved", () => {
    expect(
      resolvePublicBrand({ name: "Luna Boutique", public_brand_display_approved: false })
    ).toBe("Bawi")
  })

  test("never leaks the real name", () => {
    for (const approved of [true, false]) {
      const result = resolvePublicBrand({ name: "Secret Vendor LLC", public_brand_display_approved: approved })
      expect(result).not.toContain("Secret Vendor")
    }
  })
})
