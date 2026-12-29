import { randomUUID } from "node:crypto"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import {
    identity,
    PANEL,
    randomCpf,
    requireLocalSite,
    rowOf,
    search,
    signIn,
} from "../../support/panel"
import { checkReadability } from "../../support/readability"
import { body, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

const digits = (length: number) =>
    Array.from({ length }, () => Math.floor(Math.random() * 10)).join("")

/** A Cadastro that no other test matches in any of the searched fields. */
function unique() {
    const id = randomUUID().replaceAll("-", "")
    const cpf = randomCpf()
    const phone = digits(8)
    return {
        data: body({
            firstName: "Conceição",
            lastName: `Araújo ${id}`,
            city: `São João del-Rei ${id}`,
            cpf,
            email: `busca.${id}@example.com`,
            phone: `(34) 9${phone.slice(0, 4)}-${phone.slice(4)}`,
        }),
        id,
        cpf,
        phone,
    }
}

test("acha por nome, cidade, CPF, telefone ou e-mail, com ou sem pontuação", async ({
    page,
    request,
}) => {
    const { data, id, cpf, phone } = unique()
    const other = body({ cpf: randomCpf() })
    for (const sent of [data, other])
        expect((await post(request, sent, { site: STAGING_URL })).ok()).toBe(
            true
        )
    await page.goto(PANEL)
    const formatted = cpf.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4")
    for (const text of [
        `araujo ${id}`,
        `CONCEIÇÃO ${id}`,
        `sao joao del rei ${id}`,
        cpf,
        formatted,
        `349${phone}`,
        `(34) 9${phone.slice(0, 4)}-${phone.slice(4)}`,
        `+55 34 9${phone}`,
        `busca.${id}@example.com`,
        `busca ${id} example com`,
    ]) {
        await search(page, text)
        await expect(rowOf(page, data), text).toHaveCount(1)
        await expect(rowOf(page, other), text).toHaveCount(0)
        await expect(page.getByRole("searchbox")).toHaveValue(text)
    }
})

test("o que foi buscado não vai para o endereço, nem ao filtrar", async ({
    page,
    request,
}) => {
    const { data, cpf } = unique()
    await post(request, data, { site: STAGING_URL })
    const addresses: string[] = []
    page.on("request", (sent) => addresses.push(sent.url()))
    await page.goto(PANEL)
    await search(page, cpf)
    const filter = page.getByRole("navigation", { name: "Filtrar por status" })
    await filter.getByRole("button", { name: "Recusada" }).click()
    // The search stays on, together with the status.
    await expect(
        filter.getByRole("button", { name: "Recusada" })
    ).toHaveAttribute("aria-current", "page")
    await expect(page.getByRole("searchbox")).toHaveValue(cpf)
    await expect(rowOf(page, data)).toHaveCount(0)
    await filter.getByRole("button", { name: "Nova" }).click()
    await expect(rowOf(page, data)).toHaveCount(1)
    expect(page.url()).toBe(PANEL)
    // Nor when a Cadastro is opened, and the search goes on.
    await rowOf(page, data).getByRole("link").click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(page.getByRole("searchbox")).toHaveValue(cpf)
    await expect(rowOf(page, data)).toHaveCount(1)
    for (const address of addresses) expect(address).not.toContain(cpf)
})

test("explica a busca sem resultado e deixa voltar para todos", async ({
    page,
}) => {
    await page.goto(PANEL)
    for (const text of [`ninguem-${randomUUID()}`, "---"]) {
        await search(page, text)
        await expect(
            page.getByRole("heading", { name: "Nenhum Cadastro encontrado" })
        ).toBeVisible()
        await expect(page.getByRole("checkbox")).toHaveCount(0)
    }
    await page.getByRole("link", { name: "Limpar busca" }).click()
    await expect(page.getByRole("searchbox")).toHaveValue("")
})

test("quem não entrou não busca", async ({ request }) => {
    const answer = await request.post(PANEL, {
        headers: { Origin: STAGING_URL },
        form: { q: "Candidata" },
    })
    expect(answer.status()).toBe(403)
    expect(await answer.text()).not.toContain("Candidata")
})

checkReadability(PANEL)

test("com o banco fora do ar, a busca não fala em salvar", async ({
    request,
}) => {
    const answer = await request.post(`${NO_DATABASE_URL}/painel`, {
        headers: { ...(await identity()), Origin: NO_DATABASE_URL },
        form: { q: "Candidata" },
    })
    expect(answer.status()).toBe(500)
    expect(await answer.text()).toContain("Não foi possível abrir o Painel")
})

test("só o código do país não casa com todos os telefones", async ({
    page,
    request,
}) => {
    // "+55" is also looked for as "55" in the CPF, the name, the city and the
    // e-mail, so none of them may bring it. Punctuation does not count there, so
    // no 5 at all goes into what is random.
    const id = randomUUID().replaceAll("5", "a")
    const data = body({
        lastName: `de Teste ${id}`,
        cpf: "123.456.789-09",
        city: "Cidade de Teste",
        email: `pais.${id}@example.com`,
    })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    await page.goto(PANEL)
    await expect(rowOf(page, data)).toHaveCount(1)
    await search(page, "+55")
    await expect(rowOf(page, data)).toHaveCount(0)
})

test("uma busca escrita no endereço não vale", async ({ page, request }) => {
    const { data, id } = unique()
    const other = body({ cpf: randomCpf() })
    for (const sent of [data, other])
        await post(request, sent, { site: STAGING_URL })
    await page.goto(`${PANEL}?q=${id}`)
    await expect(page.getByRole("searchbox")).toHaveValue("")
    await expect(rowOf(page, other)).toHaveCount(1)
})
