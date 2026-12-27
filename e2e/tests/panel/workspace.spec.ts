import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL } from "../../site/ports.mjs"
import {
    expectSaved,
    PANEL,
    randomCpf,
    recordOf,
    requireLocalSite,
    rowOf,
    search,
    selectAll,
    signIn,
} from "../../support/panel"
import { expectContrast, expectNoSideScroll } from "../../support/readability"
import {
    body,
    fullName,
    post,
    type Candidate,
} from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

/** Cadastros of one test, the newest first, already in the list by their city. */
async function listOf(page: Page, request: APIRequestContext, count: number) {
    const city = `Cidade ${randomCpf()}`
    const sent: Candidate[] = []
    for (let index = 0; index < count; index++) {
        const data = body({ cpf: randomCpf(), city })
        expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(
            true
        )
        sent.unshift(data)
    }
    await page.goto(PANEL)
    await search(page, city)
    await expect(page.getByText(`Selecionar todos (${count})`)).toBeVisible()
    return { city, sent }
}

const open = (page: Page, data: Candidate) =>
    rowOf(page, data).getByRole("link").click()
const title = (page: Page) => page.getByRole("heading", { level: 1 })
const note = (page: Page) => page.getByRole("textbox", { name: "Observação" })
const box = (page: Page, data: Candidate) =>
    page.getByRole("checkbox", { name: `Selecionar ${fullName(data)}` })
const cutConnection = (page: Page) =>
    page.route("**/painel/cadastros/*", (route) =>
        route.request().method() === "POST" ? route.abort() : route.fallback()
    )

test("abrir outra ficha não perde a busca nem a seleção", async ({
    page,
    request,
}) => {
    const { city, sent } = await listOf(page, request, 3)
    const [first, second, third] = sent
    await expect(page.getByText("Escolha um Cadastro na lista")).toBeVisible()
    await box(page, third).check()
    for (const data of [first, second]) {
        await open(page, data)
        await expect(title(page)).toHaveText(fullName(data))
        await expect(rowOf(page, data).getByRole("link")).toHaveAttribute(
            "aria-current",
            "page"
        )
    }
    await expect(page.getByRole("searchbox")).toHaveValue(city)
    await expect(box(page, third)).toBeChecked()

    await page.goBack()
    await expect(title(page)).toHaveText(fullName(first))
    await expect(page.getByRole("searchbox")).toHaveValue(city)
    // The address is the one of the Cadastro.
    await page.reload()
    await expect(title(page)).toHaveText(fullName(first))
})

test("vai de uma ficha à outra pela ordem da lista", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 3)
    await open(page, sent[0])
    const previous = page.getByRole("link", { name: "Ficha anterior" })
    const next = page.getByRole("link", { name: "Próxima ficha" })
    await expect(recordOf(page).getByText("1 de 3")).toBeVisible()
    await next.click()
    await expect(title(page)).toHaveText(fullName(sent[1]))
    // The focus stays in the button, to go on with the keyboard.
    await expect(next).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(title(page)).toHaveText(fullName(sent[2]))
    await expect(recordOf(page).getByText("3 de 3")).toBeVisible()
    await expect(recordOf(page).getByLabel("Próxima ficha")).toHaveAttribute(
        "aria-disabled",
        "true"
    )
    await previous.click()
    await expect(title(page)).toHaveText(fullName(sent[1]))
})

test("a lista fecha para focar em uma ficha e abre de novo", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 2)
    await open(page, sent[0])
    const list = page.getByRole("complementary", { name: "Cadastros" })
    await page.getByRole("button", { name: "Fechar a lista" }).click()
    await expect(list).toBeHidden()
    // It stays closed in the next one.
    await page.getByRole("link", { name: "Próxima ficha" }).click()
    await expect(title(page)).toHaveText(fullName(sent[1]))
    await expect(list).toBeHidden()
    await page.getByRole("button", { name: "Abrir a lista" }).click()
    await expect(list).toBeVisible()
})

test("Selecionar todos marca e desmarca o que a busca mostra", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 3)
    const all = page.getByRole("checkbox", { name: "Selecionar todos (3)" })
    await selectAll(page, 3)
    await expect(page.getByText("3 selecionados")).toBeVisible()
    await box(page, sent[1]).uncheck()
    await expect(page.getByText("2 selecionados")).toBeVisible()
    await expect(all).toBeChecked({ indeterminate: true })
    // What the search no longer shows is no longer selected.
    await search(page, sent[0].lastName)
    await expect(page.getByText("1 selecionado", { exact: true })).toBeVisible()
    await expect(
        page.getByRole("checkbox", { name: "Selecionar todos (1)" })
    ).toBeChecked()
})

