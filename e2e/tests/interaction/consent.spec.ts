import type { Locator, Page } from "@playwright/test"
import { STAGING_URL } from "../../site/ports.mjs"
import { baseURL, stagingURL } from "../../support/env"
import { PRODUCTION, visitProduction } from "../../support/meta-pixel"
import { PANEL, signIn } from "../../support/panel"
import { candidate } from "../../support/registration"
import { expect, test as base } from "../../support/test"

// Cookie notice, Meta Pixel and the Lead event (#14).

const PAGE = "/politica-de-privacidade"
const SCRIPT = "https://connect.facebook.net/en_US/fbevents.js"
const PIXEL = "1513278866562703"
const loaded = [
    ["set", "autoConfig", false, PIXEL],
    ["init", PIXEL],
    ["track", "PageView"],
]
const lead = ["track", "Lead"]

const test = base.extend<{
    meta: Awaited<ReturnType<typeof visitProduction>>
}>({
    meta: async ({ context }, provide) => {
        await provide(await visitProduction(context))
        // A page may still be loading when the test ends.
        await context.unrouteAll({ behavior: "ignoreErrors" })
    },
})

// What the test does not answer fails here instead of reaching the real site or
// Meta: the browser may open connections that interception does not see.
test.use({ proxy: { server: "http://127.0.0.1:9", bypass: "127.0.0.1" } })
test.skip(!stagingURL, "só com o site local da suíte")

const notice = (page: Page) =>
    page.getByRole("region", { name: "Valorizamos sua Privacidade" })
const accept = (page: Page) =>
    notice(page).getByRole("button", { name: "Aceitar" })
const refuse = (page: Page) =>
    notice(page).getByRole("button", { name: "Negar" })
const manage = (page: Page) =>
    page.getByRole("contentinfo").getByRole("button", {
        name: "Gerenciar cookies",
    })

async function fillForm(page: Page) {
    const data = candidate()
    for (const [name, value] of [
        ["Nome", data.firstName],
        ["Sobrenome", data.lastName],
        ["Data de nascimento", data.birthDate],
        ["CPF", data.cpf],
        ["Endereço", data.address],
        ["CEP", data.zipCode],
        ["Cidade", data.city],
        ["E-mail", data.email],
        ["Telefone", data.phone],
        ["Instagram", data.instagram],
    ])
        await page.getByRole("textbox", { name, exact: true }).fill(value)
    await page.getByRole("radio", { name: "Não", exact: true }).check()
    await page.getByRole("radio", { name: "Sim, sou habilitado" }).check()
    await page.getByRole("checkbox", { name: /^Li e estou/ }).check()
}
const send = (page: Page) =>
    page.getByRole("button", { name: "Enviar" }).click()
const success = (page: Page) =>
    page.getByRole("heading", { name: "Cadastro enviado!" })

test("antes do aceite e depois da recusa, nada da Meta é pedido", async ({
    page,
    context,
    meta,
}) => {
    await page.goto(PRODUCTION + PAGE)
    await expect(notice(page)).toBeVisible()
    await page.waitForLoadState("networkidle")
    expect(meta.requests).toEqual([])

    await refuse(page).click()
    await expect(notice(page)).toBeHidden()
    await page.goto(`${PRODUCTION}/formulario`)
    await fillForm(page)
    await send(page)
    await expect(success(page)).toBeVisible()
    await expect(notice(page)).toBeHidden()
    expect(meta.requests).toEqual([])
    expect(meta.calls).toEqual([])
    expect((await context.cookies()).map(({ name }) => name)).toEqual([
        "consentimento",
    ])
})

test("aceitar carrega o Pixel de hoje, sem GTM, também nas próximas páginas", async ({
    page,
    meta,
}) => {
    const scripts: string[] = []
    page.on("request", (request) => {
        if (request.url().includes("googletagmanager"))
            scripts.push(request.url())
    })
    await page.goto(PRODUCTION + PAGE)
    await accept(page).click()
    await expect.poll(() => meta.calls).toEqual(loaded)
    expect(meta.requests).toEqual([SCRIPT])

    await page.goto(`${PRODUCTION}/colecao`)
    await expect.poll(() => meta.calls).toEqual([...loaded, ...loaded])
    await expect(notice(page)).toBeHidden()
    expect(scripts).toEqual([])
})

test("o rodapé reabre a escolha, e retirar o aceite vale dali em diante", async ({
    page,
    context,
    meta,
}) => {
    await page.goto(PRODUCTION + PAGE)
    await accept(page).click()
    await expect.poll(() => meta.calls).toEqual(loaded)
    await context.addCookies(
        ["_fbp", "_fbc"].map((name) => ({
            name,
            value: "1",
            domain: ".jadevine.com.br",
            path: "/",
        }))
    )

    await manage(page).click()
    await expect(notice(page)).toBeFocused()
    const reload = page.waitForEvent("load")
    await refuse(page).click()
    await reload
    await page.waitForLoadState("networkidle")
    expect(meta.requests).toEqual([SCRIPT])
    expect(meta.calls).toEqual(loaded)
    expect((await context.cookies()).map(({ name }) => name)).toEqual([
        "consentimento",
    ])
    expect(await page.evaluate(() => "fbq" in window)).toBe(false)
})

