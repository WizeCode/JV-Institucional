import type { Page } from "@playwright/test"
import { baseURL } from "../../support/env"
import { expectContrast } from "../../support/readability"
import { waitForMotion } from "../../support/motion"
import { expect, test } from "../../support/test"
import { expectReferenceText } from "../../support/text"

// The same header and footer are on every page.

const PAGE = "/politica-de-privacidade"

const WHATSAPP = "https://wa.me/5534984345298?text=Ol%C3%A1%2C%20JadeVine!"

const menuLinks = [
    { name: "Como funciona", href: "/#como-funciona" },
    { name: "Coleção", href: "/colecao" },
    { name: "Dúvidas", href: "/#faq" },
    { name: "Contato", href: "/#contato" },
]
const formLink = { name: "Quero revender", href: "/formulario" }

const header = (page: Page) => page.getByRole("banner")
const footer = (page: Page) => page.getByRole("contentinfo")

test("fontes, imagens e o resto vêm do próprio site", async ({ page }) => {
    const requests: { url: URL; type: string }[] = []
    page.on("request", (request) =>
        requests.push({
            url: new URL(request.url()),
            type: request.resourceType(),
        })
    )
    await page.goto(PAGE)
    await footer(page).scrollIntoViewIfNeeded()
    await page.waitForLoadState("networkidle")
    expect(new Set(requests.map(({ url }) => url.origin))).toEqual(
        new Set([new URL(baseURL).origin])
    )
    expect(requests.map(({ type }) => type)).toContain("font")
    expect(requests.map(({ type }) => type)).toContain("image")
    const font = await page.evaluate(
        () =>
            [...document.fonts].find(({ status }) => status === "loaded")
                ?.family
    )
    expect(font).toContain("Gabarito")
})

for (const path of ["/", PAGE, "/endereco-que-nao-existe"])
    test(`todo WhatsApp e telefone de ${path} é o número atual`, async ({
        page,
    }) => {
        await page.goto(path)
        const links = await page
            .locator('a[href*="wa.me"], a[href*="whatsapp"], a[href^="tel:"]')
            .evaluateAll((all) => all.map((link) => link.getAttribute("href")))
        expect(links.length).toBeGreaterThan(0)
        for (const link of links)
            expect(link).toMatch(/^(https:\/\/wa\.me\/|tel:\+)5534984345298\b/)

        const text = await page.locator("body").innerText()
        const phones = text.match(
            /(\+?55\s*)?(\(?\d{2}\)?\s*)?\b9?\s?\d{4}[\s.-]?\d{4}\b/g
        )
        expect(new Set(phones)).toEqual(new Set(["34 98434-5298"]))
    })

test.describe("cabeçalho no computador", () => {
    test("tem os textos e os destinos da versão aprovada", async ({ page }) => {
        await page.goto(PAGE)
        await expectReferenceText(header(page), "header")
        await expect(
            header(page).getByRole("link", { name: "JadeVine, início" })
        ).toHaveAttribute("href", "/")
        for (const { name, href } of [...menuLinks, formLink])
            await expect(
                header(page).getByRole("link", { name, exact: true })
            ).toHaveAttribute("href", href)
    })

    test("todos os links recebem o foco do teclado, na ordem", async ({
        page,
    }) => {
        await page.goto(PAGE)
        await header(page)
            .getByRole("link", { name: "JadeVine, início" })
            .focus()
        for (const { name } of [...menuLinks, formLink]) {
            await page.keyboard.press("Tab")
            const link = header(page).getByRole("link", { name, exact: true })
            await expect(link).toBeFocused()
            await expect(link).toHaveCSS("outline-style", "solid")
        }
    })
})

test("o teclado pula o menu e vai direto ao conteúdo", async ({ page }) => {
    await page.goto(PAGE)
    await page.keyboard.press("Tab")
    const skip = page.getByRole("link", { name: "Pular para o conteúdo" })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("main")).toBeFocused()
})

