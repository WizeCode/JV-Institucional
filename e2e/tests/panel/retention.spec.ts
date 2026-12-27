import { readFile } from "node:fs/promises"
import type { APIRequestContext, Page } from "@playwright/test"
import {
    NO_DATABASE_URL,
    SITE_LOG,
    SITE_URL,
    STAGING_URL,
} from "../../site/ports.mjs"
import {
    auditOf,
    changeSentAt,
    markImported,
    savedRegistrations,
} from "../../support/database"
import {
    expectSaved,
    openRecord,
    randomCpf,
    requireLocalSite,
    signIn,
} from "../../support/panel"
import { expectContrast } from "../../support/readability"
import { body, post, type Candidate } from "../../support/registration"
import { expect, test } from "../../support/test"

// The routine reaches every Cadastro of the database, so one test at a time.
test.describe.configure({ mode: "serial" })
test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

const DAY = 24 * 60 * 60 * 1000

function twoYearsAgo() {
    const date = new Date()
    date.setUTCFullYear(date.getUTCFullYear() - 2)
    return date.getTime()
}

/** A fictitious Cadastro that arrived at another moment. */
async function sentAt(request: APIRequestContext, moment: number | string) {
    const data = body({ cpf: randomCpf() })
    expect((await post(request, data, { site: STAGING_URL })).ok()).toBe(true)
    await changeSentAt(data.lastName, new Date(moment).toISOString())
    return data
}

async function setStatus(page: Page, data: Candidate, status: string) {
    await openRecord(page, data)
    await page.getByRole("radio", { name: status }).check()
    await expectSaved(page)
}

/** What Cloudflare does once a day, through the local runtime. */
const runRoutine = (request: APIRequestContext, site = STAGING_URL) =>
    request.get(`${site}/cdn-cgi/local/scheduled`)

const isKept = ({ lastName }: Candidate) =>
    savedRegistrations(lastName).length === 1

test("a rotina apaga só o que não foi aprovado e passou de 2 anos", async ({
    page,
    request,
}) => {
    const expired = twoYearsAgo() - 60 * 1000
    const recent = await sentAt(request, twoYearsAgo() + DAY)
    const fresh = await sentAt(request, expired)
    const inReview = await sentAt(request, expired)
    const rejected = await sentAt(request, expired)
    const approved = await sentAt(request, twoYearsAgo() - 3000 * DAY)
    await setStatus(page, inReview, "Em análise")
    await setStatus(page, rejected, "Recusada")
    await setStatus(page, approved, "Aprovada")

    const registered = auditOf(null).length
    expect((await runRoutine(request)).status()).toBe(200)

    expect(isKept(recent)).toBe(true)
    expect(isKept(approved)).toBe(true)
    for (const data of [fresh, inReview, rejected])
        expect(isKept(data)).toBe(false)
    const entries = auditOf(null).slice(registered)
    expect(entries).toEqual([
        {
            id: expect.any(Number),
            action: "expire",
            email: null,
            done_at: expect.any(String),
            quantity: 3,
        },
    ])

    // With nothing to delete, it leaves no line behind.
    expect((await runRoutine(request)).status()).toBe(200)
    expect(auditOf(null)).toHaveLength(registered + 1)
    expect(isKept(recent)).toBe(true)
})

test("um importado só é apagado depois de 90 dias no Painel", async ({
    page,
    request,
}) => {
    const old = twoYearsAgo() - 3000 * DAY
    const recent = await sentAt(request, old)
    const expired = await sentAt(request, old)
    const approved = await sentAt(request, old)
    const young = await sentAt(request, twoYearsAgo() + DAY)
    const daysAgo = (days: number) =>
        new Date(Date.now() - days * DAY).toISOString()
    await markImported(recent.lastName, daysAgo(89))
    for (const data of [expired, approved, young])
        await markImported(data.lastName, daysAgo(91))
    await setStatus(page, approved, "Aprovada")

    expect((await runRoutine(request)).status()).toBe(200)
    expect(isKept(recent)).toBe(true)
    expect(isKept(expired)).toBe(false)
    expect(isKept(approved)).toBe(true)
    expect(isKept(young)).toBe(true)
})

