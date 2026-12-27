import { test as base, expect } from "@playwright/test"
import { baseURL } from "./env"

const siteOrigin = new URL(baseURL).origin

/**
 * Every spec imports `test` from here. The browser only reaches the site under
 * test, so no run ever calls a third party, and it only reads: a write to the
 * site is cut at the network.
 */
export const test = base.extend<{ isolation: void }>({
    isolation: [
        async ({ context }, provide) => {
            await context.route(
                (url) => url.protocol.startsWith("http"),
                (route) => {
                    const request = route.request()
                    const isAllowed =
                        new URL(request.url()).origin === siteOrigin &&
                        ["GET", "HEAD"].includes(request.method())
                    return isAllowed ? route.fallback() : route.abort()
                }
            )
            await provide()
        },
        { auto: true },
    ],
})

export { expect }
