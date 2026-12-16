import { afterEach, describe, expect, test, vi } from "vitest"
import { requestPasswordReset } from "../actions/forgot-password"
import { initialForgotPasswordState } from "../constants"

function form(email: string) {
  const data = new FormData()
  data.set("email", email)
  return data
}

describe("requestPasswordReset", () => {
  afterEach(() => vi.unstubAllGlobals())

  test("asks the backend to email a seller_user reset link", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 201 }))
    vi.stubGlobal("fetch", fetchMock)

    const state = await requestPasswordReset(initialForgotPasswordState, form(" owner@example.com "))

    expect(state).toEqual({ status: "sent", email: "owner@example.com" })
    const [url, init] = fetchMock.mock.calls[0]
    expect(String(url)).toMatch(/\/auth\/seller_user\/emailpass\/reset-password$/)
    expect(JSON.parse(init.body)).toEqual({ identifier: "owner@example.com" })
  })

  test("rejects an invalid email without calling the backend", async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal("fetch", fetchMock)

    const state = await requestPasswordReset(initialForgotPasswordState, form("not-an-email"))

    expect(state.status).toBe("error")
    expect(state.fieldError).toBeTruthy()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test("explains when there have been too many attempts", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response(null, { status: 429 })))

    const state = await requestPasswordReset(initialForgotPasswordState, form("owner@example.com"))

    expect(state.status).toBe("error")
    expect(state.formError).toMatch(/too many attempts/i)
  })
})
