import type { SubscriberArgs, SubscriberConfig } from "@medusajs/framework"
import { AuthWorkflowEvents, ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { recordNotification } from "../notifications/record-notification"

/** Actor types that get a reset email, and how the email names the account. */
const RESET_ACCOUNTS: Record<string, string> = {
  customer: "Bawi Shopping",
  user: "Bawi admin",
  seller_user: "Bawi seller",
}

interface PasswordResetEventData {
  entity_id: string
  actor_type: string
  token: string
}

/**
 * Medusa's native emailpass reset-password flow (generateResetPasswordTokenWorkflow)
 * emits auth.password_reset but ships no subscriber of its own - without
 * one, the generated token never reaches anyone at all, regardless of
 * real_email_enabled. Not indexed into notification_inbox_entry - the
 * customer isn't authenticated yet at this point, so they couldn't read
 * it there anyway; the notification module's local provider logging the
 * token is the dev-mode delivery channel here, same as every other
 * "log-only" flow in this project (e.g. seller activation). Only
 * customer, admin (`user`) and seller (`seller_user`) resets are handled;
 * every other actor type is ignored.
 *
 * The notification-local provider's own send() only logs
 * `to`/`channel`/`template`/`data` (see its source) - it never logs
 * `content.subject`/`content.text`, so the reset code itself would never
 * actually appear anywhere without this explicit log line, regardless of
 * real_email_enabled.
 */
export default async function customerPasswordResetHandler({
  event: { data },
  container,
}: SubscriberArgs<PasswordResetEventData>) {
  const account = RESET_ACCOUNTS[data.actor_type]
  if (!account) {
    return
  }

  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  if (process.env.NODE_ENV !== "production") {
    logger.info(`Password reset code for ${data.entity_id}: ${data.token}`)
  }

  // Email clients do not reliably linkify custom app schemes. Keep the
  // credential in the HTTPS URL fragment so it is not sent to the web server
  // in a request URL or referrer; the reset page reads it in the browser.
  const resetUrl = new URL(process.env.PASSWORD_RESET_URL_BASE ?? "https://bawi-backend.onrender.com/reset-password")
  const fragment = new URLSearchParams({ token: data.token, email: data.entity_id })
  // Customer links keep their original shape (the app already relies on it);
  // admin and seller links name their account type so the shared reset page
  // updates the right login and sends them back to the right site.
  if (data.actor_type !== "customer") fragment.set("actor", data.actor_type)
  resetUrl.hash = fragment.toString()
  const link = resetUrl.toString()

  await recordNotification(container, {
    idempotencyKey: `password_reset:${data.token}`,
    eventType: "password_reset",
    to: data.entity_id,
    subject: `Reset your ${account} password`,
    body: `Open this link to reset your ${account} password: ${link}\n\nThis link expires in 15 minutes. If you didn't request this, you can ignore it.`,
    html: `<p>Use the link below to reset your ${account} password:</p><p><a href="${link.replaceAll("&", "&amp;")}">Reset password</a></p><p>This link expires in 15 minutes. If you didn't request this, you can ignore it.</p>`,
  })
}

export const config: SubscriberConfig = {
  event: AuthWorkflowEvents.PASSWORD_RESET,
}
