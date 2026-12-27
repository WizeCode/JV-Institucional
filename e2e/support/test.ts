import { test as base, expect } from "@playwright/test"
import { EMPTY_URL } from "../site/ports.mjs"
import { baseURL } from "./env"
import { acceptsSubmission } from "./submission-guard"
import { passTurnstile } from "./turnstile"

const readable = [new URL(baseURL).origin, EMPTY_URL]

/**
 * Every spec imports `test` from here. The browser only reaches the site under
 * test, so no run ever calls a third party, and Turnstile is simulated. A write
 * only leaves for the sites started by the suite.
 */
export const test = base.extend<{ isolation: void }>({
    isolation: [
        async ({ context }, provide) => {
            await context.route(
                (url) => url.protocol.startsWith("http"),
                (route) => {
                    const request = route.request()
                    const isRead = ["GET", "HEAD"].includes(request.method())
                    const isAllowed =
                        acceptsSubmission(request.url()) ||
                        (isRead &&
                            readable.includes(new URL(request.url()).origin))
                    return isAllowed ? route.fallback() : route.abort()
                }
            )
            await passTurnstile(context)
            await provide()
        },
        { auto: true },
    ],
})

export { expect }
