import type { APIRequestContext, Page } from "@playwright/test"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { eraseNewFields } from "../../support/database"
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

const LABELS = [
    "Nome",
    "Sobrenome",
    "Data de nascimento",
    "CPF",
    "Endereço",
    "CEP",
    "Cidade",
    "E-mail",
    "Telefone",
    "Instagram",
    "Restrição no SPC/Serasa",
    "CNH",
    "Sobre a Candidata",
]

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

/** A fictitious Cadastro with a CPF of its own, already in the Painel. */
async function send(request: APIRequestContext, change = {}) {
    const data = body({ cpf: randomCpf(), ...change })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    return data
}

const save = (page: Page) => page.getByRole("button", { name: "Salvar" })

test("a ficha mostra o que a Candidata preencheu, inclusive o CPF", async ({
    page,
    request,
}) => {
    const data = await send(request, { cpf: "529.982.247-25" })
    await openRecord(page, data)

    await expect(
        page.getByRole("heading", { level: 1, name: fullName(data) })
    ).toBeVisible()
    await expect(
        page.getByText(/^Enviado em \d{2}\/\d{2}/).filter({ visible: true })
    ).toBeVisible()
    await expect(page.getByRole("term")).toHaveText(LABELS)
    await expect(page.getByRole("definition")).toHaveText([
        data.firstName,
        data.lastName,
        "20/05/1990",
        "529.982.247-25",
        data.address,
        "38300-000",
        data.city,
        data.email,
        "(34) 90000-0000",
        data.instagram,
        "Não",
        "Sim",
        data.about,
    ])
})

test("um Cadastro antigo, sem os campos novos, mostra o que falta", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await eraseNewFields(data.lastName)
    await openRecord(page, data)

    await expect(page.getByRole("term")).toHaveText(LABELS)
    await expect(
        page.getByRole("definition").filter({ hasText: "Não informado" })
    ).toHaveCount(7)
    await expect(
        page.getByText("Menor de 18").filter({ visible: true })
    ).toHaveCount(0)
})

