import type { Page } from "@playwright/test"
import { expect, test } from "../../support/test"

const question = (page: Page) =>
    page.locator("#faq summary", { hasText: "As peças possuem garantia?" })
const answer = (page: Page) => page.getByText("um ano de garantia")

test("a pergunta abre e fecha pelo teclado", async ({ page }) => {
    await page.goto("/")
    await expect(answer(page)).toBeHidden()
    await question(page).focus()
    await page.keyboard.press("Enter")
    await expect(answer(page)).toBeVisible()
    await page.keyboard.press("Space")
    await expect(answer(page)).toBeHidden()
})

test.describe("no celular, sem JavaScript", () => {
    test.use({
        viewport: { width: 360, height: 740 },
        hasTouch: true,
        isMobile: true,
        javaScriptEnabled: false,
    })

    test("a pergunta abre e fecha por toque", async ({ page }) => {
        await page.goto("/")
        await question(page).tap()
        await expect(answer(page)).toBeVisible()
        await question(page).tap()
        await expect(answer(page)).toBeHidden()
    })
})
