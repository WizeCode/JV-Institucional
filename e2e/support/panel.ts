import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL, STUB_URL } from "../site/ports.mjs"
import { expect, test } from "./test"
import { stagingURL } from "./env"

/**
 * The Painel is tested in staging: production only trusts Cloudflare, so nobody
 * can sign in to it from here.
 */
export const PANEL = `${STAGING_URL}/painel`

/** Call at the top of every spec that needs the sites started by the suite. */
export const requireLocalSite = () =>
    test.skip(!stagingURL, "só com o site local da suíte")

interface IdentityOptions {
    /** Replaces what the identity says; `null` leaves it out. */
    claims?: Record<string, unknown>
    /** Signed by someone who is not the issuer. */
    isForged?: boolean
}

/** What Access sends with each request of someone who signed in. */
export async function identity(options: IdentityOptions = {}) {
    const response = await fetch(`${STUB_URL}/control/identity`, {
        method: "POST",
        body: JSON.stringify(options),
    })
    expect(response.ok).toBe(true)
    const { token } = (await response.json()) as { token: string }
    return { "Cf-Access-Jwt-Assertion": token }
}

export const signIn = async (page: Page) =>
    page.context().setExtraHTTPHeaders(await identity())

/** The HTML of the Painel, for someone who may see it. */
export async function readPanel(
    request: APIRequestContext,
    site = STAGING_URL
) {
    const response = await request.get(`${site}/painel`, {
        headers: await identity(),
    })
    expect(response.status()).toBe(200)
    return response.text()
}
