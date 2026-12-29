import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL } from "../../site/ports.mjs"
import {
    expectInReview,
    expectSaved,
    openRecord,
    PANEL,
    randomCpf,
    reopenButton,
    requireLocalSite,
    signIn,
} from "../../support/panel"
import { expectContrast, expectNoSideScroll } from "../../support/readability"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

/** A fictitious Cadastro with a CPF of its own, already in the Painel. */
async function send(request: APIRequestContext) {
    const data = body({ cpf: randomCpf() })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    return data
}

const status = (page: Page, name: string) => page.getByRole("radio", { name })
const note = (page: Page) => page.getByRole("textbox", { name: "Observação" })
const retry = (page: Page) =>
    page.getByRole("button", { name: "Tentar de novo" })

/** The logo, a link to the list that loads the page again. */
const wayOut = (page: Page) => page.getByRole("banner").getByRole("link")

/** From now on, what the record sends does not arrive. */
const cutConnection = (page: Page) =>
    page.route("**/painel/cadastros/*", (route) =>
        route.request().method() === "POST" ? route.abort() : route.fallback()
    )

test("o status e a Observação são salvos sem clicar em nada", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    await expect(page.getByRole("button", { name: "Salvar" })).toBeHidden()

    await status(page, "Aprovada").check()
    await expectSaved(page)
    await note(page).fill("Ligar na segunda.\nPediu maleta pequena.")
    await expect(page.getByRole("status")).toHaveText("Salvando…")
    await expectSaved(page)

    await page.reload()
    await expect(status(page, "Aprovada")).toBeChecked()
    await expect(note(page)).toHaveValue(
        "Ligar na segunda.\nPediu maleta pequena."
    )
})

test("quem digita e sai logo pelo link não perde o texto", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await openRecord(page, data)
    await note(page).fill("Escrito na pressa.")
    await wayOut(page).click()
    await page.waitForURL(PANEL)
    await openRecord(page, data)
    await expect(note(page)).toHaveValue("Escrito na pressa.")
})

test("quem digita e fecha a página não perde o texto", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    const address = page.url()
    await note(page).fill("Fechou sem esperar.")
    const other = await page.context().newPage()
    await page.close({ runBeforeUnload: true })
    await expect(async () => {
        await other.goto(address)
        await expect(note(other)).toHaveValue("Fechou sem esperar.", {
            timeout: 500,
        })
    }).toPass()
})

test("quando não salva, avisa, guarda o texto e tenta de novo", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    await cutConnection(page)
    await note(page).fill("Sem internet.")
    await expect(page.getByRole("status")).toContainText("Não salvou")
    await expect(note(page)).toHaveValue("Sem internet.")

    // The first try to leave saves again, and stays if it cannot.
    const back = wayOut(page)
    await back.click()
    await expect(page.getByRole("status")).toContainText("Não salvou")
    // Insisting would lose the text: the browser asks first.
    const asked = page.waitForEvent("dialog")
    const leaving = back.click({ noWaitAfter: true })
    const dialog = await asked
    expect(dialog.type()).toBe("beforeunload")
    await dialog.dismiss()
    await leaving

    await page.unrouteAll()
    await retry(page).click()
    await expectSaved(page)
    await expect(retry(page)).toBeHidden()
    await page.reload()
    await expect(note(page)).toHaveValue("Sem internet.")
})

test("sem resposta do servidor, não dá por salvo o que voltou a ser como era", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    // The change arrives, but the page never knows it.
    await page.route("**/painel/cadastros/*", async (route) => {
        if (route.request().method() !== "POST") return route.fallback()
        await route.fetch({ maxRedirects: 0 })
        await route.abort()
    })
    await status(page, "Recusada").check()
    await expect(retry(page)).toBeVisible()
    await page.unrouteAll()
    await reopenButton(page).click()
    await expectSaved(page)
    await page.reload()
    await expectInReview(page)
})

test("quem volta atrás antes da resposta e sai fica com a última escolha", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await openRecord(page, data)
    let arrive = () => {}
    const slow = new Promise<void>((resolve) => (arrive = resolve))
    await page.route(
        "**/painel/cadastros/*",
        async (route) => {
            await slow
            await route.fallback()
        },
        { times: 1 }
    )
    await status(page, "Recusada").check()
    await status(page, "Aprovada").check()
    const leaving = wayOut(page).click()
    arrive()
    await leaving
    await page.waitForURL(PANEL)
    await openRecord(page, data)
    await expect(status(page, "Aprovada")).toBeChecked()
})

test("uma marcação errada se desfaz com um botão, na hora ou depois", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    await status(page, "Recusada").check()
    await expectSaved(page)
    await reopenButton(page).click()
    await expectInReview(page)
    await expectSaved(page)
    await status(page, "Aprovada").check()
    await expectSaved(page)
    await page.reload()
    await reopenButton(page).click()
    await expectSaved(page)
    await page.reload()
    await expectInReview(page)
})

test("duas abas abertas não apagam o que a outra salvou", async ({
    page,
    request,
}) => {
    await openRecord(page, await send(request))
    const other = await page.context().newPage()
    await other.goto(page.url())
    await status(page, "Aprovada").check()
    await expectSaved(page)
    await note(other).fill("Da outra aba.")
    await expectSaved(other)
    await page.reload()
    await expect(status(page, "Aprovada")).toBeChecked()
    await expect(note(page)).toHaveValue("Da outra aba.")
})

test("a impressão logo depois de digitar traz o texto novo", async ({
    page,
    request,
}) => {
    await page.addInitScript(() => {
        window.print = () => {
            document.body.dataset.printed =
                document.querySelector("article")?.textContent ?? ""
        }
    })
    await openRecord(page, await send(request))
    await note(page).fill("Última hora.")
    await page.getByRole("button", { name: "Imprimir", exact: true }).click()
    await expect(page.locator("body")).toHaveAttribute(
        "data-printed",
        /Última hora\./
    )
})

test.describe("sem JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("o botão Salvar continua valendo", async ({ page, request }) => {
        const data = await send(request)
        await openRecord(page, data)
        await status(page, "Aprovada").check()
        await note(page).fill("Sem script.")
        await page.getByRole("button", { name: "Salvar" }).click()
        await expectSaved(page)
        await expect(status(page, "Aprovada")).toBeChecked()
        await expect(
            page.getByRole("heading", { level: 1, name: fullName(data) })
        ).toBeVisible()
        await reopenButton(page).click()
        await expectSaved(page)
        await expectInReview(page)
        await expect(note(page)).toHaveValue("Sem script.")
    })
})

for (const width of [1440, 360])
    test(`os avisos têm contraste e não rolam para o lado em ${width} px`, async ({
        page,
        request,
    }) => {
        await page.setViewportSize({ width, height: 800 })
        await openRecord(page, await send(request))
        await status(page, "Aprovada").check()
        await expectSaved(page)
        await cutConnection(page)
        await note(page).fill("Falhou.")
        await expect(retry(page)).toBeVisible()
        await expectContrast(page)
        await expectNoSideScroll(page)
    })
