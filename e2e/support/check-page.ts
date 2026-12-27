import type { Page } from "@playwright/test"
import { expected, type Difference } from "../contract/differences"
import { baseURL } from "./env"
import { checkReadability } from "./readability"
import { expect, test } from "./test"
import { expectReferenceText } from "./text"

/** Address the site declares to search engines, whatever host serves it. */
export const CANONICAL_ORIGIN = "https://www.jadevine.com.br"
const PERMANENT = [301, 308]

const slashInAddress = (path: string): Difference => ({
    reason: "O endereço canônico e o de compartilhamento perdem a barra final, como o endereço novo de cada página (#2).",
    before: `${CANONICAL_ORIGIN}${path}/`,
    after: `${CANONICAL_ORIGIN}${path}`,
})

/** The home page is only a slash: nothing changes there. */
const address = (path: string) =>
    path === "/" ? `${CANONICAL_ORIGIN}/` : expected(slashInAddress(path))

const meta = (page: Page, name: string) =>
    page.locator(`meta[name="${name}"], meta[property="${name}"]`)

interface PageContract {
    path: string
    /** Name of the reference file in e2e/snapshots/text, without `.txt`. */
    reference: string
    title: string
    description: string
    heading: string
    /** Text that differs on purpose from the reference. */
    textDifferences?: Difference[]
}

/** What every page must do. Each page has its own file in e2e/tests/pages. */
export function checkPage(contract: PageContract) {
    const { path, title, description, heading } = contract

    test.describe("sem JavaScript", () => {
        test.use({ javaScriptEnabled: false })

        test(`${path} abre com o conteúdo principal`, async ({
            page,
            request,
        }) => {
            const response = await request.get(path, { maxRedirects: 0 })
            expect(response.status()).toBe(200)

            await page.goto(path)
            await expect(
                page.getByRole("heading", { level: 1, name: heading })
            ).toBeVisible()
        })
    })

    test(`${path} mantém os textos`, async ({ page }) => {
        await page.goto(path)
        await expectReferenceText(
            page.getByRole("main"),
            contract.reference,
            contract.textDifferences
        )
    })

    checkReadability(path)

    test(`${path} tem título, descrição e dados de compartilhamento`, async ({
        page,
    }) => {
        await page.goto(path)
        await expect(page).toHaveTitle(title)
        const url = address(path)
        await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
            "href",
            url
        )
        for (const [name, content] of Object.entries({
            description,
            "og:url": url,
            "og:site_name": "JadeVine Semijoias",
            "og:locale": "pt_BR",
            "og:type": path === "/" ? "website" : "article",
            "og:title": title,
            "og:description": description,
            "og:image:width": "1200",
            "og:image:height": "630",
            "twitter:card": "summary_large_image",
        }))
            await expect
                .soft(meta(page, name), name)
                .toHaveAttribute("content", content)
    })

    test(`${path} tem imagem de compartilhamento`, async ({ page }) => {
        await page.goto(path)
        await expect(meta(page, "og:image:alt")).toHaveAttribute(
            "content",
            /\S+ \S+/
        )
        const image = meta(page, "og:image")
        await expect(image).toHaveCount(1)
        const url = new URL((await image.getAttribute("content")) ?? "")
        expect(url.origin).toBe(CANONICAL_ORIGIN)
        // Served by the local site, at the size it declares.
        expect(
            await page.evaluate(async (path) => {
                const file = await (await fetch(path)).blob()
                const { width, height } = await createImageBitmap(file)
                return { type: file.type, width, height }
            }, url.pathname)
        ).toEqual({ type: "image/jpeg", width: 1200, height: 630 })
    })

    if (path === "/") return
    test(`${path}/ redireciona de forma permanente para o endereço sem barra`, async ({
        request,
    }) => {
        const response = await request.get(`${path}/?origem=teste`, {
            maxRedirects: 0,
        })
        expect(PERMANENT).toContain(response.status())
        const location = new URL(response.headers().location, baseURL)
        expect(location.pathname + location.search).toBe(`${path}?origem=teste`)
    })
}
