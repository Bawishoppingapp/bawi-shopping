import { translate } from "@bawi/i18n"
import { getLocale } from "@bawi/i18n/server"
import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"

export default async function ForgotPasswordPage() {
  const locale = await getLocale()

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-neutral-900">
          {translate(locale, "auth.resetTitle")}
        </h1>
        <p className="text-sm text-neutral-500">
          {translate(locale, "auth.resetEmailBody")}
        </p>
      </div>
      <ForgotPasswordForm />
    </main>
  )
}
