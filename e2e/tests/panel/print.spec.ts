import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL } from "../../site/ports.mjs"
import { auditOf } from "../../support/database"
import {
    expectSaved,
    identity,
    openRecord,
    PANEL,
    randomCpf,
    requireLocalSite,
    search,
    selectAll,
    signIn,
} from "../../support/panel"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

/** A fictitious Cadastro with a CPF of its own, already in the Painel. */
async function send(request: APIRequestContext, change = {}) {
    const data = body({ cpf: randomCpf(), ...change })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    return data
}

/** Counts the calls instead of opening the dialog of the browser. */
const watchPrint = (page: Page) =>
    page.context().addInitScript(() => {
        window.print = () => {
            document.body.dataset.printed = "yes"
        }
    })

/** How many sheets of A4 the page takes. */
async function sheets(page: Page) {
    const pdf = await page.pdf({ format: "A4" })
    return pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length
}

const printButton = (page: Page) =>
    page.getByRole("button", { name: "Imprimir", exact: true })

test("a ficha impressa traz os dados, o status e a Observação em uma folha", async ({
    page,
    request,
}) => {
    await watchPrint(page)
    const data = await send(request)
    await openRecord(page, data)
    await page.getByRole("radio", { name: "Em análise" }).check()
    await page.getByRole("textbox", { name: "Observação" }).fill("Ligar antes.")
    await expectSaved(page)

    await printButton(page).click()
    await expect(page.locator("body")).toHaveAttribute("data-printed", "yes")

    await page.emulateMedia({ media: "print" })
    await expect(page.getByRole("banner")).toBeHidden()
    await expect(page.getByRole("button")).toHaveCount(0)
    await expect(page.getByRole("textbox")).toHaveCount(0)
    await expect(page.getByRole("link")).toHaveCount(0)
    await expect(
        page.getByRole("heading", { name: fullName(data) })
    ).toHaveCount(1)
    for (const text of [data.address, data.email, "Em análise", "Ligar antes."])
        await expect(page.getByRole("definition").getByText(text)).toBeVisible()
    expect(await sheets(page)).toBe(1)
})

/** The list of the Cadastros of one test, found by the city they share. */
async function listOf(page: Page, request: APIRequestContext, count: number) {
    const city = `Cidade ${randomCpf()}`
    const sent = []
    for (let index = 0; index < count; index++)
        sent.push(await send(request, { city }))
    await page.goto(PANEL)
    await search(page, city)
    await expect(page.getByText(`Selecionar todos (${count})`)).toBeVisible()
    return sent
}

/** The sheets open beside, and the list stays as it was. */
async function printSheets(page: Page, count: number) {
    const [sheetsPage] = await Promise.all([
        page.waitForEvent("popup"),
        page.getByRole("button", { name: `Imprimir ${count}` }).click(),
    ])
    await expect(page.getByText(`${count} selecionados`)).toBeVisible()
    return sheetsPage
}

test("Selecionar todos imprime todas as da busca, uma por folha", async ({
    page: list,
    request,
}) => {
    await watchPrint(list)
    const sent = await listOf(list, request, 3)
    await selectAll(list, 3)
    const page = await printSheets(list, 3)

    for (const data of sent)
        await expect(
            page.getByRole("heading", { name: fullName(data) })
        ).toBeVisible()
    await expect(page.getByText("3 fichas")).toBeVisible()
    await printButton(page).click()
    await expect(page.locator("body")).toHaveAttribute("data-printed", "yes")
    await page.emulateMedia({ media: "print" })
    expect(await sheets(page)).toBe(3)
})

test("com fichas marcadas, imprime só elas e registra quantas", async ({
    page: list,
    request,
}) => {
    const [first, second, third] = await listOf(list, request, 3)
    const email = `impressao.${randomCpf()}@example.com`
    await list
        .context()
        .setExtraHTTPHeaders(await identity({ claims: { email } }))
    for (const data of [first, third])
        await list
            .getByRole("checkbox", { name: `Selecionar ${fullName(data)}` })
            .check()
    const page = await printSheets(list, 2)

    await expect(page.getByText("2 fichas")).toBeVisible()
    await expect(
        page.getByRole("heading", { name: fullName(second) })
    ).toHaveCount(0)
    expect(auditOf(email)).toMatchObject([{ action: "export", quantity: 2 }])
})

test("sem nada selecionado, nem imprime nem baixa, e nada é registrado", async ({
    page,
    request,
}) => {
    await listOf(page, request, 1)
    const actions = page.getByRole("button", { name: /^(Imprimir|Baixar)/ })
    await expect(actions).toHaveCount(0)
    await selectAll(page, 1)
    await expect(actions).toHaveCount(2)
    await page.getByRole("button", { name: "Limpar", exact: true }).click()
    await expect(actions).toHaveCount(0)

    const email = `vazia.${randomCpf()}@example.com`
    const headers = {
        ...(await identity({ claims: { email } })),
        Origin: STAGING_URL,
    }
    for (const path of ["imprimir", "exportar"]) {
        const answer = await request.post(`${PANEL}/${path}`, {
            headers,
            form: { q: "" },
            maxRedirects: 0,
        })
        expect(answer.status(), path).toBe(303)
    }
    expect(auditOf(email)).toEqual([])
})

test("quem não entrou não imprime", async ({ request }) => {
    const data = await send(request)
    const answer = await request.post(`${PANEL}/imprimir`, {
        headers: { Origin: STAGING_URL },
        form: { q: data.city },
    })
    expect(answer.status()).toBe(403)
    expect(await answer.text()).not.toContain(data.lastName)
})

test("o endereço da impressão, aberto direto, volta à lista", async ({
    page,
}) => {
    await page.goto(`${PANEL}/imprimir`)
    expect(page.url()).toBe(PANEL)
})
