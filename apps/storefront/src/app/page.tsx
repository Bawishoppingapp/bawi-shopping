import Image from "next/image"
import Link from "next/link"
import { translate } from "@bawi/i18n"
import { getLocale } from "@bawi/i18n/server"
import { ProductGrid, ProductGridEmpty, ProductGridError } from "@bawi/ui"
import { listCategories, searchProducts } from "@/features/discovery/services/discovery-client"
import { ProductCardItem } from "@/features/discovery/components/product-card-item"
import { SearchBox } from "@/features/discovery/components/search-box"

const NEW_ARRIVALS_LIMIT = 8
const TOP_LEVEL_CATEGORIES_LIMIT = 6

export default async function HomePage() {
  const locale = await getLocale()

  const [categoriesResult, newArrivalsResult] = await Promise.allSettled([
    listCategories(locale),
    searchProducts({ sort: "newest", limit: NEW_ARRIVALS_LIMIT, locale }),
  ])

  const categories =
    categoriesResult.status === "fulfilled" ? categoriesResult.value : []

  return (
    <main className="flex flex-col gap-16 pb-16">
      <section className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 pt-8 md:grid-cols-2 md:gap-12 md:pt-12">
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100 md:order-2 md:aspect-[4/5]">
          <Image
            src="/brand/bawi-editorial-campaign.jpg"
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <div className="flex flex-col items-start gap-5 md:order-1">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#B8863B]">
            {translate(locale, "home.tagline")}
          </p>
          <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-neutral-900 md:text-6xl">
            {translate(locale, "home.hero.title")}
          </h1>
          <p className="max-w-md text-lg leading-8 text-neutral-600">{translate(locale, "home.hero.subtitle")}</p>
          <div className="w-full max-w-md">
            <SearchBox placeholder={translate(locale, "search.placeholder")} />
          </div>
          <Link
            href="/search"
            className="inline-flex items-center justify-center rounded-md bg-neutral-900 px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800"
          >
            {translate(locale, "home.hero.cta")}
          </Link>
        </div>
      </section>

      {categories.length > 0 && (
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4">
          <h2 className="font-serif text-2xl font-semibold text-neutral-900">
            {translate(locale, "home.shopByCategory")}
          </h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {categories.slice(0, TOP_LEVEL_CATEGORIES_LIMIT).map((category) => (
              <Link
                key={category.id}
                href={`/categories/${category.handle}`}
                className="flex items-center justify-center rounded-md border border-neutral-200 bg-white px-4 py-8 text-center text-sm font-medium text-neutral-900 transition-colors hover:border-neutral-900"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4">
        <div className="flex items-center justify-between">
          <h2 className="font-serif text-2xl font-semibold text-neutral-900">
            {translate(locale, "home.newArrivals")}
          </h2>
          <Link href="/search?sort=newest" className="text-sm font-medium text-neutral-600 hover:text-neutral-900">
            {translate(locale, "home.viewAll")}
          </Link>
        </div>

        {newArrivalsResult.status === "rejected" ? (
          <ProductGridError message={translate(locale, "search.error")} />
        ) : newArrivalsResult.value.products.length === 0 ? (
          <ProductGridEmpty
            title={translate(locale, "home.productsComingSoon")}
            description={translate(locale, "home.productsComingSoonBody")}
          />
        ) : (
          <ProductGrid>
            {newArrivalsResult.value.products.map((item) => (
              <ProductCardItem
                key={item.productCode}
                item={item}
                soldOutLabel={translate(locale, "product.soldOut")}
              />
            ))}
          </ProductGrid>
        )}
      </section>
    </main>
  )
}
