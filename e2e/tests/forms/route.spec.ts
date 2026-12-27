import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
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
