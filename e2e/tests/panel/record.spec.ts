import type { APIRequestContext } from "@playwright/test"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { eraseNewFields } from "../../support/database"
import {
    expectInReview,
    expectSaved,
    identity,
    openRecord,
    PANEL,
    randomCpf,
    recordOf,
    reopenButton,
    requireLocalSite,
    rowOf,
    signIn,
} from "../../support/panel"
import { expectContrast, expectNoSideScroll } from "../../support/readability"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

const LABELS = [
    "CPF",
    "Telefone",
    "Instagram",
    "E-mail",
    "Endereço",
    "Cidade",
    "CEP",
    "Restrição no SPC/Serasa",
    "CNH",
    "Data de nascimento",
    "O que escreveu",
]

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

/** A fictitious Cadastro with a CPF of its own, already in the Painel. */
async function send(request: APIRequestContext, change = {}) {
    const data = body({ cpf: randomCpf(), ...change })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    return data
}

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
        "529.982.247-25",
        "(34) 90000-0000",
        data.instagram,
        data.email,
        data.address,
        data.city,
        "38300-000",
        "Não",
        "Sim",
        "20/05/1990",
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
        recordOf(page).getByText("Menor de 18").filter({ visible: true })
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
    await expect(rowOf(page, minor)).toContainText("Menor de 18")
    await expect(rowOf(page, adult)).not.toContainText("Menor de 18")

    await openRecord(page, minor)
    await expect(
        recordOf(page).getByText("Menor de 18").filter({ visible: true })
    ).toBeVisible()
    await openRecord(page, adult)
    await expect(
        recordOf(page).getByText("Menor de 18").filter({ visible: true })
    ).toHaveCount(0)
})

test("o WhatsApp da Candidata abre com a mensagem do status", async ({
    page,
    request,
}) => {
    const data = await send(request, { firstName: " Ana & $& Bia " })
    await openRecord(page, data)
    const link = page.getByRole("link", { name: "WhatsApp" })
    const expectMessage = async (part: string) => {
        const url = new URL((await link.getAttribute("href"))!)
        expect(url.origin + url.pathname).toBe("https://wa.me/5534900000000")
        const text = url.searchParams.get("text")
        expect(text).toContain(
            "Olá, Ana & $& Bia! Aqui é a Fernanda da JadeVine Semijoias."
        )
        expect(text).toContain(part)
    }
    await expectMessage("ele está em análise")
    for (const [status, part] of [
        ["Aprovada", "foi aprovado"],
        ["Recusada", "não vamos seguir com o seu cadastro"],
    ]) {
        // At once, before it is saved, and the same after loading again.
        await page.getByRole("radio", { name: status }).check()
        await expectMessage(part)
        await expectSaved(page)
        await page.reload()
        await expectMessage(part)
    }
    await reopenButton(page).click()
    await expectMessage("ele está em análise")
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(link).toHaveAttribute("rel", "noopener noreferrer")
})

test("o status muda em qualquer direção", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    await expectInReview(page)
    await expect(page.getByRole("radio")).toHaveCount(2)

    for (const status of ["Aprovada", "Recusada", "Aprovada"]) {
        await page.getByRole("radio", { name: status }).check()
        await expectSaved(page)
        await page.reload()
        await expect(page.getByRole("radio", { name: status })).toBeChecked()
    }
})

test("abrir a ficha tira o Cadastro das novas, e só ele", async ({
    page,
    request,
}) => {
    const seen = await send(request)
    const unseen = await send(request)
    await page.goto(PANEL)
    await expect(rowOf(page, seen)).toContainText("Nova")
    await openRecord(page, seen)
    // The page of the record itself, and the list when it is loaded again.
    await expect(rowOf(page, seen)).toContainText("Em análise")
    await page.goto(PANEL)
    await expect(rowOf(page, seen)).toContainText("Em análise")
    await expect(rowOf(page, unseen)).toContainText("Nova")
})

