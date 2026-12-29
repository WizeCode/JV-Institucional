import { EMPTY_URL, STAGING_URL } from "../../site/ports.mjs"
import {
    PANEL,
    randomCpf,
    requireLocalSite,
    rowOf,
    signIn,
} from "../../support/panel"
import { checkReadability } from "../../support/readability"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

test("mostra nome, cidade, data e status, do mais novo para o mais antigo", async ({
    page,
    request,
}) => {
    // A CPF of their own: a repeated one is marked beside the name.
    const [older, newer] = [
        body({ cpf: randomCpf() }),
        body({ cpf: randomCpf() }),
    ]
    for (const data of [older, newer])
        expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(
            true
        )
    await page.goto(PANEL)

    const today = new Date().toLocaleDateString("pt-BR", {
        timeZone: "America/Sao_Paulo",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    })
    await expect(rowOf(page, newer).getByRole("link")).toHaveText(
        [fullName(newer), today, "Cidade de Teste", "Nova"].join(" "),
        { useInnerText: true }
    )
    const names = await page.getByRole("listitem").allInnerTexts()
    const position = (data: typeof older) =>
        names.findIndex((text) => text.includes(data.lastName))
    expect(position(newer)).toBeLessThan(position(older))
})

test("a lista não traz CPF, e-mail nem telefone, nem no código da página", async ({
    page,
    request,
}) => {
    const data = body()
    await post(request, data, { site: STAGING_URL })
    await page.goto(PANEL)
    const html = await page.content()
    expect(html).toContain(data.lastName)
    for (const value of [
        "123.456.789-09",
        "12345678909",
        "34900000000",
        data.email,
    ])
        expect(html).not.toContain(value)
})

test("código digitado pela Candidata vira texto", async ({ page, request }) => {
    const data = body()
    data.lastName += "<img src=x onerror=alert(1)>"
    await post(request, data, { site: STAGING_URL })
    await page.goto(PANEL)
    await expect(page.getByText(fullName(data))).toBeVisible()
})

test("explica a lista vazia", async ({ page }) => {
    await page.goto(`${EMPTY_URL}/painel`)
    await expect(
        page.getByRole("heading", { name: "Nenhum Cadastro ainda" })
    ).toBeVisible()
    await expect(page.getByRole("checkbox")).toHaveCount(0)
})

test("nunca fica em cache, está fora dos buscadores e não carrega nada de terceiros", async ({
    page,
}) => {
    const origins = new Set<string>()
    page.on("request", (request) => origins.add(new URL(request.url()).origin))
    const problems: string[] = []
    page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text())
    })
    const response = await page.goto(PANEL)
    await page.waitForLoadState("networkidle")
    expect(response?.headers()).toMatchObject({
        "cache-control": "no-store",
        "x-robots-tag": "noindex, nofollow",
        "content-security-policy":
            expect.stringContaining("default-src 'none'"),
    })
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
        "content",
        "noindex, nofollow"
    )
    expect(origins).toEqual(new Set([STAGING_URL]))
    // Its own script, and nothing else.
    await expect(page.locator("script")).toHaveCount(1)
    await expect(page.locator("script[src]")).toHaveCount(0)
    // Nothing the page needs is stopped by its own policy.
    expect(problems).toEqual([])
})

checkReadability(PANEL)
checkReadability(`${EMPTY_URL}/painel`)
