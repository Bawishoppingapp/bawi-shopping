import Image from "next/image"
import Link from "next/link"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"

import { SELLER_SESSION_COOKIE } from "@/features/auth/constants"

const STEPS = [
  { title: "Apply", body: "Tell us about your brand. Bawi reviews every seller before they go live." },
  { title: "Activate", body: "Use the code from your approval email to set up your seller account." },
  { title: "List and sell", body: "Add products with clear photos. Bawi reviews each listing, then handles delivery." },
]

export default async function Home() {
  // Signed-in sellers go straight to their dashboard.
  const cookieStore = await cookies()
  if (cookieStore.get(SELLER_SESSION_COOKIE)?.value) redirect("/dashboard")

  return (
    <main className="flex flex-1 flex-col bg-[#FBF8F4]">
      <section className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-12 px-6 py-16 md:py-24">
        <div className="flex items-center gap-4">
          <Image src="/brand/logo-source.png" alt="Bawi Shopping" width={64} height={64} priority className="rounded-lg bg-white" />
          <span className="text-xs font-semibold tracking-[.2em] text-[#B8863B]">SELLER PORTAL</span>
        </div>

        <div className="flex max-w-2xl flex-col gap-4">
          <h1 className="font-serif text-4xl font-semibold leading-tight text-neutral-900 md:text-5xl">
            Sell your fashion on Bawi
          </h1>
          <p className="text-lg leading-8 text-neutral-600">
            Reach shoppers across Ethiopia. List your collection, receive orders, and get paid, while Bawi handles
            delivery and customer service.
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-md bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-800"
            >
              Seller log in
            </Link>
            <Link
              href="/apply"
              className="rounded-md border border-neutral-300 bg-white px-6 py-3 text-sm font-medium text-neutral-900 hover:bg-neutral-50"
            >
              Apply to sell
            </Link>
            <Link href="/activate" className="px-2 py-3 text-sm font-medium text-neutral-700 underline underline-offset-4 hover:text-neutral-900">
              I have an activation code
            </Link>
          </div>
        </div>

        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="rounded-lg border border-neutral-200 bg-white p-6">
              <p className="text-xs font-semibold tracking-widest text-neutral-400">{String(index + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 text-lg font-semibold text-neutral-900">{step.title}</h2>
              <p className="mt-1 text-sm leading-6 text-neutral-500">{step.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  )
}
