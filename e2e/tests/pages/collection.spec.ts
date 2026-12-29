import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"
import { baseURL } from "../../support/env"
import { expectContrast } from "../../support/readability"
import { expect, test } from "../../support/test"

// The reference is the text of the WordPress `/colecao` page followed by the text
// of its only catalog, which is now part of it.

const PAGE = "/colecao"
const OLD_CATALOG = "/peca-de-catalogo/joias-verao-2026"
/** What the WordPress catalog had. Adding a photo must not fail the suite. */
const PHOTOS = 27
const CATALOG_TOP = "Novidades 2026\nSeleções incríveis para você!"

const onePage: Difference = {
    reason: "A Coleção e o catálogo viraram uma página só; o título e a frase que se repetiam aparecem uma vez (#2).",
    before: `${CATALOG_TOP}\n${CATALOG_TOP}`,
    after: CATALOG_TOP,
}

checkPage({
    path: PAGE,
    reference: "colecao",
    title: "Coleção de semijoias: colares, brincos e pulseiras - JadeVine",
    description:
        "Veja fotos das semijoias da JadeVine: colares, gargantilhas, brincos, pulseiras e anéis, em tons dourados e prateados, para revender em consignação.",
    heading: "Nossa coleção que inspira",
    textDifferences: [onePage],
})

for (const path of [OLD_CATALOG, `${OLD_CATALOG}/`])
    test(`${path} redireciona de forma permanente para a Coleção`, async ({
        request,
    }) => {
        const response = await request.get(`${path}?origem=teste`, {
            maxRedirects: 0,
        })
        expect([301, 308]).toContain(response.status())
        const location = new URL(response.headers().location, baseURL)
        expect(location.pathname + location.search).toBe(`${PAGE}?origem=teste`)
    })

test(`${PAGE} mostra pelo menos as ${PHOTOS} fotos, otimizadas e com descrição`, async ({
    page,
}) => {
    await page.goto(PAGE)
    const photos = page.getByRole("main").getByRole("img")
    await expect(photos.nth(PHOTOS - 1)).toBeAttached()
    for (const photo of await photos.all()) {
        await expect(photo).toHaveAttribute("alt", /\S/)
        await expect(photo).toHaveAttribute("srcset", /\.webp/)
        await photo.scrollIntoViewIfNeeded()
        await expect
            .poll(() =>
                photo.evaluate(
                    (image: HTMLImageElement) =>
                        image.complete && image.naturalWidth > 0
                )
            )
            .toBe(true)
    }
})

test(`${PAGE} só carrega as fotos de baixo quando necessário`, async ({
    page,
}) => {
    await page.goto(PAGE)
    const photos = page.getByRole("main").getByRole("img")
    await expect(photos.first()).toHaveAttribute("loading", "eager")
    await expect(photos.last()).toHaveAttribute("loading", "lazy")
})

test.describe("foto ampliada", () => {
    test.use({ viewport: { width: 360, height: 740 } })

    test("abre e fecha pelo teclado", async ({ page }) => {
        await page.goto(PAGE)
        const opener = page
            .getByRole("main")
            .getByRole("button", { name: /^Ampliar foto/ })
            .first()
        await opener.focus()
        await page.keyboard.press("Enter")

        const dialog = page.getByRole("dialog")
        await expect(dialog.getByRole("img")).toBeInViewport()
        await expectContrast(page)
        await page.keyboard.press("Escape")
        await expect(dialog).toBeHidden()
        await expect(opener).toBeFocused()

        await page.keyboard.press("Enter")
        await expect(
            dialog.getByRole("button", { name: "Fechar foto" })
        ).toBeFocused()
        await page.keyboard.press("Enter")
        await expect(dialog).toBeHidden()

        // Tabbing out of the photo does not leave it over the page.
        await opener.focus()
        await page.keyboard.press("Enter")
        await page.keyboard.press("Tab")
        await expect(dialog).toBeHidden()
    })
})
