import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { savedRegistrations } from "../../support/database"
import { readPanel, requireLocalSite } from "../../support/panel"
import { body, post } from "../../support/registration"
import { expect, test } from "../../support/test"

// In staging, where the Painel shows what was saved.
const site = STAGING_URL

test.beforeEach(requireLocalSite)

test("um Cadastro válido é gravado e aparece no Painel", async ({
    request,
}) => {
    const data = body()
    const response = await post(request, data, { site })
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(response.headers()["cache-control"]).toBe("no-store")
    expect(response.headers()["x-robots-tag"]).toBe("noindex, nofollow")
    expect(await readPanel(request)).toContain(data.lastName)
})

test("o Cadastro guarda cada campo num formato único, com a versão da Política e a origem", async ({
    request,
}) => {
    const data = body({
        birthDate: "05/11/1988",
        zipCode: "38300-000",
        instagram: "  @de.teste  ",
        hasCreditRestriction: "yes",
        hasDriversLicense: "no",
        about: "Já vendi semijoias.",
    })
    expect((await post(request, data, { site })).status()).toBe(200)
    expect(savedRegistrations(data.lastName)).toEqual([
        expect.objectContaining({
            first_name: "Candidata",
            birth_date: "1988-11-05",
            cpf: "12345678909",
            address: "Rua de Teste, 100, Bairro Fictício",
            zip_code: "38300000",
            city: "Cidade de Teste",
            email: "candidata@example.com",
            phone: "34900000000",
            instagram: "@de.teste",
            has_credit_restriction: 1,
            has_drivers_license: 0,
            about: "Já vendi semijoias.",
            policy_version: "2026-12-27.3",
            source: "site",
            status: "new",
        }),
    ])
})

for (const about of ["", "   ", undefined])
    test(`aceita Cadastro com o texto livre ${JSON.stringify(about)}`, async ({
        request,
    }) => {
        const data = body({ about })
        expect((await post(request, data, { site })).status()).toBe(200)
        expect(savedRegistrations(data.lastName)).toEqual([
            expect.objectContaining({ about: null }),
        ])
    })

test("aceita Cadastro de menor de 18 anos", async ({ request }) => {
    const year = new Date().getFullYear() - 15
    const data = body({ birthDate: `01/01/${year}` })
    expect((await post(request, data, { site })).status()).toBe(200)
    expect(savedRegistrations(data.lastName)).toEqual([
        expect.objectContaining({ birth_date: `${year}-01-01` }),
    ])
})

test("CPF repetido é gravado e recebe a mesma resposta de um CPF novo", async ({
    request,
}) => {
    // Generated for this test, so the first of the two is the first ever.
    const cpf = "987.654.321-00"
    const [first, again] = [body({ cpf }), body({ cpf })]
    const responses = []
    for (const data of [first, again]) {
        const response = await post(request, data, { site })
        responses.push([response.status(), await response.json()])
    }
    expect(responses[1]).toEqual(responses[0])
    expect(responses[0]).toEqual([200, { success: true }])
    expect((await readPanel(request)).split(again.lastName)).toHaveLength(2)
})

