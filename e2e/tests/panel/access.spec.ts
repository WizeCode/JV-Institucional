import {
    INCOMPLETE_URL,
    NO_DATABASE_URL,
    SITE_URL,
    STAGING_URL,
    TEST_ISSUER_URL,
} from "../../site/ports.mjs"
import { identity, PANEL, requireLocalSite } from "../../support/panel"
import { body, post } from "../../support/registration"
import { expect, test } from "../../support/test"

const HOUR = 60 * 60
const now = () => Math.floor(Date.now() / 1000)

test.beforeEach(requireLocalSite)

test("quem tem identidade válida abre o Painel", async ({ request }) => {
    const response = await request.get(PANEL, { headers: await identity() })
    expect(response.status()).toBe(200)
    expect(await response.text()).toContain("Cadastros")
})

for (const { name, headers } of [
    { name: "sem identidade", headers: async () => ({}) },
    {
        name: "com identidade que não é um token",
        headers: async () => ({ "Cf-Access-Jwt-Assertion": "qualquer coisa" }),
    },
    {
        name: "com identidade vencida",
        headers: () => identity({ claims: { exp: now() - HOUR } }),
    },
    {
        name: "com identidade que ainda não vale",
        headers: () => identity({ claims: { nbf: now() + HOUR } }),
    },
    {
        name: "com identidade sem validade",
        headers: () => identity({ claims: { exp: null } }),
    },
    {
        name: "com identidade de outro emissor",
        headers: () => identity({ claims: { iss: "https://example.com" } }),
    },
    {
        name: "com identidade para outro destinatário",
        headers: () => identity({ claims: { aud: ["outro-aplicativo"] } }),
    },
    {
        name: "com assinatura de outra pessoa",
        headers: () => identity({ isForged: true }),
    },
    {
        name: "com identidade de um serviço, sem e-mail",
        headers: () => identity({ claims: { email: null } }),
    },
    {
        name: "só com o e-mail no cabeçalho",
        headers: async () => ({
            "Cf-Access-Authenticated-User-Email": "analise@example.com",
        }),
    },
])
    test(`recusa quem chega ${name}`, async ({ request }) => {
        const data = body()
        await post(request, data, { site: STAGING_URL })
        const response = await request.get(PANEL, { headers: await headers() })
        expect(response.status()).toBe(403)
        expect(response.headers()["cache-control"]).toBe("no-store")
        const text = await response.text()
        expect(text).toContain("Acesso recusado")
        expect(text).not.toContain(data.lastName)
    })

test("nenhuma forma de escrever o endereço passa sem identidade", async ({
    request,
}) => {
    for (const path of [
        "/painel/",
        "/painel?a=1",
        "/%70ainel",
        "/painel%2F",
        "//painel",
        "/x/../painel",
        "/Painel",
        "/painel.html",
        "/painel/index.html",
    ]) {
        const response = await request.get(STAGING_URL + path)
        expect(response.status(), path).toBeGreaterThanOrEqual(400)
        expect(await response.text(), path).not.toContain("data-workspace")
    }
})

test("a produção não aceita o emissor de teste", async ({ request }) => {
    const response = await request.get(`${TEST_ISSUER_URL}/painel`, {
        headers: await identity(),
    })
    expect(response.status()).toBe(503)
})

test("a produção também recusa quem chega sem identidade", async ({
    request,
}) => {
    const response = await request.get(`${SITE_URL}/painel`)
    expect(response.status()).toBe(403)
})

test("com a configuração incompleta, o Painel e o formulário recusam funcionar", async ({
    request,
}) => {
    const panel = await request.get(`${INCOMPLETE_URL}/painel`, {
        headers: await identity(),
    })
    expect(panel.status()).toBe(503)
    const form = await post(request, body(), { site: INCOMPLETE_URL })
    expect(form.status()).toBe(503)
    expect(await form.json()).toEqual({
        success: false,
        reason: "unavailable",
    })
})

test("quando o banco falha, o Painel avisa em vez de mostrar uma lista vazia", async ({
    request,
}) => {
    const response = await request.get(`${NO_DATABASE_URL}/painel`, {
        headers: await identity(),
    })
    expect(response.status()).toBe(500)
    expect(await response.text()).toContain("Não foi possível abrir o Painel")
})
