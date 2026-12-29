import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"
import { expect, test } from "../../support/test"

const QUESTION = "proteção de crédito (SPC/Serasa)?\n"

const creditExplanation: Difference = {
    reason: "O formulário explica por que pergunta sobre restrição de crédito (#8).",
    before: QUESTION,
    after: `${QUESTION}Perguntamos porque as peças são entregues em consignação, sem pagamento antecipado. Na análise do cadastro, a JadeVine também consulta o seu CPF no SPC/Serasa.\n`,
}

checkPage({
    path: "/formulario",
    reference: "formulario",
    title: "Cadastro de revendedora de semijoias - JadeVine Semijoias",
    description:
        "Faça o cadastro para revender semijoias JadeVine em consignação. A JadeVine analisa os seus dados e responde pelo WhatsApp.",
    heading: "Você está a um passo de se tornar uma revendedora!",
    textDifferences: [creditExplanation],
})

for (const width of [390, 1440])
    test(`título e formulário ficam no centro em ${width} px`, async ({
        page,
    }) => {
        await page.setViewportSize({ width, height: 900 })
        await page.goto("/formulario")
        for (const block of [
            page.getByRole("heading", { level: 1 }),
            page.locator("main form"),
        ]) {
            const offset = await block.evaluate((element) => {
                const { left, right } = element.getBoundingClientRect()
                return (
                    (left + right) / 2 -
                    document.documentElement.clientWidth / 2
                )
            })
            expect(Math.abs(offset)).toBeLessThanOrEqual(1)
        }
        await expect(page.getByRole("heading", { level: 1 })).toHaveCSS(
            "text-align",
            "center"
        )
        await expect(page.getByLabel("Sobrenome")).toHaveCSS(
            "text-align",
            /start|left/
        )
    })
