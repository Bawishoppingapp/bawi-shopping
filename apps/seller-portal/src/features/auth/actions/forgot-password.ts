"use server"

import { z } from "zod"
import type { ForgotPasswordState } from "../constants"

const MEDUSA_BACKEND_URL = process.env.MEDUSA_BACKEND_URL ?? "http://localhost:9000"

const emailSchema = z.string().trim().min(1, "Email is required").email("Enter a valid email address")

/**
 * Asks the backend to email a reset link. The backend answers the same way
 * whether or not the account exists, and so does this page, so it can't be
 * used to find out who has an account.
 */
export async function requestPasswordReset(
  _prevState: ForgotPasswordState,
  formData: FormData
): Promise<ForgotPasswordState> {
  const parsed = emailSchema.safeParse(formData.get("email"))
  if (!parsed.success) {
    return { status: "error", fieldError: parsed.error.issues[0]?.message }
  }

  try {
    const response = await fetch(`${MEDUSA_BACKEND_URL}/auth/seller_user/emailpass/reset-password`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identifier: parsed.data }),
      cache: "no-store",
    })
    if (response.status === 429) {
      return { status: "error", formError: "Too many attempts. Please wait a few minutes and try again." }
    }
    if (!response.ok) {
      return { status: "error", formError: "Something went wrong. Please try again." }
    }
  } catch {
    return { status: "error", formError: "Something went wrong. Please try again." }
  }

  return { status: "sent", email: parsed.data }
}
