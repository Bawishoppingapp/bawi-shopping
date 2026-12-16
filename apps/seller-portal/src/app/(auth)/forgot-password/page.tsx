import { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"

export default function ForgotPasswordPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-16">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold text-neutral-900">
          Reset your password
        </h1>
        <p className="text-sm text-neutral-500">
          Enter your seller account email and we&apos;ll send you a link to choose a new password.
        </p>
      </div>
      <ForgotPasswordForm />
    </main>
  )
}
