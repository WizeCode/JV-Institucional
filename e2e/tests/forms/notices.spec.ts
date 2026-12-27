import {
    MAIL,
    NO_DATABASE_URL,
    NO_MAIL_URL,
    SITE_LOG,
    SITE_URL,
    STAGING_URL,
} from "../../site/ports.mjs"
import { readFile } from "node:fs/promises"
import { emailsWith, readSent } from "../../support/mailbox"
import { readPanel, requireLocalSite } from "../../support/panel"
import { body, fullName, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)

/** Waits for the e-mail: it goes out after the answer. */
async function emailWith(value: string) {
    await expect.poll(async () => (await emailsWith(value)).length).toBe(1)
    return (await emailsWith(value))[0]
}

test("a cliente recebe um aviso só com nome, cidade e o link do Painel", async ({
    request,
}) => {
    const data = body()
    expect((await post(request, data)).status()).toBe(200)

    const email = await emailWith(data.lastName)
    expect(email.from).toBe(MAIL.sender)
    expect(email.to).toBe(MAIL.client)
    expect(email.subject).toBe("Novo Cadastro no site da JadeVine")
    expect(email.text).toBe(
        [
            `Nome: ${fullName(data)}`,
            `Cidade: ${data.city}`,
            "",
            `Ver no Painel: ${SITE_URL}/painel`,
        ].join("\n")
    )
})

test("fora da produção, o aviso vai para a WizeCode, nunca para a cliente", async ({
    request,
}) => {
    const data = body()
    await post(request, data, { site: STAGING_URL })

    const email = await emailWith(data.lastName)
    expect(email.to).toBe(MAIL.wizecode)
    expect(email.subject).toBe("[Teste] Novo Cadastro no site da JadeVine")
    expect(email.text).toContain(`${STAGING_URL}/painel`)
})

test("se a gravação falha, a WizeCode recebe um alerta sem dados", async ({
    request,
}) => {
    const data = body()
    const response = await post(request, data, { site: NO_DATABASE_URL })
    expect(response.status()).toBe(502)

    const subject = "[Teste] JadeVine: um Cadastro não foi gravado"
    const alerts = async () =>
        (await readSent()).filter((email) => email.subject === subject)
    await expect.poll(async () => (await alerts()).length).toBeGreaterThan(0)
    for (const alert of await alerts()) {
        expect(alert.to).toBe(MAIL.wizecode)
        for (const value of [data.lastName, data.city, data.email, "123"])
            expect(alert.text).not.toContain(value)
    }
    expect(await emailsWith(data.lastName)).toEqual([])
})

test("a falha do e-mail não muda a resposta nem perde o Cadastro", async ({
    request,
}) => {
    const data = body()
    const response = await post(request, data, { site: NO_MAIL_URL })
    expect(response.status()).toBe(200)
    expect(await response.json()).toEqual({ success: true })
    expect(await readPanel(request, NO_MAIL_URL)).toContain(data.lastName)

    await expect
        .poll(() => readFile(SITE_LOG, "utf8"))
        .toContain('{"event":"email_not_sent","email":"notice",')
    expect(await emailsWith(data.lastName)).toEqual([])
})
