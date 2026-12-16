"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Button, FormField, Input } from "@bawi/ui"
import { translate, useLocale, useTranslations } from "@bawi/i18n"
import { requestPasswordReset } from "../actions/forgot-password"
import { initialForgotPasswordState } from "../constants"

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialForgotPasswordState)
  const locale = useLocale()
  const t = useTranslations()

  if (state.status === "sent") {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm text-neutral-700">
          {translate(locale, "auth.resetSent", { email: state.email ?? "" })}
        </p>
        <Link href="/login" className="text-sm font-medium text-neutral-900 hover:underline">
          {t("login.submit")}
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormField label={t("login.email")} error={state.fieldError}>
        <Input name="email" type="email" autoComplete="email" />
      </FormField>

      {state.formError && (
        <p role="alert" className="text-sm text-red-600">
          {state.formError}
        </p>
      )}

      <Button type="submit" loading={pending} className="mt-2">
        {t("auth.resetPassword")}
      </Button>

      <Link href="/login" className="text-center text-sm text-neutral-500 hover:text-neutral-900 hover:underline">
        {t("login.submit")}
      </Link>
    </form>
  )
}
