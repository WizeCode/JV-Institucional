import { CANONICAL_ORIGIN as ORIGIN } from "../../support/check-page"
import { baseURL } from "../../support/env"
import { expect, test } from "../../support/test"

const PUBLIC_PAGES = [
    "/",
    "/colecao",
    "/formulario",
    "/politica-de-privacidade",
]
/** What answers on the WordPress site today, or leads to it. */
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

test("o sitemap lista só as páginas públicas, e todas abrem", async ({
    page,
    request,
}) => {
    const response = await request.get("/sitemap.xml", { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("xml")
    const listed = [
        ...(await response.text()).matchAll(/<loc>([^<]*)<\/loc>/g),
    ].map(([, address]) => address)
    expect(listed.sort()).toEqual(PUBLIC_PAGES.map((path) => ORIGIN + path))

    for (const path of PUBLIC_PAGES) {
        expect((await page.goto(path))?.status(), path).toBe(200)
        await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
            "href",
            ORIGIN + path
        )
        await expect(page.locator("meta[name=robots]")).toHaveCount(0)
    }
})

test("o robots.txt aponta o sitemap e não cria regra para robôs de IA", async ({
    request,
}) => {
    const response = await request.get("/robots.txt", { maxRedirects: 0 })
    expect(response.status()).toBe(200)
    // The rules for AI crawlers are the ones Cloudflare adds in front of this
    // file, as on the site it replaces (#2).
    const rules = (await response.text())
        .split("\n")
        .filter((line) => line && !line.startsWith("#"))
    expect(rules).toEqual([
        "User-agent: *",
        "Allow: /",
        `Sitemap: ${ORIGIN}/sitemap.xml`,
    ])
})

const redirectsTo = (from: string, to: string) =>
    test(`${from} redireciona de forma permanente para ${to}`, async ({
        request,
    }) => {
        const response = await request.get(from, { maxRedirects: 0 })
        expect([301, 308]).toContain(response.status())
        const location = new URL(response.headers().location, baseURL)
        expect(location.pathname).toBe(to)
    })

for (const path of OLD_SITEMAPS) redirectsTo(path, "/sitemap.xml")
// WordPress sends /home to the home page. The category is empty, but its old
// sitemap lists it.
for (const path of [
    "/home",
    "/home/",
    "/category/sem-categoria",
    "/category/sem-categoria/",
])
    redirectsTo(path, "/")