test("a ficha de um importado mostra o mais tarde dos dois prazos", async ({
    page,
    request,
}) => {
    const old = await sentAt(request, "2020-01-10T15:00:00.000Z")
    await markImported(old.lastName, "2090-01-01T15:00:00.000Z")
    await openRecord(page, old)
    await expect(page.getByText("a partir de 01/04/2090")).toBeVisible()

    const recent = await sentAt(request, "2089-12-10T15:00:00.000Z")
    await markImported(recent.lastName, "2090-01-01T15:00:00.000Z")
    await openRecord(page, recent)
    await expect(page.getByText("a partir de 10/12/2091")).toBeVisible()
})

test("a ficha mostra quando o Cadastro será apagado, ou que não será", async ({
    page,
    request,
}) => {
    // 23:00 of the day before in Brasília.
    const data = await sentAt(request, "2090-03-10T02:00:00.000Z")
    await openRecord(page, data)
    const deadline = page.getByText(
        "Se não for aprovado, será apagado sozinho a partir de 09/03/2092."
    )
    const never = page.getByText(
        "Aprovado: não será apagado sozinho, só se alguém excluir."
    )
    await expect(deadline).toBeVisible()
    await expect(never).toHaveCount(0)

    await setStatus(page, data, "Aprovada")
    await expect(never).toBeVisible()
    await expect(deadline).toHaveCount(0)

    await setStatus(page, data, "Recusada")
    await expect(deadline).toBeVisible()
})

test("a ficha avisa quando a exclusão já é na próxima madrugada", async ({
    page,
    request,
}) => {
    const data = await sentAt(request, twoYearsAgo() - DAY)
    const nextNight = page
        .getByText("na próxima madrugada")
        .filter({ visible: true })
    await setStatus(page, data, "Aprovada")
    await expect(nextNight).toHaveCount(0)
    await page.getByRole("radio", { name: "Recusada" }).check()
    await page.getByRole("button", { name: "Tirar a aprovação" }).click()
    await expectSaved(page)
    await expect(nextNight).toHaveCount(1)
    await expect(page.getByText("a partir de")).toHaveCount(0)
})

test("tirar a aprovação de um Cadastro vencido pede confirmação", async ({
    page,
    request,
}) => {
    const data = await sentAt(request, twoYearsAgo() - DAY)
    await setStatus(page, data, "Aprovada")
    await page.reload()
    const status = (name: string) => page.getByRole("radio", { name })
    const dialog = page.getByRole("dialog", { name: "Tirar a aprovação?" })

    await status("Recusada").check()
    await expect(dialog).toContainText("próxima madrugada")
    await expectContrast(page)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(status("Aprovada")).toBeChecked()
    await page.reload()
    await expect(status("Aprovada")).toBeChecked()

    await status("Recusada").check()
    await dialog.getByRole("button", { name: "Tirar a aprovação" }).click()
    await expectSaved(page)
    await expect(
        page
            .getByText("será apagado sozinho na próxima madrugada.")
            .filter({ visible: true })
    ).toBeVisible()
    await page.getByRole("button", { name: "Voltar para Aprovada" }).click()
    await expectSaved(page)
    await expect(page.getByText("Aprovado: não será apagado")).toBeVisible()
})

test("o banco recusa um importado sem data de importação legível", async ({
    request,
}) => {
    const data = await sentAt(request, twoYearsAgo())
    for (const date of ["", "27/12/2026", "2026-12-27"])
        await expect(markImported(data.lastName, date)).rejects.toThrow(
            /CHECK constraint/
        )
})

test("quem enviou em 29 de fevereiro tem o prazo até 1º de março", async ({
    page,
    request,
}) => {
    await openRecord(page, await sentAt(request, "2092-02-29T15:00:00.000Z"))
    await expect(page.getByText("a partir de 01/03/2094")).toBeVisible()
})

test("a rotina que falha deixa um código no log e aparece como falha", async ({
    request,
}) => {
    expect((await runRoutine(request, NO_DATABASE_URL)).status()).toBe(500)
    await expect
        .poll(() => readFile(SITE_LOG, "utf8"))
        .toContain(
            JSON.stringify({
                event: "unexpected_error",
                route: "retention",
                reason: "Error",
            })
        )
})

test("a produção agenda a rotina uma vez por dia", async ({ request }) => {
    const config = JSON.parse(
        await readFile(
            ".cloudflare/e2e/production/.cloudflare/output/v1/workers/default/worker.config.json",
            "utf8"
        )
    )
    expect(config.triggers).toEqual([
        { type: "scheduled", schedule: "0 6 * * *" },
    ])
    expect((await runRoutine(request, SITE_URL)).status()).toBe(200)
})
