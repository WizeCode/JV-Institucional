import type { Page } from "@playwright/test"
import { NO_DATABASE_URL, STAGING_URL } from "../../site/ports.mjs"
import { PANEL, requireLocalSite, signIn } from "../../support/panel"
import { candidate, fullName, type Candidate } from "../../support/registration"
import { expect, test } from "../../support/test"
import { blockTurnstile, forgeTurnstile } from "../../support/turnstile"

const LABELS = {
    firstName: "Nome",
    lastName: "Sobrenome",
    birthDate: "Data de nascimento",
    cpf: "CPF",
    address: "Endereço",
    zipCode: "CEP",
    city: "Cidade",
    email: "E-mail",
    phone: "Telefone",
    instagram: "Instagram",
    about: "Conte-nos um pouco mais sobre você!",
} satisfies Partial<Record<keyof Candidate, string>>
type TextName = keyof typeof LABELS

const QUESTIONS = {
    hasCreditRestriction: {
        name: /restrição em órgãos de proteção de crédito/,
        answers: { yes: "Sim", no: "Não" },
    },
    hasDriversLicense: {
        name: /Possui CNH/,
        answers: { yes: "Sim, sou habilitado", no: "Não sou habilitado" },
    },
}
type Question = keyof typeof QUESTIONS

const field = (page: Page, name: TextName) =>
    page.getByRole("textbox", { name: LABELS[name], exact: true })
const question = (page: Page, name: Question) =>
    page.getByRole("radiogroup", { name: QUESTIONS[name].name })
const answer = (page: Page, name: Question, value: "yes" | "no") =>
    question(page, name).getByRole("radio", {
        name: QUESTIONS[name].answers[value],
        exact: true,
    })
const consent = (page: Page) =>
    page.getByRole("checkbox", { name: /^Li e estou de acordo/ })
const submit = (page: Page) => page.getByRole("button", { name: "Enviar" })
const success = (page: Page) =>
    page.getByRole("heading", { name: "Cadastro enviado!" })
const names = Object.keys(LABELS) as TextName[]
const required = names.filter((name) => name !== "about")
const questions = Object.keys(QUESTIONS) as Question[]

async function fill(page: Page, data: Candidate) {
    for (const name of names) await field(page, name).fill(data[name])
    for (const name of questions) await answer(page, name, data[name]).check()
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
    let release = () => {}
    const held = new Promise<void>((done) => (release = done))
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
    release()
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
    for (const name of questions)
        await expect(answer(page, name, data[name])).toBeChecked()
    await expect(consent(page)).toBeChecked()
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
    for (const name of required)
        await expect(field(page, name)).toHaveAccessibleDescription(
            "Preencha este campo."
        )
    for (const name of questions)
        await expect(question(page, name)).toHaveAccessibleDescription(
            /Escolha uma das opções\./
        )
    await expect(field(page, "about")).toHaveAccessibleDescription("")
    await expect(consent(page)).toHaveAccessibleDescription(
        "Para enviar, é preciso estar de acordo com a Política."
    )
    await expect(field(page, "firstName")).toBeFocused()
    expect(requests).toBe(0)
})

test("aponta data, CPF, CEP, e-mail e telefone inválidos no próprio campo", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, {
        ...candidate(),
        birthDate: "31/02/1990",
        zipCode: "3830",
        cpf: "123.456.789-00",
        email: "candidata@",
        phone: "90000-0000",
    })
    await submit(page).click()
    await expect(field(page, "birthDate")).toHaveAccessibleDescription(
        /data não é válida/
    )
    await expect(field(page, "zipCode")).toHaveAccessibleDescription(
        /CEP não é válido/
    )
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

for (const { name, typed, shown } of [
    { name: "birthDate", typed: "20051990", shown: "20/05/1990" },
    { name: "cpf", typed: "12345678909", shown: "123.456.789-09" },
    { name: "zipCode", typed: "38300000", shown: "38300-000" },
    { name: "phone", typed: "34900000000", shown: "(34) 90000-0000" },
    { name: "phone", typed: "3430000000", shown: "(34) 3000-0000" },
    { name: "phone", typed: "+351 900 000 000", shown: "+351 900 000 000" },
] as const)
    test(`formata ${LABELS[name]} durante a digitação: ${shown}`, async ({
        page,
    }) => {
        await page.goto(`${STAGING_URL}/formulario`)
        await expect(submit(page)).toBeEnabled()
        await field(page, name).pressSequentially(typed)
        await expect(field(page, name)).toHaveValue(shown)
    })