/** The day, in Brasília, of someone who turns 18 `days` from today. */
function bornToTurn18In(days: number) {
    const today = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
    }).format(new Date())
    const date = new Date(`${today}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + days)
    date.setUTCFullYear(date.getUTCFullYear() - 18)
    return date.toISOString().slice(0, 10).split("-").reverse().join("/")
}

test("sinaliza quem era menor de 18 anos no envio", async ({
    page,
    request,
}) => {
    const minor = await send(request, { birthDate: bornToTurn18In(1) })
    const adult = await send(request, { birthDate: bornToTurn18In(0) })

    await page.goto(PANEL)
    const row = (data: typeof minor) =>
        page.getByRole("row").filter({ hasText: data.lastName })
    await expect(row(minor)).toContainText("Menor de 18")
    await expect(row(adult)).not.toContainText("Menor de 18")

    await openRecord(page, minor)
    await expect(
        page.getByText("Menor de 18").filter({ visible: true })
    ).toBeVisible()
    await openRecord(page, adult)
    await expect(
        page.getByText("Menor de 18").filter({ visible: true })
    ).toHaveCount(0)
})

test("a ficha abre o WhatsApp da Candidata", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    const link = page.getByRole("link", { name: "Abrir o WhatsApp" })
    await expect(link).toHaveAttribute("href", "https://wa.me/5534900000000")
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", "noopener noreferrer")
})

test("o status muda em qualquer direção", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    await expect(page.getByRole("radio", { name: "Nova" })).toBeChecked()

    for (const status of ["Aprovada", "Recusada", "Em análise", "Nova"]) {
        await page.getByRole("radio", { name: status }).check()
        await save(page).click()
        await expect(page.getByRole("status")).toHaveText("Análise salva.")
        await page.reload()
        await expect(page.getByRole("radio", { name: status })).toBeChecked()
    }
})

test("a Observação é salva e reaparece na ficha", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    const note = page.getByRole("textbox", { name: "Observação" })
    const text = "Consulta feita.\nSem pendências <b>hoje</b> </textarea> fim."
    await note.fill(text)
    await save(page).click()
    await expect(page.getByRole("status")).toBeVisible()

    await openRecord(page, data)
    await expect(note).toHaveValue(text)
    await note.fill("")
    await save(page).click()
    await expect(page.getByRole("status")).toBeVisible()
    await page.reload()
    await expect(note).toHaveValue("")
})

test("a lista filtra por status", async ({ page, request }) => {
    const approved = await send(request)
    const fresh = await send(request)
    await openRecord(page, approved)
    await page.getByRole("radio", { name: "Aprovada" }).check()
    await save(page).click()
    await expect(page.getByRole("status")).toBeVisible()

    await page.goto(PANEL)
    const filter = page.getByRole("navigation", { name: "Filtrar por status" })
    const row = (data: typeof fresh) =>
        page.getByRole("row").filter({ hasText: data.lastName })
    await expect(filter.getByRole("link", { name: "Todas" })).toHaveAttribute(
        "aria-current",
        "page"
    )

    await filter.getByRole("link", { name: "Aprovada" }).click()
    await expect(row(approved)).toHaveCount(1)
    await expect(row(fresh)).toHaveCount(0)
    await expect(
        filter.getByRole("link", { name: "Aprovada" })
    ).toHaveAttribute("aria-current", "page")

    await filter.getByRole("link", { name: "Nova" }).click()
    await expect(row(fresh)).toHaveCount(1)
    await expect(row(approved)).toHaveCount(0)
})

test("um filtro sem Cadastros explica a lista vazia", async ({ page }) => {
    await page.goto(`${PANEL}?status=rejected`)
    // Other tests reject Cadastros in the same database, one at a time.
    const table = page.getByRole("table")
    const empty = page.getByRole("heading", {
        name: "Nenhum Cadastro com este status",
    })
    await expect(table.or(empty)).toBeVisible()
    await page.goto(`${PANEL}?status=qualquer`)
    await expect(page.getByRole("table")).toBeVisible()
})

test("marca quem já enviou antes e leva aos outros Cadastros", async ({
    page,
    request,
}) => {
    const cpf = randomCpf()
    const first = await send(request, { cpf })
    const second = await send(request, { cpf })
    const alone = await send(request)

    await page.goto(PANEL)
    const row = (data: typeof first) =>
        page.getByRole("row").filter({ hasText: data.lastName })
    await expect(row(second)).toContainText("Já enviou antes")
    await expect(row(first)).not.toContainText("Já enviou antes")
    await expect(row(alone)).not.toContainText("Já enviou antes")

    await openRecord(page, second)
    await expect(
        page.getByText("Já enviou antes").filter({ visible: true })
    ).toBeVisible()
    const others = page.getByRole("region", {
        name: "Outros Cadastros deste CPF",
    })
    await expect(others.getByRole("link")).toHaveCount(1)
    await others.getByRole("link").click()
    await expect(
        page.getByRole("heading", { level: 1, name: fullName(first) })
    ).toBeVisible()
    // The first one did not send before, but the later one is still reachable.
    await expect(
        page.getByText("Já enviou antes").filter({ visible: true })
    ).toHaveCount(0)
    await expect(others.getByRole("link")).toHaveCount(1)

    await openRecord(page, alone)
    await expect(others).toHaveCount(0)
})

test("um Cadastro que não existe é explicado", async ({ page }) => {
    const response = await page.goto(`${PANEL}/cadastros/nao-existe`)
    expect(response?.status()).toBe(404)
    await expect(
        page.getByRole("heading", { name: "Cadastro não encontrado" })
    ).toBeVisible()
})

test("a ficha e a alteração pedem identidade", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    const address = page.url()

    for (const answer of [
        await request.get(address),
        await request.post(address, {
            form: { status: "approved", note: "" },
            headers: { Origin: STAGING_URL },
        }),
    ]) {
        expect(answer.status()).toBe(403)
        expect(await answer.text()).not.toContain(data.lastName)
    }
    await page.reload()
    await expect(page.getByRole("radio", { name: "Nova" })).toBeChecked()
})

for (const { name, origin } of [
    { name: "de outro site", origin: "https://example.com" },
    { name: "sem origem", origin: undefined },
])
    test(`recusa uma alteração ${name}`, async ({ page, request }) => {
        const data = await send(request)
        await openRecord(page, data)
        const headers = {
            ...(await identity()),
            ...(origin && { Origin: origin }),
        }
        const change = { status: "approved", note: "forjada" }
        for (const answer of [
            await request.post(page.url(), { form: change, headers }),
            // Not a form: Astro's own check lets it through.
            await request.post(page.url(), { data: change, headers }),
        ])
            expect(answer.status()).toBe(403)
        await page.reload()
        await expect(page.getByRole("radio", { name: "Nova" })).toBeChecked()
    })

test("recusa um status que não existe e uma Observação longa demais", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await openRecord(page, data)
    const headers = { ...(await identity()), Origin: STAGING_URL }
    for (const form of [
        { status: "deleted", note: "" },
        { status: "approved", note: "a".repeat(5001) },
    ]) {
        const answer = await request.post(page.url(), { form, headers })
        expect(answer.status()).toBe(400)
    }
    await page.reload()
    await expect(page.getByRole("radio", { name: "Nova" })).toBeChecked()
})

test("quando o banco falha, avisa que a alteração não foi salva", async ({
    request,
}) => {
    const answer = await request.post(`${NO_DATABASE_URL}/painel/cadastros/x`, {
        form: { status: "approved", note: "" },
        headers: { ...(await identity()), Origin: NO_DATABASE_URL },
    })
    expect(answer.status()).toBe(500)
    expect(await answer.text()).toContain("Não foi possível salvar")
})

test("a Análise é feita só com o teclado", async ({ page, request }) => {
    const data = await send(request)
    await page.goto(PANEL)
    await page.getByRole("link", { name: fullName(data) }).focus()
    await page.keyboard.press("Enter")

    await page.getByRole("radio", { name: "Nova" }).focus()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("Tab")
    await page.keyboard.type("Feita pelo teclado.")
    await page.keyboard.press("Tab")
    await expect(save(page)).toBeFocused()
    await page.keyboard.press("Enter")

    await expect(page.getByRole("status")).toBeVisible()
    await expect(page.getByRole("radio", { name: "Em análise" })).toBeChecked()
})

for (const width of [1440, 360])
    test(`a ficha tem contraste e não rola para o lado em ${width} px`, async ({
        page,
        request,
    }) => {
        const cpf = randomCpf()
        await send(request, { cpf })
        const data = await send(request, {
            cpf,
            email: `${"candidata".repeat(6)}@example.com`,
            about: "palavra".repeat(40),
            birthDate: bornToTurn18In(30),
        })
        await page.setViewportSize({ width, height: 800 })
        await openRecord(page, data)
        await save(page).click()
        await expect(page.getByRole("status")).toBeVisible()
        await expectContrast(page)
        await expectNoSideScroll(page)
    })
