import type { Page } from "@playwright/test"
import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"
import { expect, test } from "../../support/test"
import { expectReferenceText } from "../../support/text"

const todaysQuestion = (before: string, after: string): Difference => ({
    reason: `Home: a pergunta "${after}" mantém o texto do WordPress, e não o do protótipo (#5).`,
    before,
    after,
})

checkPage({
    path: "/",
    reference: "home",
    title: "JadeVine Semijoias",
    description:
        "Torne-se uma revendedora JadeVine: você recebe a maleta de semijoias em consignação, vende e fica com até 40% de comissão.",
    heading: "Sua maleta de semijoias, sem pagar nada para começar",
    textDifferences: [
        todaysQuestion(
            "Preciso investir para começar?",
            "Zero Investimento? Como assim?"
        ),
        todaysQuestion(
            "Não tenho maleta. E agora?",
            "Mas, eu não tenho maleta e agora?"
        ),
        todaysQuestion("As peças têm garantia?", "As peças possuem garantia?"),
        todaysQuestion(
            "Como funciona a comissão?",
            "Na JadeVine tenho comissionamento?"
        ),
    ],
})

const main = (page: Page) => page.getByRole("main")

test("as perguntas e as respostas são as do site atual", async ({ page }) => {
    await page.goto("/")
    const faq = page.locator("#faq")
    for (const question of await faq.locator("summary").all())
        await question.click()
    await expectReferenceText(faq.getByRole("list"), "home-faq")
})

test("os links da home levam aos destinos certos", async ({ page }) => {
    await page.goto("/")
    const link = (name: string) =>
        main(page).getByRole("link", { name, exact: true })
    await expect(link("Quero revender")).toHaveCount(2)
    for (const action of await link("Quero revender").all())
        await expect(action).toHaveAttribute("href", "/formulario")
    await expect(link("Ver a coleção completa")).toHaveAttribute(
        "href",
        "/colecao"
    )
    await expect(link("Marcar pelo WhatsApp")).toHaveAttribute(
        "href",
        /^https:\/\/wa\.me\/5534984345298\?/
    )
    await expect(
        link("Av. Minas Gerais, 1017, Ituiutaba (MG)")
    ).toHaveAttribute(
        "href",
        "https://www.google.com/maps/search/?api=1&query=JadeVine%20Semijoias%2C%20Av.%20Minas%20Gerais%2C%201017%2C%20Ituiutaba%20(MG)"
    )
})

for (const [address, heading] of [
    ["/#como-funciona", "Do cadastro à primeira venda"],
    ["/#pecas", "O que vai na sua maleta"],
    ["/#faq", "Dúvidas de quem está começando"],
    ["/#contato", "Venha conhecer o showroom"],
])
    test(`${address} abre na seção certa`, async ({ page }) => {
        await page.goto(address)
        await expect(
            page
                .locator(new URL(page.url()).hash)
                .getByRole("heading", { level: 2, name: heading })
        ).toBeInViewport()
    })

for (const { screen, viewport, deviceScaleFactor } of [
    {
        screen: "computador",
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 1,
    },
    {
        screen: "celular",
        viewport: { width: 360, height: 740 },
        deviceScaleFactor: 3,
    },
])
    test.describe(`fotos no ${screen}`, () => {
        test.use({ viewport, deviceScaleFactor })

        test("têm texto alternativo e tamanho adequado", async ({ page }) => {
            await page.goto("/")
            const photos = main(page).getByRole("img")
            // Seven in the case, the packed case, five pieces, Fernanda and the
            // showroom.
            await expect(photos).toHaveCount(15)
            for (const photo of await photos.all()) {
                await photo.scrollIntoViewIfNeeded()
                await expect(photo).toHaveAttribute("alt", /\S+ \S+/)
                await expect(photo).toHaveJSProperty("complete", true)
                const { address, fetched, needed, largest } =
                    await photo.evaluate(async (element) => {
                        const image = element as HTMLImageElement
                        await image.decode()
                        const file = await createImageBitmap(
                            await (await fetch(image.currentSrc)).blob()
                        )
                        const widths = [
                            ...image.srcset.matchAll(/ (\d+)w/g),
                        ].map(([, width]) => Number(width))
                        // `object-fit: cover`: the height can ask for more.
                        const shown = Math.max(
                            image.offsetWidth,
                            (image.offsetHeight * file.width) / file.height
                        )
                        return {
                            address: image.currentSrc,
                            fetched: file.width,
                            needed: shown * devicePixelRatio,
                            largest: Math.max(...widths),
                        }
                    })
                expect(address).toContain(".webp")
                // Neither blurred nor a waste of the visitor's data.
                expect
                    .soft(fetched, address)
                    .toBeGreaterThanOrEqual(Math.min(needed, largest) * 0.8)
                expect
                    .soft(fetched, address)
                    .toBeLessThanOrEqual(Math.max(needed * 2.2, 200))
            }
        })
    })