test("abrir de novo não muda quem já foi aprovada", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await openRecord(page, data)
    await page.getByRole("radio", { name: "Aprovada" }).check()
    await expectSaved(page)
    await openRecord(page, data)
    await expect(page.getByRole("radio", { name: "Aprovada" })).toBeChecked()
    await expect(rowOf(page, data)).toContainText("Aprovada")
})

test("a Observação é salva e reaparece na ficha", async ({ page, request }) => {
    const data = await send(request)
    await openRecord(page, data)
    const note = page.getByRole("textbox", { name: "Observação" })
    const text = "Consulta feita.\nSem pendências <b>hoje</b> </textarea> fim."
    await note.fill(text)
    await expectSaved(page)

    await openRecord(page, data)
    await expect(note).toHaveValue(text)
    await note.fill("")
    await expectSaved(page)
    await page.reload()
    await expect(note).toHaveValue("")
})

test("a lista filtra por status", async ({ page, request }) => {
    const approved = await send(request)
    const fresh = await send(request)
    await openRecord(page, approved)
    await page.getByRole("radio", { name: "Aprovada" }).check()
    await expectSaved(page)

    await page.goto(PANEL)
    const filter = page.getByRole("navigation", { name: "Filtrar por status" })
    await expect(filter.getByRole("button", { name: "Todas" })).toHaveAttribute(
        "aria-current",
        "page"
    )

    await filter.getByRole("button", { name: "Aprovada" }).click()
    await expect(rowOf(page, approved)).toHaveCount(1)
    await expect(rowOf(page, fresh)).toHaveCount(0)
    await expect(
        filter.getByRole("button", { name: "Aprovada" })
    ).toHaveAttribute("aria-current", "page")

    await filter.getByRole("button", { name: "Nova" }).click()
    await expect(rowOf(page, fresh)).toHaveCount(1)
    await expect(rowOf(page, approved)).toHaveCount(0)
})

test("um filtro sem Cadastros explica a lista vazia", async ({ page }) => {
    await page.goto(`${PANEL}?status=rejected`)
    // Other tests reject Cadastros in the same database, one at a time.
    const rows = page.getByRole("checkbox", { name: /^Selecionar todos/ })
    const empty = page.getByRole("heading", {
        name: "Nenhum Cadastro com este status",
    })
    await expect(rows.or(empty)).toBeVisible()
    await page.goto(`${PANEL}?status=qualquer`)
    await expect(rows).toBeVisible()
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
    await expect(rowOf(page, second)).toContainText("Já enviou antes")
    await expect(rowOf(page, first)).not.toContainText("Já enviou antes")
    await expect(rowOf(page, alone)).not.toContainText("Já enviou antes")

    await openRecord(page, second)
    await expect(
        recordOf(page).getByText("Já enviou antes").filter({ visible: true })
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
        recordOf(page).getByText("Já enviou antes").filter({ visible: true })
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
    await expectInReview(page)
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
        await expectInReview(page)
    })

test("recusa um status que não existe e uma Observação longa demais", async ({
    page,
    request,
}) => {
    const data = await send(request)
    await openRecord(page, data)
    const headers = { ...(await identity()), Origin: STAGING_URL }
    const refused: Record<string, string>[] = [
        { status: "deleted", note: "" },
        { status: "new", note: "" },
        { status: "approved", note: "a".repeat(5001) },
        {},
    ]
    for (const form of refused) {
        const answer = await request.post(page.url(), { form, headers })
        expect(answer.status()).toBe(400)
    }
    await page.reload()
    await expectInReview(page)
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

    await page.getByRole("radio", { name: "Aprovada" }).focus()
    await page.keyboard.press("ArrowRight")
    // Enter saves, and must not press the button that takes it back.
    await page.keyboard.press("Enter")
    await expectSaved(page)
    await expect(reopenButton(page)).toBeVisible()
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await page.keyboard.type("Feita pelo teclado.")
    await expectSaved(page)
    await page.reload()
    await expect(page.getByRole("radio", { name: "Recusada" })).toBeChecked()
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
        await page.getByRole("radio", { name: "Aprovada" }).check()
        await expectSaved(page)
        await expectContrast(page)
        await expectNoSideScroll(page)
    })