test("mudar o status atualiza a lista sem tirar a ficha do lugar", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 2)
    const filter = page.getByRole("navigation", { name: "Filtrar por status" })
    await filter.getByRole("button", { name: "Nova" }).click()
    await expect(filter.getByRole("button")).toHaveText([
        "Todas2",
        "Nova2",
        "Em análise0",
        "Aprovada0",
        "Recusada0",
    ])
    await open(page, sent[0])
    await page.getByRole("radio", { name: "Em análise" }).check()
    await expectSaved(page)
    await expect(rowOf(page, sent[0])).toContainText("Em análise")
    await expect(filter.getByRole("button")).toHaveText([
        "Todas2",
        "Nova1",
        "Em análise1",
        "Aprovada0",
        "Recusada0",
    ])
})

test("o botão copia o CPF como aparece", async ({ page, request, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    const { sent } = await listOf(page, request, 1)
    await open(page, sent[0])
    await page.getByRole("button", { name: "Copiar CPF" }).click()
    await expect(
        page.getByRole("button", { name: "CPF copiado" })
    ).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        sent[0].cpf.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4")
    )
    await expect(page.getByRole("button", { name: "Copiar CPF" })).toBeVisible()
})

test("trocar de ficha logo depois de digitar salva o texto na ficha certa", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 2)
    await open(page, sent[0])
    await note(page).fill("Da primeira.")
    await open(page, sent[1])
    await expect(title(page)).toHaveText(fullName(sent[1]))
    await expect(note(page)).toHaveValue("")
    await note(page).fill("Da segunda.")
    await page.goBack()
    await expect(title(page)).toHaveText(fullName(sent[0]))
    await expect(note(page)).toHaveValue("Da primeira.")
    await open(page, sent[1])
    await expect(note(page)).toHaveValue("Da segunda.")
})

test("sem conseguir salvar, nem a lista nem o Voltar trocam de ficha", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 2)
    await open(page, sent[1])
    await expect(title(page)).toHaveText(fullName(sent[1]))
    await open(page, sent[0])
    await expect(title(page)).toHaveText(fullName(sent[0]))
    const address = page.url()
    await cutConnection(page)
    await note(page).fill("Não pode sumir.")
    const expectKept = async () => {
        await expect(recordOf(page).getByRole("status")).toContainText(
            "Não salvou"
        )
        await expect(page).toHaveURL(address)
        await expect(note(page)).toHaveValue("Não pode sumir.")
    }
    await open(page, sent[1])
    await expectKept()
    await page.evaluate(() => history.back())
    await expectKept()

    await page.unrouteAll()
    await page.getByRole("button", { name: "Tentar de novo" }).click()
    await expectSaved(page)
    await open(page, sent[1])
    await expect(title(page)).toHaveText(fullName(sent[1]))
})

test("quando a lista não atualiza, avisa e volta sozinha", async ({
    page,
    request,
}) => {
    const { city, sent } = await listOf(page, request, 1)
    await page.route(PANEL, (route) => route.abort())
    await search(page, "outra")
    await expect(page.getByRole("alert")).toContainText(
        "Não foi possível atualizar a lista"
    )
    await expect(rowOf(page, sent[0])).toBeVisible()
    await page.unrouteAll()
    await search(page, city)
    await expect(page.getByRole("alert")).toBeHidden()
})

test.describe("no celular", () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test("a ficha toma o lugar da lista e devolve a busca ao voltar", async ({
        page,
        request,
    }) => {
        const { city, sent } = await listOf(page, request, 2)
        const list = page.getByRole("complementary", { name: "Cadastros" })
        await expect(recordOf(page)).toBeHidden()
        await selectAll(page, 2)
        await expectContrast(page)
        await expectNoSideScroll(page)
        await open(page, sent[0])
        await expect(title(page)).toHaveText(fullName(sent[0]))
        await expect(list).toBeHidden()
        await page.getByRole("link", { name: "Voltar à lista" }).click()
        await expect(list).toBeVisible()
        await expect(recordOf(page)).toBeHidden()
        await expect(page.getByRole("searchbox")).toHaveValue(city)
        await expect(page.getByText("2 selecionados")).toBeVisible()
    })
})

test("com tudo aberto, há contraste e nada rola para o lado", async ({
    page,
    request,
}) => {
    const { sent } = await listOf(page, request, 2)
    await open(page, sent[0])
    await selectAll(page, 2)
    for (const width of [1440, 821]) {
        await page.setViewportSize({ width, height: 800 })
        await expectContrast(page)
        await expectNoSideScroll(page)
    }
})

test.describe("sem JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("busca, abre a ficha e imprime pelos botões", async ({
        page,
        request,
    }) => {
        const city = `Cidade ${randomCpf()}`
        const data = body({ cpf: randomCpf(), city })
        await post(request, data, { site: STAGING_URL })
        await page.goto(PANEL)
        await search(page, city)
        await page.getByRole("button", { name: "Buscar" }).click()
        await expect(
            page.getByRole("complementary").getByRole("checkbox")
        ).toHaveCount(1)
        await box(page, data).check()
        await page.getByRole("button", { name: "Imprimir" }).click()
        await expect(page.getByText("1 ficha")).toBeVisible()
        await page.goto(PANEL)
        await open(page, data)
        await expect(title(page)).toHaveText(fullName(data))
    })
})
