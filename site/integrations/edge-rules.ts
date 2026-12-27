import { appendFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"

/** Addresses of the WordPress site that are somewhere else now. */
const OLD_ADDRESSES = [["/peca-de-catalogo/joias-verao-2026", "/colecao"]]

/**
 * Writes the `_redirects` file the Worker applies to static files. It is not in
 * `public/` because the rules depend on the pages built.
 */
export function edgeRules(): AstroIntegration {
    return {
        name: "edge-rules",
        hooks: {
            "astro:build:done": async ({ dir, pages }) => {
                // The Worker drops the slash with a temporary 307; search
                // engines need a permanent redirect.
                const redirects = pages
                    .map(({ pathname }) => `/${pathname}`)
                    .filter((path) => path !== "/" && path !== "/404")
                    .map((path) => `${path}/ ${path} 308`)
                for (const [from, to] of OLD_ADDRESSES)
                    redirects.push(`${from} ${to} 308`, `${from}/ ${to} 308`)
                await appendFile(
                    new URL("_redirects", dir),
                    `\n${redirects.join("\n")}\n`
                )
            },
        },
    }
}
