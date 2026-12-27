import type { Locator, Page } from "@playwright/test"
import { expectContrast } from "../../support/readability"
import { expect, test } from "../../support/test"

/** The cookie notice lies over the bottom of the screen until answered. */
const answerNotice = (page: Page) =>
    page.getByRole("button", { name: "Negar" }).click()

const photo = (page: Page) =>
    page.getByRole("img", { name: "Colar e anel com pedra verde" })
const opener = (page: Page) =>
    page.getByRole("button", { name: "Abrir a maleta" })
const closer = (page: Page) =>
    page.getByRole("button", { name: "Fechar a maleta" })

/** What the visitor would touch at the middle of the element is the element. */
const isOnTop = (element: Locator) =>
    element.evaluate((target) => {
        const { x, y, width, height } = target.getBoundingClientRect()
        const top = document.elementFromPoint(x + width / 2, y + height / 2)
        return target.contains(top)
    })

/** The lid covers the pieces when closed. */
const expectOpen = (page: Page) =>
    expect.poll(() => isOnTop(photo(page)), { timeout: 5_000 }).toBe(true)
const expectClosed = (page: Page) =>
    expect.poll(() => isOnTop(photo(page)), { timeout: 5_000 }).toBe(false)

test("fecha e abre pelo botão, com o texto do estado", async ({ page }) => {
    await page.goto("/")
    await expectOpen(page)
    await closer(page).click()
    await expect(opener(page)).toBeVisible()
    await expectClosed(page)
    await opener(page).click()
    await expect(closer(page)).toBeVisible()
    await expectOpen(page)
})

test("fecha e abre pelo teclado", async ({ page }) => {
    await page.goto("/")
    await expectOpen(page)
    await page
        .getByRole("main")
        .getByRole("link", { name: "Ver a coleção", exact: true })
        .focus()
    await page.keyboard.press("Tab")
    await expect(closer(page)).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(opener(page)).toBeFocused()
    await expectClosed(page)
    await page.keyboard.press("Space")
    await expect(closer(page)).toBeFocused()
    await expectOpen(page)
})

test.describe("no celular", () => {
    // The case starts below the fold.
    test.use({
        viewport: { width: 360, height: 560 },
        hasTouch: true,
        isMobile: true,
    })

    test("começa fechada e se abre uma vez, ao aparecer", async ({ page }) => {
        await page.goto("/")
        await answerNotice(page)
        await page.waitForTimeout(3_000)
        await expect(opener(page)).toBeAttached()

        await opener(page).scrollIntoViewIfNeeded()
        await expect(closer(page)).toBeVisible()
        await expectOpen(page)

        await closer(page).tap()
        await expectClosed(page)
        await page.evaluate(() => scrollTo(0, document.body.scrollHeight))
        await page.evaluate(() => scrollTo(0, 0))
        await opener(page).scrollIntoViewIfNeeded()
        await page.waitForTimeout(3_000)
        await expect(opener(page)).toBeVisible()
        await expectClosed(page)
    })
})

for (const width of [320, 360, 430, 768, 821])
    test(`não cobre os botões em ${width} px, nem durante a abertura`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 1400 })
        await page.goto("/")
        await answerNotice(page)
        const main = page.getByRole("main")
        const links = [
            main.getByRole("link", { name: "Quero revender" }).first(),
            main.getByRole("link", { name: "Ver a coleção", exact: true }),
        ]
        // Longer than the opening.
        const end = Date.now() + 3_000
        while (Date.now() < end)
            for (const link of links) expect(await isOnTop(link)).toBe(true)
        await expectOpen(page)
        expect(await isOnTop(closer(page))).toBe(true)
        await closer(page).click()
        await expectClosed(page)
        expect(await isOnTop(opener(page))).toBe(true)
        await expectContrast(page)
    })

test.describe("com movimento reduzido", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } })

    test("já aparece aberta, e o botão funciona sem animação", async ({
        page,
    }) => {
        await page.goto("/")
        expect(await isOnTop(photo(page))).toBe(true)
        await closer(page).click()
        expect(await isOnTop(photo(page))).toBe(false)
        await opener(page).click()
        expect(await isOnTop(photo(page))).toBe(true)
    })
})

test.describe("sem JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("já aparece aberta, sem um botão que não funcionaria", async ({
        page,
    }) => {
        await page.goto("/")
        await photo(page).click({ trial: true })
        await expect(closer(page)).toBeHidden()
        await expect(opener(page)).toBeHidden()
    })
})
