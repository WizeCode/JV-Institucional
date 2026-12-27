import AxeBuilder from "@axe-core/playwright"
import type { Page } from "@playwright/test"
import { expect } from "./test"

/** The sizes every page is checked at. The phone is a narrow one. */
export const SCREENS = [
    { screen: "computador", viewport: { width: 1440, height: 900 } },
    { screen: "celular", viewport: { width: 360, height: 740 } },
]

/** At least 4.5:1 in common text and 3:1 in large text, as WCAG AA asks. */
export async function expectContrast(page: Page) {
    const { violations, incomplete, passes } = await new AxeBuilder({ page })
        .withRules("color-contrast")
        .analyze()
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