for (const { name, change } of [
    { name: "sem nome", change: { firstName: "   " } },
    { name: "com nome longo demais", change: { firstName: "a".repeat(101) } },
    { name: "sem CPF", change: { cpf: "" } },
    { name: "com CPF de dígito errado", change: { cpf: "123.456.789-00" } },
    {
        name: "com CPF repetido em um só algarismo",
        change: { cpf: "11111111111" },
    },
    { name: "com CPF incompleto", change: { cpf: "123.456.789" } },
    { name: "com letras no CPF", change: { cpf: "a123.456.789-09" } },
    { name: "sem cidade", change: { city: "" } },
    { name: "sem data de nascimento", change: { birthDate: "" } },
    {
        name: "com data que não existe",
        change: { birthDate: "31/02/1990" },
    },
    { name: "com data no futuro", change: { birthDate: "01/01/2999" } },
    { name: "com data incompleta", change: { birthDate: "20/05/19" } },
    { name: "com data de antes de 1900", change: { birthDate: "20/05/1090" } },
    { name: "com data em outro formato", change: { birthDate: "1990-05-20" } },
    { name: "sem endereço", change: { address: "  " } },
    { name: "sem CEP", change: { zipCode: "" } },
    { name: "com CEP incompleto", change: { zipCode: "38300-00" } },
    { name: "com letras no CEP", change: { zipCode: "a38300-000" } },
    { name: "sem Instagram", change: { instagram: "" } },
    {
        name: "sem responder sobre restrição de crédito",
        change: { hasCreditRestriction: null },
    },
    {
        name: "sem responder sobre a CNH",
        change: { hasDriversLicense: undefined },
    },
    {
        name: "com resposta que não é sim nem não",
        change: { hasDriversLicense: "talvez" },
    },
    {
        name: "com texto livre longo demais",
        change: { about: "a".repeat(2001) },
    },
    { name: "com e-mail inválido", change: { email: "candidata@" } },
    { name: "com telefone sem DDD", change: { phone: "90000-0000" } },
    { name: "com DDD inexistente", change: { phone: "(20) 90000-0000" } },
    { name: "sem o aceite da Política", change: { consent: false } },
    { name: "com um tipo inesperado", change: { firstName: { a: 1 } } },
])
    test(`recusa Cadastro ${name}, antes de conferir o Turnstile`, async ({
        request,
    }) => {
        const data = body({ ...change, token: "refused" })
        const response = await post(request, data, { site })
        expect(response.status()).toBe(400)
        expect(await response.json()).toEqual({
            success: false,
            reason: "invalid",
        })
        expect(await readPanel(request)).not.toContain(data.lastName)
    })

test("recusa Cadastro sem sobrenome", async ({ request }) => {
    const response = await post(request, body({ lastName: "" }), { site })
    expect(response.status()).toBe(400)
})

for (const { name, status, change, headers } of [
    {
        name: "de outra origem",
        status: 403,
        change: {},
        headers: { Origin: "https://example.com" },
    },
    {
        name: "que não é JSON",
        status: 415,
        change: {},
        headers: { "Content-Type": "text/plain" },
    },
    {
        name: "grande demais",
        status: 413,
        change: { extra: "a".repeat(70_000) },
        headers: {},
    },
    {
        name: "sem a verificação de segurança",
        status: 403,
        change: { token: undefined },
        headers: {},
    },
    {
        name: "reprovado pelo Turnstile",
        status: 403,
        change: { token: "refused" },
        headers: {},
    },
    {
        name: "enquanto o Turnstile está fora do ar",
        status: 503,
        change: { token: "down" },
        headers: {},
    },
])
    test(`recusa pedido ${name}, sem gravar`, async ({ request }) => {
        const data = body(change)
        const response = await post(request, data, { site, headers })
        expect(response.status()).toBe(status)
        expect(await readPanel(request)).not.toContain(data.lastName)
    })

test("a rota só aceita POST", async ({ request }) => {
    const response = await request.get(`${site}/api/cadastro`)
    expect(response.status()).toBe(405)
    expect(response.headers().allow).toBe("POST")
})

test("o mesmo pedido enviado duas vezes gera um só Cadastro", async ({
    request,
}) => {
    const data = body()
    const statuses = await Promise.all(
        [1, 2].map(async () => (await post(request, data, { site })).status())
    )
    expect(statuses.sort()).toEqual([200, 403])
    const saved = (await readPanel(request)).split(data.lastName).length - 1
    expect(saved).toBe(1)
})

test("sem gravação confirmada, a resposta é de erro", async ({ request }) => {
    const response = await post(request, body(), { site: NO_DATABASE_URL })
    expect(response.status()).toBe(502)
    expect(await response.json()).toEqual({ success: false, reason: "failed" })
})

test("a produção também recebe Cadastros", async ({ request }) => {
    const response = await post(request, body())
    expect(response.status()).toBe(200)
    expect(response.headers()["x-robots-tag"]).toBeUndefined()
})
