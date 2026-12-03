import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { LanguageSelector, LocaleProvider, translate } from "@bawi/i18n";
import { getLocale } from "@bawi/i18n/server";
import { CartIcon, CartIconSkeleton } from "@/features/cart/components/cart-icon";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bawi Shopping",
  description: "Fashion from independent Ethiopian brands and boutiques, delivered by Bawi.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <LocaleProvider locale={locale}>
          <header className="sticky top-0 z-40 border-b border-neutral-200/80 bg-[#FBF8F4]/90 backdrop-blur">
            <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
              <nav className="flex items-center gap-6 text-sm font-medium text-neutral-600">
                <Link href="/" className="flex items-center gap-2 text-neutral-900" aria-label={translate(locale, "common.appName")}>
                  <Image src="/brand/logo-source.png" alt="" width={32} height={32} className="rounded bg-white" priority />
                  <span className="font-serif text-2xl font-semibold tracking-tight">Bawi</span>
                </Link>
                <Link href="/search" className="hidden hover:text-neutral-900 sm:inline">
                  {translate(locale, "nav.search")}
                </Link>
                <Link href="/account" className="hidden hover:text-neutral-900 sm:inline">
                  {translate(locale, "nav.account")}
                </Link>
              </nav>
              <div className="flex items-center gap-4">
                <Link href="/search" aria-label={translate(locale, "nav.search")} className="-m-3 p-3 text-neutral-700 hover:text-neutral-900 sm:hidden">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-5 w-5" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                </Link>
                <Link href="/account" aria-label={translate(locale, "nav.account")} className="-m-3 p-3 text-neutral-700 hover:text-neutral-900 sm:hidden">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} className="h-5 w-5" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
                </Link>
                <Suspense fallback={<CartIconSkeleton />}>
                  <CartIcon />
                </Suspense>
                <LanguageSelector />
              </div>
            </div>
          </header>
          {children}
          <footer className="mt-auto border-t border-neutral-200 bg-white text-sm text-neutral-600">
            <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-1">
              <span className="font-serif text-xl font-semibold text-neutral-900">Bawi</span>
              <span className="text-neutral-500">{translate(locale, "home.tagline")}</span>
            </div>
            <nav className="flex max-w-xl flex-wrap gap-x-6 gap-y-2 md:justify-end">
              <Link href="/support" className="hover:text-neutral-900">
                {translate(locale, "footer.support")}
              </Link>
              <Link href="/legal/terms" className="hover:text-neutral-900">
                {translate(locale, "footer.terms")}
              </Link>
              <Link href="/legal/privacy" className="hover:text-neutral-900">
                {translate(locale, "footer.privacy")}
              </Link>
              <Link href="/legal/returns" className="hover:text-neutral-900">
                {translate(locale, "footer.returns")}
              </Link>
              <Link href="/legal/cookies" className="hover:text-neutral-900">
                {translate(locale, "footer.cookies")}
              </Link>
              <Link href="/legal/acceptable-use" className="hover:text-neutral-900">
                {translate(locale, "footer.acceptableUse")}
              </Link>
              <Link href="/legal/dmca" className="hover:text-neutral-900">
                {translate(locale, "footer.dmca")}
              </Link>
            </nav>
            </div>
            <div className="mx-auto w-full max-w-6xl border-t border-neutral-100 px-4 py-4 text-xs text-neutral-400">
              © {new Date().getFullYear()} Bawi Shopping
            </div>
          </footer>
        </LocaleProvider>
      </body>
    </html>
  );
}
