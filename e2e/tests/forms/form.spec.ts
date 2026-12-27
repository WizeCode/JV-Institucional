import type { Page } from "@playwright/test"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { PANEL, requireLocalSite, signIn } from "../../support/panel"
import { candidate, fullName, type Candidate } from "../../support/registration"
import { expect, test } from "../../support/test"
import { blockTurnstile, forgeTurnstile } from "../../support/turnstile"

const LABELS: Record<keyof Candidate, string> = {
    firstName: "Nome",
    lastName: "Sobrenome",
    cpf: "CPF",
    city: "Cidade",
    email: "E-mail",
    phone: "Telefone",
}

const field = (page: Page, name: keyof Candidate) =>
    page.getByRole("textbox", { name: LABELS[name], exact: true })
const consent = (page: Page) =>
    page.getByRole("checkbox", { name: /^Li e estou de acordo/ })
const submit = (page: Page) => page.getByRole("button", { name: "Enviar" })
const success = (page: Page) =>
    page.getByRole("heading", { name: "Cadastro enviado!" })
const names = Object.keys(LABELS) as (keyof Candidate)[]

async function fill(page: Page, data: Candidate) {
    for (const name of names) await field(page, name).fill(data[name])
    await consent(page).check()
}

test.beforeEach(requireLocalSite)

test("a Candidata envia o formulário e o Cadastro chega ao Painel", async ({
    page,
}) => {
    const data = candidate()
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, data)
    await submit(page).click()
    await expect(success(page)).toBeVisible()
    await expect(success(page).locator("..")).toBeFocused()
    // Nothing of what was typed goes to the address.
    expect(page.url()).toBe(`${STAGING_URL}/formulario`)

    await signIn(page)
    await page.goto(PANEL)
    await expect(page.getByRole("cell", { name: fullName(data) })).toBeVisible()
})

test("o sucesso só aparece depois da resposta do servidor", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    let answer = () => {}
    const held = new Promise<void>((done) => (answer = done))
    await page.route("**/api/cadastro", async (route) => {
        await held
        await route.fallback()
    })
    await fill(page, candidate())
    await submit(page).click()
    await expect(
        page.getByRole("button", { name: "Enviando..." })
    ).toBeDisabled()
    await expect(success(page)).toBeHidden()
    answer()
    await expect(success(page)).toBeVisible()
})

test("se a gravação falha, avisa, oferece o WhatsApp e mantém o que foi digitado", async ({
    page,
}) => {
    const data = candidate()
    await page.goto(`${NO_DATABASE_URL}/formulario`)
    await fill(page, data)
    await submit(page).click()
    const alert = page.getByRole("alert")
    await expect(alert).toContainText("Não foi possível enviar")
    await expect(alert.getByRole("link", { name: /WhatsApp/ })).toHaveAttribute(
        "href",
        /^https:\/\/wa\.me\/5534984345298/
    )
    await expect(success(page)).toBeHidden()
    for (const name of names)
        await expect(field(page, name)).toHaveValue(data[name])
    // Another check has passed, so it can be sent again.
    await expect(submit(page)).toBeEnabled()
})

test("aponta cada campo que falta, sem enviar nada", async ({ page }) => {
    let requests = 0
    page.on("request", (request) => {
        if (request.url().endsWith("/api/cadastro")) requests++
    })
    await page.goto(`${STAGING_URL}/formulario`)
    await submit(page).click()
    for (const name of names)
        await expect(field(page, name)).toHaveAccessibleDescription(
            "Preencha este campo."
        )
    await expect(consent(page)).toHaveAccessibleDescription(
        "Para enviar, é preciso estar de acordo com a Política."
    )
    await expect(field(page, "firstName")).toBeFocused()
    expect(requests).toBe(0)
})

test("aponta CPF, e-mail e telefone inválidos no próprio campo", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, {
        ...candidate(),
        cpf: "123.456.789-00",
        email: "candidata@",
        phone: "90000-0000",
    })
    await submit(page).click()
    await expect(field(page, "cpf")).toHaveAccessibleDescription(
        /CPF não é válido/
    )
    await expect(field(page, "email")).toHaveAccessibleDescription(
        /e-mail não é válido/
    )
    await expect(field(page, "phone")).toHaveAccessibleDescription(
        /telefone não é válido/
    )
})

test("quando o servidor recusa a verificação de segurança, explica e mantém os dados", async ({
    page,
}) => {
    await forgeTurnstile(page)
    const data = candidate()
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, data)
    await submit(page).click()
    await expect(page.getByRole("alert")).toContainText(
        "Falha na verificação de segurança"
    )
    await expect(field(page, "firstName")).toHaveValue(data.firstName)
})

test("quando o Turnstile é bloqueado, explica e oferece o WhatsApp", async ({
    page,
}) => {
    await blockTurnstile(page)
    await page.clock.install()
    await page.goto(`${STAGING_URL}/formulario`)
    await expect(submit(page)).toBeDisabled()
    await page.waitForLoadState("networkidle")
    await page.clock.runFor(20_000)
    const alert = page.getByRole("alert")
    await expect(alert).toContainText("bloqueada")
    await expect(alert.getByRole("link", { name: /WhatsApp/ })).toBeVisible()
})
