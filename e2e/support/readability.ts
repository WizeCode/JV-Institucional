import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { expect, test } from "./test"

/** The sizes every page is checked at. The phone is a narrow one. */
const SCREENS = [
    { screen: "computador", viewport: { width: 1440, height: 900 } },
    // Where the desktop header has the least room.
    { screen: "computador estreito", viewport: { width: 821, height: 900 } },
    { screen: "celular", viewport: { width: 360, height: 740 } },
]

/** At least 4.5:1 in common text and 3:1 in large text, as WCAG AA asks. */
export async function expectContrast(page: Page) {
    // A part that scrolls by itself, as in the Painel, hides text from the tool:
    // the page grows to show it whole.
    const setHeight = (height: string) =>
        page.evaluate((value) => {
            document.body.style.height = value
        }, height)
    await setHeight("auto")
    const { violations, incomplete, passes } = await new AxeBuilder({ page })
        .withRules("color-contrast")
        .analyze()
    await setHeight("")
    // What the tool could not measure is not approved either.
    const problems = [...violations, ...incomplete].flatMap(({ nodes }) =>
        nodes.map(({ target, any }) => `${target}: ${any[0]?.message}`)
    )
    expect(problems).toEqual([])
    expect(passes, "nenhum texto foi medido").toHaveLength(1)
}

export async function expectNoSideScroll(page: Page) {
    const { content, screen } = await page.evaluate(() => ({
        content: document.documentElement.scrollWidth,
        screen: document.documentElement.clientWidth,
    }))
    expect(content).toBeLessThanOrEqual(screen)
}

/** Contrast and side scroll of the page at every size. */
export function checkReadability(path: string) {
    for (const { screen, viewport } of SCREENS)
        test.describe(`no ${screen}`, () => {
            // Everything in place: what waits to come into view cannot be measured.
            test.use({ viewport, contextOptions: { reducedMotion: "reduce" } })

            test(`${path} tem contraste e não rola para o lado`, async ({
                page,
            }) => {
                await page.goto(path)
                await expectContrast(page)
                await expectNoSideScroll(page)
            })
        })
}
