import type { BrowserContext, Page } from "@playwright/test"

const TURNSTILE = "https://challenges.cloudflare.com"

/**
 * Puts a widget controlled by the suite in place of Cloudflare's. No test calls
 * the real one; the simulated server decides which tokens are valid.
 */
const replaceWidget = (target: BrowserContext | Page, onRender: string) =>
    target.route(`${TURNSTILE}/turnstile/v0/api.js*`, (route) => {
        const onload = new URL(route.request().url()).searchParams.get("onload")
        return route.fulfill({
            contentType: "text/javascript",
            body: `
                window.turnstile = {
                    render(container, options) {
                        ${onRender}
                        return "teste"
                    },
                    ready: (callback) => callback(),
                    execute() {}, remove() {}, reset() {},
                    getResponse: () => "teste",
                    isExpired: () => false,
                }
                window[${JSON.stringify(onload)}]?.()
            `,
        })
    })

/** Each widget passes at once, with a token the server accepts one time. */
export const passTurnstile = (target: BrowserContext | Page) =>
    replaceWidget(
        target,
        `setTimeout(() => options.callback("valid-" + crypto.randomUUID()))`
    )

/** The visitor passes in the browser, but the server refuses the token. */
export const forgeTurnstile = (page: Page) =>
    replaceWidget(page, `setTimeout(() => options.callback("refused"))`)

export const blockTurnstile = (page: Page) =>
    page.route(`${TURNSTILE}/**`, (route) => route.abort())