test("Lead sai uma vez, depois da gravação, sem dado da Candidata", async ({
    page,
    meta,
}) => {
    await page.goto(`${PRODUCTION}/formulario`)
    await accept(page).click()
    let release = () => {}
    const held = new Promise<void>((done) => (release = done))
    await page.route("**/api/cadastro", async (route) => {
        await held
        await route.fallback()
    })
    await fillForm(page)
    await send(page)
    await expect(page.getByRole("button", { name: /Enviando/ })).toBeDisabled()
    expect(meta.calls).toEqual(loaded)

    release()
    await expect(success(page)).toBeVisible()
    await expect.poll(() => meta.calls).toEqual([...loaded, lead])
    // Exactly these calls and this request: nothing typed goes along.
    await page.waitForLoadState("networkidle")
    expect(meta.calls).toEqual([...loaded, lead])
    expect(meta.requests).toEqual([SCRIPT])
})

test("sem gravação confirmada não há Lead", async ({ page, meta }) => {
    await page.goto(`${PRODUCTION}/formulario`)
    await accept(page).click()
    await page.route("**/api/cadastro", (route) =>
        route.fulfill({ status: 500, json: {} })
    )
    await fillForm(page)
    await send(page)
    await expect(page.getByRole("main").getByRole("alert")).toBeVisible()
    expect(meta.calls).toEqual(loaded)
})

test("aceite retirado em outra aba impede o Lead", async ({
    page,
    context,
    meta,
}) => {
    await page.goto(`${PRODUCTION}/formulario`)
    await accept(page).click()
    await fillForm(page)
    const other = await context.newPage()
    await other.goto(PRODUCTION + PAGE)
    await manage(other).click()
    const reload = other.waitForEvent("load")
    await refuse(other).click()
    await reload
    await other.close()

    await send(page)
    await expect(success(page)).toBeVisible()
    expect(meta.calls).not.toContainEqual(lead)
})

test("aceite dado em outra aba vale para o Lead desta", async ({
    page,
    context,
    meta,
}) => {
    await page.goto(`${PRODUCTION}/formulario`)
    await fillForm(page)
    const other = await context.newPage()
    await other.goto(PRODUCTION + PAGE)
    await accept(other).click()
    await other.close()

    meta.calls.length = 0
    await send(page)
    await expect(success(page)).toBeVisible()
    await expect.poll(() => meta.calls).toEqual([...loaded, lead])
})

test("o Painel não tem aviso nem Pixel, mesmo com aceite", async ({
    page,
    meta,
}) => {
    await page.goto(STAGING_URL + PAGE)
    await accept(page).click()
    await signIn(page)
    await page.goto(PANEL)
    await expect(page.getByRole("main")).toBeVisible()
    await expect(notice(page)).toHaveCount(0)
    await expect(
        page.getByRole("button", { name: "Gerenciar cookies" })
    ).toHaveCount(0)
    expect(meta.requests).toEqual([])
})

test("fora do endereço de produção o Pixel não carrega", async ({
    page,
    meta,
}) => {
    for (const site of [baseURL, STAGING_URL]) {
        await page.goto(site + "/formulario")
        if (await notice(page).isVisible()) await accept(page).click()
        await page.reload()
        await page.waitForLoadState("networkidle")
        await expect(notice(page)).toBeHidden()
    }
    expect(meta.requests).toEqual([])
})

test("o aviso funciona só com o teclado, sem prender o foco", async ({
    page,
}) => {
    await page.goto(PAGE)
    await expect(notice(page)).toBeVisible()
    await page.keyboard.press("Tab")
    await page.keyboard.press("Tab")
    await expect(accept(page)).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(refuse(page)).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(
        page.getByRole("banner").getByRole("link", { name: "JadeVine, início" })
    ).toBeFocused()

    // Without a choice, Escape does not make the notice go away.
    await page.keyboard.press("Shift+Tab")
    await page.keyboard.press("Escape")
    await expect(refuse(page)).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(notice(page)).toBeHidden()

    await manage(page).focus()
    await page.keyboard.press("Enter")
    await expect(notice(page)).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(notice(page)).toBeHidden()
    await expect(manage(page)).toBeFocused()
})

/** Nothing of the notice lies over the element, once it is on the screen. */
async function expectUncovered(element: Locator) {
    await element.scrollIntoViewIfNeeded()
    expect(
        await element.evaluate((target) => {
            const { left, top, width, height } = target.getBoundingClientRect()
            const hit = document.elementFromPoint(
                left + width / 2,
                top + height / 2
            )
            return target.contains(hit)
        })
    ).toBe(true)
}

for (const viewport of [
    { width: 360, height: 640 },
    { width: 390, height: 844 },
]) {
    test.describe(`aviso no celular ${viewport.width}x${viewport.height}`, () => {
        test.use({ viewport })

        test("não esconde os botões principais", async ({ page }) => {
            await page.goto("/")
            await expect(notice(page)).toBeVisible()
            await expect(accept(page)).toBeInViewport({ ratio: 1 })
            await expect(refuse(page)).toBeInViewport({ ratio: 1 })
            const main = page.getByRole("main")
            // Already on the first screen, before any scrolling.
            const call = main
                .getByRole("link", { name: /revender|cadastr/i })
                .first()
            const top = (await notice(page).boundingBox())!.y
            const box = (await call.boundingBox())!
            expect(box.y + box.height).toBeLessThanOrEqual(top)
            await page.goto("/formulario")
            await expectUncovered(page.getByRole("button", { name: "Enviar" }))
            // The end of the page can still be reached.
            await expectUncovered(manage(page))
        })
    })
}