test.describe("menu no celular", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
    })

    const menu = (page: Page) => page.getByRole("dialog", { name: "Menu" })
    const opener = (page: Page) =>
        header(page).getByRole("button", { name: "Abrir menu" })
    const closer = (page: Page) =>
        menu(page).getByRole("button", { name: "Fechar menu" })
    const link = (page: Page, name: string) =>
        menu(page).getByRole("link", { name, exact: true })

    test("abre, mostra todos os destinos e fecha", async ({ page }) => {
        await page.goto(PAGE)
        await expect(menu(page)).toBeHidden()
        await opener(page).tap()
        for (const { name, href } of [...menuLinks, formLink]) {
            await expect(link(page, name)).toBeInViewport()
            await expect(link(page, name)).toHaveAttribute("href", href)
        }
        await waitForMotion(menu(page))
        await expectContrast(page)

        await closer(page).tap()
        await expect(menu(page)).toBeHidden()

        await opener(page).tap()
        await expect(menu(page)).toBeVisible()
        await page.touchscreen.tap(10, 700)
        await expect(menu(page)).toBeHidden()
    })

    test("leva a uma parte da mesma página e não fica aberto", async ({
        page,
    }) => {
        await page.goto("/")
        await opener(page).tap()
        await link(page, "Contato").tap()
        await expect(page).toHaveURL("/#contato")
        await expect(menu(page)).toBeHidden()
    })

    test("funciona só com o teclado", async ({ page }) => {
        await page.goto(PAGE)
        await opener(page).focus()
        await page.keyboard.press("Enter")
        await expect(menu(page)).toBeVisible()

        await page.keyboard.press("Tab")
        await expect(closer(page)).toBeFocused()
        for (const { name } of [...menuLinks, formLink]) {
            await page.keyboard.press("Tab")
            await expect(link(page, name)).toBeFocused()
        }

        // Past the last link, the menu does not stay over the page.
        await page.keyboard.press("Tab")
        await expect(menu(page)).toBeHidden()

        await opener(page).focus()
        await page.keyboard.press("Enter")
        await page.keyboard.press("Tab")
        await page.keyboard.press("Escape")
        await expect(menu(page)).toBeHidden()
        await expect(opener(page)).toBeFocused()

        await page.keyboard.press("Enter")
        await page.keyboard.press("Tab")
        await page.keyboard.press("Enter")
        await expect(menu(page)).toBeHidden()
        await expect(opener(page)).toBeFocused()
    })

    test.describe("sem JavaScript", () => {
        test.use({ javaScriptEnabled: false })

        test("abre do mesmo jeito", async ({ page }) => {
            await page.goto(PAGE)
            await opener(page).tap()
            await expect(link(page, "Contato")).toBeVisible()
        })
    })
})

test.describe("rodapé", () => {
    test("tem os textos e os destinos da versão aprovada", async ({ page }) => {
        await page.goto(PAGE)
        await expectReferenceText(footer(page), "footer", [
            {
                reason: "O ano do rodapé acompanha o calendário, sem depender de um novo build.",
                before: "© 2026 ",
                after: `© ${new Date().getFullYear()} `,
            },
            {
                reason: "O site pede consentimento e o rodapé reabre a escolha (#14).",
                before: "Política de Privacidade.",
                after: "Política de Privacidade.\nGerenciar cookies",
            },
            {
                reason: "O rodapé leva às páginas novas, que não estão no menu (pedido do Pedro).",
                before: "Ituiutaba (MG)\n",
                after: "Ituiutaba (MG)\nComo revender semijoias\nShowroom e cidades atendidas\nSemijoia ou bijuteria\n",
            },
        ])
        for (const { name, href } of [
            { name: "WhatsApp 34 98434-5298", href: WHATSAPP },
            {
                name: "Instagram @jadevinesemijoia",
                href: "https://www.instagram.com/jadevinesemijoia/",
            },
            {
                name: "Av. Minas Gerais, 1017, Ituiutaba (MG)",
                href: "https://www.google.com/maps/search/?api=1&query=JadeVine%20Semijoias%2C%20Av.%20Minas%20Gerais%2C%201017%2C%20Ituiutaba%20(MG)",
            },
            { name: "WizeCode", href: "https://www.instagram.com/wize.code/" },
            { name: "Política de Privacidade", href: PAGE },
            { name: "Como revender semijoias", href: "/revender-semijoias" },
            { name: "Showroom e cidades atendidas", href: "/showroom" },
            { name: "Semijoia ou bijuteria", href: "/semijoia-ou-bijuteria" },
        ])
            await expect(
                footer(page).getByRole("link", { name, exact: true })
            ).toHaveAttribute("href", href)
    })

    test("todos os links recebem o foco do teclado", async ({ page }) => {
        await page.goto(PAGE)
        const links = footer(page).getByRole("link")
        const total = await links.count()
        expect(total).toBeGreaterThan(0)
        await links.first().focus()
        for (let index = 1; index < total; index++) {
            await page.keyboard.press("Tab")
            await expect(links.nth(index)).toBeFocused()
        }
    })
})
