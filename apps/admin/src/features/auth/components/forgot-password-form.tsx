"use client"

import { useActionState } from "react"
import Link from "next/link"
import { Button, FormField, Input } from "@bawi/ui"
import { requestPasswordReset } from "../actions/forgot-password"
import { initialForgotPasswordState } from "../constants"

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, initialForgotPasswordState)

  if (state.status === "sent") {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="text-sm text-neutral-700">
          If an account exists for <span className="font-medium">{state.email}</span>, we sent a reset link to it.
          Open the newest email and choose a new password. The link expires in 15 minutes.
        </p>
        <Link href="/login" className="text-sm font-medium text-neutral-900 hover:underline">
          Back to log in
        </Link>
      </div>
    )
  }

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate>
      <FormField label="Email" error={state.fieldError}>
        <Input name="email" type="email" autoComplete="email" />
      </FormField>

      {state.formError && (
        <p role="alert" className="text-sm text-red-600">
          {state.formError}
        </p>
      )}

      <Button type="submit" loading={pending} className="mt-2">
        Send reset link
      </Button>

      <Link href="/login" className="text-center text-sm text-neutral-500 hover:text-neutral-900 hover:underline">
        Back to log in
      </Link>
    </form>
  )
}
