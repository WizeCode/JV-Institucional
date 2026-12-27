import { expected, type Difference } from "../../contract/differences"
import {
    expectContrast,
    expectNoSideScroll,
    SCREENS,
} from "../../support/readability"
import { expect, test } from "../../support/test"

const search: Difference<{ hint: string; wayBack: string }> = {
    reason: "404: a pesquisa do WordPress não existe no site novo. No lugar dela, a página oferece um link para o início (#3).",
    before: {
        hint: "Talvez tentar uma nova pesquisa ajude?",
        wayBack: "Pesquisar",
    },
    after: { hint: "", wayBack: "Voltar para o início" },
}

const title: Difference = {
    reason: "404: o título da aba estava em inglês, por falta de tradução do WordPress. Agora está em português, como o resto do site (#3).",
    before: "404 - Page not found - JadeVine Semijoias",
    after: "Página não encontrada - JadeVine Semijoias",
}

for (const path of ["/endereco-que-nao-existe", "/endereco/que/nao-existe"]) {
    test(`${path} mostra a página 404 com caminho de volta`, async ({
        page,
        request,
    }) => {
        // As a crawler asks, and then as a browser does.
        const response = await request.get(path, { maxRedirects: 0 })
        expect(response.status()).toBe(404)
        expect((await page.goto(path))?.status()).toBe(404)

        const main = page.getByRole("main")
        await expect(
            main.getByRole("heading", {
                level: 1,
                name: "Opa! Essa página não pode ser encontrada.",
            })
        ).toBeVisible()
        await expect(main).toContainText(
            "Parece que nada foi encontrado neste local."
        )
        const { wayBack } = expected(search)
        await main.getByRole("link", { name: wayBack }).click()
        await expect(page).toHaveURL("/")
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible()
    })
}

test("a página 404 fica fora dos buscadores e sem endereço canônico", async ({
    page,
}) => {
    await page.goto("/endereco-que-nao-existe")
    await expect(page).toHaveTitle(expected(title))
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
        "content",
        "noindex"
    )
    await expect(page.locator("link[rel=canonical]")).toHaveCount(0)
})

for (const { screen, viewport } of SCREENS)
    test.describe(`no ${screen}`, () => {
        test.use({ viewport })

        test("a página 404 tem contraste e não rola para o lado", async ({
            page,
        }) => {
            await page.goto("/endereco-que-nao-existe")
            await expectContrast(page)
            await expectNoSideScroll(page)
        })
    })
