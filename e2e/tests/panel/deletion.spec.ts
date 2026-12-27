import type { APIRequestContext } from "@playwright/test"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { auditOf, savedRegistrations } from "../../support/database"
import {
    identity,
    openRecord,
    PANEL,
    randomCpf,
    requireLocalSite,
    signIn,
} from "../../support/panel"
import { expectContrast, expectNoSideScroll } from "../../support/readability"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)

/** A fictitious Cadastro with a CPF of its own, already in the Painel. */
async function send(request: APIRequestContext, change = {}) {
    const data = body({ cpf: randomCpf(), ...change })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    return data
}

/** An e-mail of its own tells what each test wrote in the register. */
const uniqueEmail = () => `${randomCpf()}@example.com`

test("a exclusão pede confirmação, apaga o Cadastro e registra quem fez", async ({
    page,
    request,
}) => {
    const email = uniqueEmail()
    await page
        .context()
        .setExtraHTTPHeaders(await identity({ claims: { email } }))
    const data = await send(request)
    const other = await send(request)
    await openRecord(page, data)

    await page.getByRole("link", { name: "Excluir Cadastro" }).click()
    await expect(
        page.getByRole("heading", { level: 1, name: "Excluir este Cadastro?" })
    ).toBeVisible()
    await expect(page.getByText(fullName(data))).toBeVisible()
    // Opening the question deletes nothing, and there is a way back.
    await page.getByRole("link", { name: "Voltar à ficha" }).click()
    await expect(
        page.getByRole("heading", { level: 1, name: fullName(data) })
    ).toBeVisible()
    expect(auditOf(email)).toEqual([])

    const record = page.url()
    const before = Date.now()
    await page.getByRole("link", { name: "Excluir Cadastro" }).click()
    await page.getByRole("button", { name: "Excluir de vez" }).click()
    await expect(page.getByRole("status")).toHaveText("Cadastro excluído.")
    await expect(page.getByRole("link", { name: fullName(data) })).toHaveCount(
        0
    )
    await expect(page.getByRole("link", { name: fullName(other) })).toHaveCount(
        1
    )
    expect((await page.goto(record))?.status()).toBe(404)
    expect(savedRegistrations(data.lastName)).toEqual([])

    const [entry, ...rest] = auditOf(email)
    expect(rest).toEqual([])
    // Every column: nothing of the Candidata may be among them.
    expect(entry).toEqual({
        id: expect.any(Number),
        action: "delete",
        email,
        done_at: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/),
        quantity: 1,
    })
    const doneAt = Date.parse(entry.done_at as string)
    expect(doneAt).toBeGreaterThanOrEqual(before)
    expect(doneAt).toBeLessThanOrEqual(Date.now())
})

test("excluir de novo o mesmo Cadastro não registra nada", async ({
    page,
    request,
}) => {
    const email = uniqueEmail()
    const headers = {
        ...(await identity({ claims: { email } })),
        Origin: STAGING_URL,
    }
    await signIn(page)
    const data = await send(request)
    await openRecord(page, data)
    const address = `${page.url()}/excluir`

    const first = await request.post(address, { headers, maxRedirects: 0 })
    expect(first.status()).toBe(303)
    const second = await request.post(address, { headers, maxRedirects: 0 })
    expect(second.status()).toBe(404)
    expect(await second.text()).toContain("Cadastro não encontrado")
    expect(auditOf(email)).toHaveLength(1)
})

test("a exclusão exige identidade e a origem do Painel", async ({
    page,
    request,
}) => {
    await signIn(page)
    const data = await send(request)
    await openRecord(page, data)
    const address = `${page.url()}/excluir`

    for (const headers of [
        { Origin: STAGING_URL },
        await identity(),
        { ...(await identity()), Origin: "https://example.com" },
    ])
        expect((await request.post(address, { headers })).status()).toBe(403)
    expect((await request.get(address)).status()).toBe(403)
    expect(savedRegistrations(data.lastName)).toHaveLength(1)
})

test("quando o banco falha, a exclusão não é dada como feita", async ({
    request,
}) => {
    const answer = await request.post(
        `${NO_DATABASE_URL}/painel/cadastros/x/excluir`,
        { headers: { ...(await identity()), Origin: NO_DATABASE_URL } }
    )
    expect(answer.status()).toBe(500)
    expect(await answer.text()).toContain("Não foi possível salvar")
})

test("o Cadastro é excluído só com o teclado", async ({ page, request }) => {
    await signIn(page)
    const data = await send(request)
    await openRecord(page, data)
    await page.getByRole("link", { name: "Excluir Cadastro" }).focus()
    await page.keyboard.press("Enter")
    await page.getByRole("link", { name: "Voltar à ficha" }).focus()
    await page.keyboard.press("Shift+Tab")
    await expect(
        page.getByRole("button", { name: "Excluir de vez" })
    ).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("status")).toHaveText("Cadastro excluído.")
})

for (const width of [1440, 360])
    test(`a confirmação tem contraste e não rola para o lado em ${width} px`, async ({
        page,
        request,
    }) => {
        await signIn(page)
        const data = await send(request, { firstName: "Candidata".repeat(10) })
        await page.setViewportSize({ width, height: 800 })
        await openRecord(page, data)
        await page.goto(`${page.url()}/excluir`)
        await expectContrast(page)
        await expectNoSideScroll(page)
        await page.goto(`${PANEL}?excluido`)
        await expectContrast(page)
    })
