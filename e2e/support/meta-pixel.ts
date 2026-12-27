import type { BrowserContext } from "@playwright/test"
import { baseURL } from "./env"

/** The address visitors use, the only one where the site loads the Pixel. */
export const PRODUCTION = "https://www.jadevine.com.br"

/** One call to `fbq`, as the page made it. */
type PixelCall = unknown[]

/** Takes the place of Meta's script: it only writes down what it is told. */
const FAKE_PIXEL = `
    const pixel = window.fbq
    pixel.callMethod = (...call) => window.recordPixelCall(call)
    pixel.queue.splice(0).forEach((call) => pixel.callMethod(...call))
`

/**
 * Shows the site at its real address, answered by the local one, with a fake
 * Pixel. Nothing leaves the machine, so no run sends an event to Meta.
 */
export async function visitProduction(context: BrowserContext) {
    const calls: PixelCall[] = []
    /** Everything the pages asked from Meta. */
    const requests: string[] = []

    await context.route(`${PRODUCTION}/**`, async (route) => {
        const request = route.request()
        const { pathname, search } = new URL(request.url())
        const headers = await request.allHeaders()
        // The route of the form only accepts its own address.
        if (headers.origin) headers.origin = new URL(baseURL).origin
        await route.fulfill({
            response: await route.fetch({
                url: baseURL + pathname + search,
                headers,
                maxRedirects: 0,
            }),
        })
    })
    await context.route(/facebook\.(net|com)/, (route) => {
        requests.push(route.request().url())
        return route.fulfill({
            contentType: "text/javascript",
            body: FAKE_PIXEL,
        })
    })
    // Kept outside the page, so that the calls survive a reload.
    await context.exposeFunction("recordPixelCall", (call: PixelCall) => {
        calls.push(call)
    })

    return { calls, requests }
}
