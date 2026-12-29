import type { Locator } from "@playwright/test"

/** Waits for what is moving in the element, its pseudo-elements included. */
export async function waitForMotion(element: Locator) {
    await element.evaluate((node) =>
        Promise.allSettled(
            node
                .getAnimations({ subtree: true })
                .map(({ finished }) => finished)
        )
    )
}

/**
 * Clicks the trigger and reads, at each frame of the next second, one side of
 * the element's box. An element that is not drawn reads as null.
 */
export function measureAfterClick(
    trigger: Locator,
    selector: string,
    side: "left" | "height"
): Promise<(number | null)[]> {
    return trigger.evaluate(
        async (button, { selector, side }) => {
            const element = document.querySelector(selector)!
            const values: (number | null)[] = []
            const start = performance.now()
            ;(button as HTMLElement).click()
            while (performance.now() - start < 1000) {
                await new Promise(requestAnimationFrame)
                values.push(
                    element.checkVisibility()
                        ? element.getBoundingClientRect()[side]
                        : null
                )
            }
            return values
        },
        { selector, side }
    )
}

/** The values strictly between two others: there are some only if it moved. */
export const between = (values: (number | null)[], a: number, b: number) =>
    values.filter(
        (value) =>
            value !== null &&
            value > Math.min(a, b) + 1 &&
            value < Math.max(a, b) - 1
    )
