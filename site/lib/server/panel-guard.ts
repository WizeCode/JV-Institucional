import type { MiddlewareHandler } from "astro"
import { refusals } from "@/site/data/panel.data"
import { PANEL_SCRIPTS } from "@/site/lib/panel-scripts"
import { readPanelConfig } from "./config"
import { errorName, log } from "./log"

const HEADERS = {
    // Personal data: no copy may stay in the browser or on the way.
    "Cache-Control": "no-store",
    "X-Robots-Tag": "noindex, nofollow",
    "Referrer-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
}

async function sourceOf(script: string) {
    const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(script)
    )
    return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`
}

/**
 * Only what the site itself serves, and no script but the ones of the Painel. The
 * styles inline are the ones Astro writes in the page.
 */
async function contentPolicy() {
    const scripts = await Promise.all(
        Object.values(PANEL_SCRIPTS).map(sourceOf)
    )
    return [
        "default-src 'none'",
        `script-src ${scripts.join(" ")}`,
        // The Análise is saved without leaving the page.
        "connect-src 'self'",
        "style-src 'self' 'unsafe-inline'",
        "font-src 'self'",
        "img-src 'self'",
        "form-action 'self'",
        "base-uri 'none'",
        "frame-ancestors 'none'",
    ].join("; ")
}

function refuse(reason: keyof typeof refusals, status: number) {
    return new Response(refusals[reason], {
        status,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
    })
}

/**
 * Guards every route under `/painel`, including the ones still to be written: it
 * looks at the route that will answer, not at how the address was typed. The
 * store of the Cadastros only reaches a page through here.
 */
export const panelGuard: MiddlewareHandler = async (context, next) => {
    if (!/^\/painel(\/|$)/.test(context.routePattern)) return next()

    const { origin } = new URL(context.request.url)
    const isChange = !["GET", "HEAD"].includes(context.request.method)

    async function handle() {
        const config = readPanelConfig()
        if (!config) return refuse("unavailable", 503)

        const check = await config.readIdentity(context.request)
        if ("refusal" in check) {
            log("identity_refused", { reason: check.refusal })
            return refuse("forbidden", 403)
        }
        // A change must come from the Painel itself: the browser sends the origin
        // in every one, and another site cannot fake it.
        if (isChange && context.request.headers.get("origin") !== origin)
            return refuse("origin", 403)
        context.locals.panel = { ...check, store: config.store }
        return next()
    }

    const answer = await handle().catch((error: unknown) => {
        log("unexpected_error", { route: "panel", reason: errorName(error) })
        // A search, an export and a print are sent by POST, and save nothing.
        const onlyReads =
            !isChange ||
            /^\/painel(\/exportar|\/imprimir)?$/.test(context.routePattern)
        return refuse(onlyReads ? "failed" : "notSaved", 500)
    })
    const response = new Response(answer.body, answer)
    for (const [name, value] of Object.entries(HEADERS))
        response.headers.set(name, value)
    response.headers.set("Content-Security-Policy", await contentPolicy())
    return response
}
