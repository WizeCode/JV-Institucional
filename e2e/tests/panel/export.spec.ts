import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import type { APIRequestContext, Page } from "@playwright/test"
import { STAGING_URL } from "../../site/ports.mjs"
import { auditOf } from "../../support/database"
import {
    identity,
    openRecord,
    PANEL,
    randomCpf,
    requireLocalSite,
} from "../../support/panel"
import { body, post, type Candidate } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)

const HEADER = [
    "Data do envio",
    "Status",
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
    "Observação",
    "Menor de 18",
    "Já enviou antes",
]

/** Signs in as someone nobody else is, to find their lines in the register. */
async function signInAs(page: Page) {
    const email = `${randomUUID()}@example.com`
    await page
        .context()
        .setExtraHTTPHeaders(await identity({ claims: { email } }))
    return email
}

async function send(request: APIRequestContext, ...all: Candidate[]) {
    for (const data of all)
        expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(
            true
        )
}

async function search(page: Page, text: string) {
    await page.getByRole("searchbox", { name: "Buscar" }).fill(text)
    await page.getByRole("button", { name: "Buscar" }).click()
}

async function download(page: Page) {
    const [file] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Exportar para Excel" }).click(),
    ])
    return {
        name: file.suggestedFilename(),
        text: await readFile(await file.path(), "utf8"),
    }
}

/** Reads the file as Excel in Portuguese does: `;` and quoted fields. */
function lines(text: string) {
    const rows: string[][] = [[]]
    for (const [, quoted, end] of text
        .slice(1)
        .matchAll(/"((?:[^"]|"")*)"(;|\r\n)/g)) {
        rows.at(-1)!.push(quoted.replaceAll('""', '"'))
        if (end === "\r\n") rows.push([])
    }
    return rows.slice(0, -1)
}

test("leva o que está na tela, com acentos e colunas para o Excel em português", async ({
    page,
    request,
}) => {
    const tag = randomUUID()
    const data = body({
        firstName: "Conceição",
        lastName: `Exportada ${tag}`,
        cpf: randomCpf(),
        about: 'Vendo "de tudo"; à noite,\ne aos sábados.',
    })
    await send(request, data, body({ cpf: randomCpf() }))
    await signInAs(page)
    await page.goto(PANEL)
    await search(page, tag)
    const { name, text } = await download(page)

    expect(name).toMatch(/^cadastros-\d{4}-\d{2}-\d{2}\.csv$/)
    // The mark that makes Excel read the accents.
    expect(text.startsWith("\uFEFF")).toBe(true)
    const [header, row, ...rest] = lines(text)
    expect(header).toEqual(HEADER)
    expect(rest).toEqual([])
    const cpf = data.cpf.replace(/(...)(...)(...)(..)/, "$1.$2.$3-$4")
    expect(row).toEqual([
        expect.stringMatching(/^\d{2}\/\d{2}\/\d{4} \d{2}:\d{2}$/),
        "Nova",
        "Conceição",
        data.lastName,
        "20/05/1990",
        cpf,
        data.address,
        "38300-000",
        "Cidade de Teste",
        "candidata@example.com",
        "(34) 90000-0000",
        "candidata_de_teste",
        "Não",
        "Sim",
        data.about,
        "",
        "Não",
        "Não",
    ])
    // Nothing of the search goes to the address.
    expect(page.url()).toBe(PANEL)
})

test("respeita o filtro de status junto com a busca", async ({
    page,
    request,
}) => {
    const tag = randomUUID()
    const [kept, left] = ["Fica", "Sai"].map((firstName) =>
        body({ firstName, lastName: `Filtrada ${tag}`, cpf: randomCpf() })
    )
    await send(request, kept, left)
    await signInAs(page)
    await openRecord(page, kept)
    await page.getByRole("radio", { name: "Aprovada" }).check()
    await page.getByRole("button", { name: "Salvar" }).click()
    await page.goto(`${PANEL}?status=approved`)
    await search(page, tag)
    const [, ...rows] = lines((await download(page)).text)
    expect(rows.map((row) => row[2])).toEqual(["Fica"])
})

test("o que viraria fórmula chega como texto", async ({ page, request }) => {
    const tag = randomUUID()
    const data = body({
        firstName: '=HYPERLINK("http://example.com")',
        lastName: tag,
        cpf: randomCpf(),
        address: "+1+1",
        city: "-2+3",
        instagram: "@SUM(1+1)",
        about: "  ＝1+1",
    })
    await send(request, data)
    await signInAs(page)
    await page.goto(PANEL)
    await search(page, tag)
    const [, row] = lines((await download(page)).text)
    expect(row[2]).toBe(`'${data.firstName}`)
    expect(row[6]).toBe("'+1+1")
    expect(row[8]).toBe("'-2+3")
    expect(row[11]).toBe("'@SUM(1+1)")
    // The form trims the spaces around what is written.
    expect(row[14]).toBe("'＝1+1")
})

test("registra quem exportou, quando e quantos, sem nada da Candidata", async ({
    page,
    request,
}) => {
    const tag = randomUUID()
    await send(
        request,
        body({ lastName: tag, cpf: randomCpf() }),
        body({ lastName: tag, cpf: randomCpf() })
    )
    const email = await signInAs(page)
    await page.goto(PANEL)
    await search(page, tag)
    const before = Date.now()
    await download(page)
    const [line, ...rest] = auditOf(email)
    expect(rest).toEqual([])
    expect(Object.keys(line!).sort()).toEqual([
        "action",
        "done_at",
        "email",
        "id",
        "quantity",
    ])
    expect(line).toMatchObject({ action: "export", quantity: 2 })
    expect(Date.parse(String(line!.done_at))).toBeGreaterThanOrEqual(before)
})

test("sem identidade ou de outro site, não sai arquivo nem registro", async ({
    request,
}) => {
    const email = `${randomUUID()}@example.com`
    const signed = await identity({ claims: { email } })
    for (const headers of [
        { Origin: STAGING_URL },
        { ...signed, Origin: "https://example.com" },
    ]) {
        const answer = await request.post(`${PANEL}/exportar`, {
            headers,
            form: { q: "" },
        })
        expect(answer.status()).toBe(403)
    }
    const opened = await request.get(`${PANEL}/exportar`, { headers: signed })
    expect(opened.ok()).toBe(false)
    expect(auditOf(email)).toEqual([])
})

test("sem nada na tela, não há o que exportar", async ({ page }) => {
    await signInAs(page)
    await page.goto(PANEL)
    await search(page, randomUUID())
    await expect(
        page.getByRole("button", { name: "Exportar para Excel" })
    ).toHaveCount(0)
})
