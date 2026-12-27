import type { Page } from "@playwright/test"
import { between, measureAfterClick } from "../../support/motion"
import { expect, test } from "../../support/test"

const WIDTH = 390
test.use({
    viewport: { width: WIDTH, height: 844 },
    hasTouch: true,
    isMobile: true,
})

const MENU = "#mobile-menu"
const QUESTION = "#faq li:first-child"

const opener = (page: Page) => page.getByRole("button", { name: "Abrir menu" })
const closer = (page: Page) => page.getByRole("button", { name: "Fechar menu" })
const question = (page: Page) => page.locator(`${QUESTION} summary`)

const height = (page: Page) =>
    page
        .locator(QUESTION)
        .evaluate((item) => item.getBoundingClientRect().height)

test("o menu desliza da direita ao abrir e volta ao fechar", async ({
    page,
}) => {
    await page.goto("/")
    const opening = await measureAfterClick(opener(page), MENU, "left")
    const open = opening.at(-1)!
    expect(open).toBeLessThan(WIDTH / 2)
    expect(between(opening, open, WIDTH).length).toBeGreaterThan(2)

    const closing = await measureAfterClick(closer(page), MENU, "left")
    expect(between(closing, open, WIDTH).length).toBeGreaterThan(2)
    expect(closing.at(-1)).toBeNull()
})

test("a resposta desliza ao abrir e ao fechar", async ({ page }) => {
    await page.goto("/")
    const closed = await height(page)
    const opening = await measureAfterClick(question(page), QUESTION, "height")
    const open = opening.at(-1)!
    expect(open).toBeGreaterThan(closed + 20)
    expect(between(opening, closed, open).length).toBeGreaterThan(2)

    const closing = await measureAfterClick(question(page), QUESTION, "height")
    expect(between(closing, closed, open).length).toBeGreaterThan(2)
    expect(closing.at(-1)).toBeCloseTo(closed, 0)
})

test.describe("para quem pede menos movimento", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } })

    test("o menu e a resposta abrem e fecham de uma vez", async ({ page }) => {
        await page.goto("/")
        const opening = await measureAfterClick(opener(page), MENU, "left")
        const open = opening.at(-1)!
        expect(open).toBeLessThan(WIDTH / 2)
        expect(between(opening, open, WIDTH)).toEqual([])
        const closing = await measureAfterClick(closer(page), MENU, "left")
        expect(between(closing, open, WIDTH)).toEqual([])
        expect(closing.at(-1)).toBeNull()

        const closed = await height(page)
        const answer = await measureAfterClick(
            question(page),
            QUESTION,
            "height"
        )
        const full = answer.at(-1)!
        expect(full).toBeGreaterThan(closed + 20)
        expect(between(answer, closed, full)).toEqual([])
        const back = await measureAfterClick(question(page), QUESTION, "height")
        expect(between(back, closed, full)).toEqual([])
        expect(back.at(-1)).toBeCloseTo(closed, 0)
    })
})
