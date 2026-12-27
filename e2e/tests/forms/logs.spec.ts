import { randomUUID } from "node:crypto"
import { readFile } from "node:fs/promises"
import {
    INCOMPLETE_URL,
    NO_DATABASE_URL,
    SITE_LOG,
    STAGING_URL,
} from "../../site/ports.mjs"
import { identity, PANEL, requireLocalSite } from "../../support/panel"
import { body, post } from "../../support/registration"
import { expect, test } from "../../support/test"

test.beforeEach(requireLocalSite)

test("cada falha deixa um código no log, sem nenhum dado da Candidata nem de quem entra", async ({
    request,
}) => {
    const personal = () => ({
        firstName: `Nome ${randomUUID()}`,
        lastName: `Sobrenome ${randomUUID()}`,
        city: `Cidade ${randomUUID()}`,
        email: `${randomUUID()}@example.com`,
        address: `Endereço ${randomUUID()}`,
        instagram: `@${randomUUID()}`,
        about: `Sobre ${randomUUID()}`,
    })
    const [saved, lost, refused, unavailable, invalid] = Array.from(
        { length: 5 },
        personal
    )
    const visitor = `${randomUUID()}@example.com`
    await post(request, body(saved), { site: STAGING_URL })
    await post(request, body(lost), { site: NO_DATABASE_URL })
    await post(request, body({ ...refused, token: "refused" }), {
        site: STAGING_URL,
    })
    await post(request, body(unavailable), { site: INCOMPLETE_URL })
    await post(request, body({ ...invalid, cpf: "" }), { site: STAGING_URL })
    for (const claims of [{ email: visitor }, { email: visitor, exp: 1 }])
        await request.get(PANEL, { headers: await identity({ claims }) })
    await request.get(`${NO_DATABASE_URL}/painel`, {
        headers: await identity({ claims: { email: visitor } }),
    })

    const log = () => readFile(SITE_LOG, "utf8")
    for (const line of [
        { event: "registration_not_saved", reason: "Error" },
        { event: "turnstile_refused", reason: "invalid-input-response" },
        { event: "config_missing", names: "TURNSTILE_SECRET_KEY" },
        { event: "identity_refused", reason: "ERR_JWT_EXPIRED" },
        { event: "unexpected_error", route: "panel", reason: "Error" },
    ])
        await expect.poll(log).toContain(JSON.stringify(line))

    const written = await log()
    for (const value of [
        visitor,
        "12345678909",
        "123.456.789-09",
        "34900000000",
        "1990-05-20",
        "20/05/1990",
        "38300000",
        "38300-000",
        ...[saved, lost, refused, unavailable, invalid].flatMap((data) =>
            Object.values(data)
        ),
    ])
        expect(written).not.toContain(value)
})
