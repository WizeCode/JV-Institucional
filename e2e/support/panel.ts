import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL, STUB_URL } from "../site/ports.mjs"
import { fullName, type Candidate } from "./registration"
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

/** A Cadastro in the list. */
export const rowOf = (page: Page, data: Pick<Candidate, "lastName">) =>
    page
        .getByRole("complementary", { name: "Cadastros" })
        .getByRole("listitem")
        .filter({ hasText: data.lastName })

/** The open Cadastro, beside the list. */
export const recordOf = (page: Page) =>
    page.getByRole("region", { name: "Ficha", exact: true })

/** The list follows the typing: what comes next has to wait for it. */
export const search = (page: Page, text: string) =>
    page.getByRole("searchbox", { name: "Buscar" }).fill(text)

/** Selects everything in the list, once it shows that many. */
export const selectAll = (page: Page, count: number) =>
    page.getByRole("checkbox", { name: `Selecionar todos (${count})` }).check()

/** From the list to the record, as the client does. */
export async function openRecord(page: Page, data: Candidate) {
    await page.goto(PANEL)
    await page.getByRole("link", { name: fullName(data) }).click()
    // Only once loaded: before the styles, the sheet for printing counts too.
    await page.waitForURL(/\/painel\/cadastros\//)
}

/**
 * A made up CPF with valid check digits, so that a test decides which Cadastros
 * share one.
 */
export function randomCpf() {
    const digits = Array.from({ length: 9 }, () =>
        Math.floor(Math.random() * 10)
    )
    for (let round = 0; round < 2; round++) {
        const sum = digits.reduce(
            (total, digit, index) =>
                total + digit * (digits.length + 1 - index),
            0
        )
        digits.push(((sum * 10) % 11) % 10)
    }
    return digits.join("")
}

/** Waits until the Painel says that the Análise was saved. */
export const expectSaved = (page: Page) =>
    expect(page.getByRole("status")).toHaveText("Salvo.")

/** Opened, and neither approved nor rejected. */
export async function expectInReview(page: Page) {
    for (const name of ["Aprovada", "Recusada"])
        await expect(page.getByRole("radio", { name })).not.toBeChecked()
    await expect(reopenButton(page)).toBeHidden()
}

/** Takes the approval or the refusal back. */
export const reopenButton = (page: Page) =>
    page.getByRole("button", { name: "Voltar para Em análise" })
