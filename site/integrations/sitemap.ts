import { writeFile } from "node:fs/promises"
import type { AstroIntegration } from "astro"

/**
 * Writes `/sitemap.xml` with every page built. The Painel is rendered on demand,
 * so it is never among them; the 404 page is left out.
 */
export function sitemap(): AstroIntegration {
    let site: string
    return {
        name: "sitemap",
        hooks: {
            "astro:config:done": ({ config }) => {
                site = config.site!
            },
            "astro:build:done": async ({ dir, pages }) => {
                const addresses = pages
                    .filter(({ pathname }) => pathname !== "404")
                    .map(({ pathname }) => new URL(pathname, site).href)
                    .sort()
                    .map((address) => `<url><loc>${address}</loc></url>`)
                await writeFile(
                    new URL("sitemap.xml", dir),
                    [
                        '<?xml version="1.0" encoding="UTF-8"?>',
                        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
                        ...addresses,
                        "</urlset>",
                        "",
                    ].join("\n")
                )
            },
        },
    }
}
