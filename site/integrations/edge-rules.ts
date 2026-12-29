import { appendFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"

/** Pages of the WordPress site that are somewhere else now. */
const OLD_PAGES = [
    ["/peca-de-catalogo/joias-verao-2026", "/colecao"],
    ["/home", "/"],
    ["/category/sem-categoria", "/"],
]

/** Its sitemaps: search engines still ask for them. */
const OLD_SITEMAPS = [
    "/sitemaps.xml",
    "/sitemap_index.xml",
    "/wp-sitemap.xml",
    "/sitemap.xml.gz",
    "/page-sitemap.xml",
    "/page-sitemap1.xml",
    "/post-sitemap.xml",
    "/category-sitemap.xml",
]

/**
 * Writes the `_headers` and `_redirects` files the Worker applies to static
 * files. They are not in `public/` because the rules depend on the environment
 * and on the pages built.
 *
 * `_headers` does not reach responses produced by code: a route rendered on
 * demand must set `X-Robots-Tag` itself.
 */
export function edgeRules(): AstroIntegration {
    // Set by `build:preview`. Cloudflare's plugin reads the same variable to mark
    // the build, and the CLI refuses a marked one in production.
    const isPreview = process.env.CLOUDFLARE_PREVIEW_BUILD === "true"

    return {
        name: "edge-rules",
        hooks: {
            "astro:build:done": async ({ dir, pages }) => {
                // Only production may be indexed, and Cloudflare does not
                // block Previews that answer on our own domain.
                if (isPreview)
                    await appendFile(
                        new URL("_headers", dir),
                        "\n/*\n  X-Robots-Tag: noindex, nofollow\n"
                    )

                // The Worker drops the slash with a temporary 307; search
                // engines need a permanent redirect.
                const redirects = pages
                    .map(({ pathname }) => `/${pathname}`)
                    .filter((path) => path !== "/" && path !== "/404")
                    .map((path) => `${path}/ ${path} 308`)
                for (const [from, to] of OLD_PAGES)
                    redirects.push(`${from} ${to} 308`, `${from}/ ${to} 308`)
                for (const from of OLD_SITEMAPS)
                    redirects.push(`${from} /sitemap.xml 308`)
                await appendFile(
                    new URL("_redirects", dir),
                    `\n${redirects.join("\n")}\n`
                )
            },
        },
    }
}