test("a formatação não atrapalha apagar nem corrigir no meio", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    await expect(submit(page)).toBeEnabled()
    const cpf = field(page, "cpf")
    await cpf.pressSequentially("1234")
    await expect(cpf).toHaveValue("123.4")
    await cpf.press("Backspace")
    await cpf.press("Backspace")
    await expect(cpf).toHaveValue("12")
    await cpf.fill("")
    await cpf.pressSequentially("12945678909")
    // Takes the wrong 9 out and types the 3 in its place.
    for (let step = 0; step < 11; step++) await cpf.press("ArrowLeft")
    await cpf.press("Backspace")
    await cpf.press("3")
    await expect(cpf).toHaveValue("123.456.789-09")
})

test("explica por que pergunta sobre restrição de crédito", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    await expect(
        question(page, "hasCreditRestriction")
    ).toHaveAccessibleDescription(/consignação.*SPC\/Serasa/)
})

test("a confirmação abre o WhatsApp da JadeVine com a mensagem pronta", async ({
    page,
}) => {
    const data = candidate()
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, { ...data, firstName: "  Maria & Ana " })
    await submit(page).click()
    const button = page.getByRole("link", { name: "Avisar no WhatsApp" })
    await expect(button).toHaveAttribute("target", "_blank")
    const href = new URL((await button.getAttribute("href")) ?? "")
    expect(href.origin + href.pathname).toBe("https://wa.me/5534984345298")
    expect(href.searchParams.get("text")).toBe(
        "Olá, Jadevine!\nMeu nome é *Maria & Ana*, e acabei de realizar o meu cadastro para me tornar um(a) revendedor(a)! Após a análise do meu perfil, coloco-me à disposição para conversarmos sobre!\nAguardo um retorno. Obrigado(a)!"
    )
})

test("um clique duplo envia uma vez só", async ({ page }) => {
    let requests = 0
    page.on("request", (request) => {
        if (request.url().endsWith("/api/cadastro")) requests++
    })
    const data = candidate()
    await page.goto(`${STAGING_URL}/formulario`)
    await fill(page, data)
    await submit(page).dblclick()
    await expect(success(page)).toBeVisible()
    expect(requests).toBe(1)
    await signIn(page)
    await page.goto(PANEL)
    await expect(page.getByRole("cell", { name: fullName(data) })).toHaveCount(
        1
    )
})

test("o que foi respondido antes de o JavaScript carregar continua lá", async ({
    page,
}) => {
    let release = () => {}
    const held = new Promise<void>((done) => (release = done))
    await page.route("**/*.js", async (route) => {
        if (route.request().url().startsWith(STAGING_URL)) await held
        await route.fallback()
    })
    const data = candidate()
    await page.goto(`${STAGING_URL}/formulario`, { waitUntil: "commit" })
    await field(page, "firstName").fill(data.firstName)
    await answer(page, "hasCreditRestriction", "no").check()
    await answer(page, "hasDriversLicense", "no").check()
    await consent(page).check()
    release()
    await expect(submit(page)).toBeEnabled()
    await expect(field(page, "firstName")).toHaveValue(data.firstName)
    for (const name of questions)
        await expect(answer(page, name, "no")).toBeChecked()
    await expect(consent(page)).toBeChecked()
})

for (const { typed, shown } of [
    { typed: "1/2/1990", shown: "01/02/1990" },
    { typed: "20/5/1990", shown: "20/05/1990" },
    { typed: "20/05/1990", shown: "20/05/1990" },
])
    test(`aceita a data escrita com barras: ${typed}`, async ({ page }) => {
        await page.goto(`${STAGING_URL}/formulario`)
        await expect(submit(page)).toBeEnabled()
        const date = field(page, "birthDate")
        await date.pressSequentially(typed)
        await expect(date).toHaveValue(shown)
        // Pasted, all at once.
        await date.fill(typed)
        await expect(date).toHaveValue(shown)
    })

test("corrigir o dia no meio da data não embaralha o resto", async ({
    page,
}) => {
    await page.goto(`${STAGING_URL}/formulario`)
    await expect(submit(page)).toBeEnabled()
    const date = field(page, "birthDate")
    await date.pressSequentially("12051990")
    // After the 2 of the day.
    for (let step = 0; step < 8; step++) await date.press("ArrowLeft")
    await date.press("Backspace")
    await date.press("3")
    await expect(date).toHaveValue("13/05/1990")
})
