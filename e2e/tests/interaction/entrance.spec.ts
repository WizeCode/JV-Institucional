import type { Locator, Page } from "@playwright/test"
import { expect, test } from "../../support/test"

const tiers = (page: Page) => page.locator("[data-tiers]")
const numbers = (page: Page) => page.locator("[data-numbers]")
const steps = (page: Page) => page.locator("[data-step]")

const RATES = ["20%", "30%", "40%"]
const NUMBERS = ["+5", "+70", "+7.000", "+1.000"]

/** Brings the element into view and reads it at each frame of the next 2.5 s. */
const watch = (element: Locator, value: string) =>
    element.evaluate(async (node, value) => {
        const texts: string[] = []
        const tops: number[] = []
        const target = node.querySelector(value)!
        const start = performance.now()
        node.scrollIntoView({ block: "center", behavior: "instant" })
        while (performance.now() - start < 2500) {
            await new Promise(requestAnimationFrame)
            texts.push(target.textContent)
            tops.push(
                target.getBoundingClientRect().top -
                    node.getBoundingClientRect().top
            )
        }
        return { texts: [...new Set(texts)], tops: [...new Set(tops)] }
    }, value)

const amount = (text: string) => Number(text.replace(/\D/g, ""))

for (const path of ["/", "/revender-semijoias"])
    test(`${path}: as barras sobem e as porcentagens contam`, async ({
        page,
    }) => {
        await page.goto(path)
        await expect(tiers(page)).toHaveAttribute("data-waiting")
        const { texts, tops } = await watch(tiers(page), "li:last-child strong")
        // The bar only goes up, and stops at its place.
        expect(tops.length).toBeGreaterThan(5)
        expect(tops.at(-1)).toBeCloseTo(Math.min(...tops), 1)
        const counted = texts.slice(texts.indexOf("0%"))
        expect(counted.length).toBeGreaterThan(5)
        expect(counted.map(amount)).toEqual(
            counted.map(amount).toSorted((a, b) => a - b)
        )
        await expect(tiers(page).locator("strong")).toHaveText(RATES)
        await expect(tiers(page)).not.toHaveAttribute("data-waiting")
    })

test("os números da Fernanda contam até o valor certo", async ({ page }) => {
    await page.goto("/")
    await expect(numbers(page)).toHaveAttribute("data-waiting")
    const { texts } = await watch(numbers(page), "div:nth-child(3) dd")
    expect(texts.length).toBeGreaterThan(5)
    for (const text of texts) expect(text).toMatch(/^\+\d{1,3}(\.\d{3})?$/)
    await expect(numbers(page).locator("dd")).toHaveText(NUMBERS)
})

test("cada passo aparece ao chegar na tela", async ({ page }) => {
    await page.goto("/")
    await expect(steps(page).last()).toHaveCSS("opacity", "0")
    for (const step of await steps(page).all()) {
        await step.scrollIntoViewIfNeeded()
        await expect(step).toHaveCSS("opacity", "1")
    }
})

test("o que já está na tela quando a página abre não some", async ({
    page,
}) => {
    await page.setViewportSize({ width: 1440, height: 6000 })
    await page.goto("/")
    await page.evaluate(
        () =>
            new Promise((done) =>
                requestAnimationFrame(() => requestAnimationFrame(done))
            )
    )
    await expect(page.locator("[data-waiting]")).toHaveCount(0)
    await expect(tiers(page).locator("strong")).toHaveText(RATES)
})

test("no papel, nada fica escondido", async ({ page }) => {
    await page.goto("/")
    await expect(tiers(page)).toHaveAttribute("data-waiting")
    await page.emulateMedia({ media: "print" })
    await expect(tiers(page)).toHaveCSS("opacity", "1")
})

test.describe("para quem pede menos movimento", () => {
    test.use({ contextOptions: { reducedMotion: "reduce" } })

    test("tudo aparece parado, no valor final", async ({ page }) => {
        await page.goto("/")
        const bars = await watch(tiers(page), "li:last-child strong")
        expect(bars.texts).toEqual(["40%"])
        expect(bars.tops).toHaveLength(1)
        const { texts } = await watch(numbers(page), "div:nth-child(3) dd")
        expect(texts).toEqual(["+7.000"])
        await expect(page.locator("[data-waiting]")).toHaveCount(0)
    })
})

test.describe("sem JavaScript", () => {
    test.use({ javaScriptEnabled: false })

    test("o gráfico e os números vêm prontos", async ({ page }) => {
        await page.goto("/")
        await expect(tiers(page)).toHaveCSS("opacity", "1")
        await expect(tiers(page).locator("strong")).toHaveText(RATES)
        await expect(numbers(page).locator("dd")).toHaveText(NUMBERS)
    })
})
