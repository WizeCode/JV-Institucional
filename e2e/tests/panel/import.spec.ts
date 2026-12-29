import { randomInt, randomUUID } from "node:crypto"
import { writeFileSync } from "node:fs"
import { deleteRegistrations, savedRegistrations } from "../../support/database"
import { importCsv, STAGING_STATE } from "../../support/importer"
import { emailsWith } from "../../support/mailbox"
import { PANEL, recordOf, requireLocalSite, signIn } from "../../support/panel"
import { expect, test } from "../../support/test"

/** Made up, with the columns that Fluent Forms exports. */
const FILE = "e2e/fixtures/cadastros-antigos.csv"
const NAMES = [
    "Amélia Antiga de Teste",
    "Berta Antiga de Teste",
    "Amélia Repetida de Teste",
    "Elza Curta de Teste",
]

const HEADER = [
    "Nome",
    "Data de nascimento",
    "CPF",
    "Endereço",
    "CEP",
    "Cidade",
    "E-mail",
    "Telefone",
    "Instagram",
    "Restrição SPC/Serasa?",
    "Possui CNH?",
    "Conte-nos um pouco mais sobre você!",
    "ID de envio",
    "Data de criação do envio",
]

/** A file of one made up Cadastro, with a surname and an id of its own. */
function fileOfOne(lastName: string, separator = ",") {
    const row = [
        `Zélia ${lastName}`,
        "20/05/1990",
        "529.982.247-25",
        "Rua Fictícia, 50",
        "38300000",
        "Cidade de Teste",
        "zelia@example.com",
        "(34) 9.0000-0004",
        "@zelia_de_teste",
        "Sim",
        "Não sou habilitado",
        "",
        String(randomInt(1_000_000, 9_000_000)),
        "10/03/2025 14:30",
    ]
    const line = (values: string[]) =>
        values.map((value) => `"${value}"`).join(separator)
    return `${line(HEADER)}\r\n${line(row)}\r\n`
}

const local = ["--local", STAGING_STATE]

// In order: opening a Cadastro changes its status, and these share the same ones.
test.describe.configure({ mode: "default" })
test.beforeEach(requireLocalSite)
test.beforeEach(({ page }) => signIn(page))

test("importar duas vezes leva cada Cadastro antigo uma só vez ao Painel", async ({
    page,
}) => {
    const first = importCsv(FILE, local)
    expect(first.code, first.output).toBe(0)
    const second = importCsv(FILE, local)
    expect(second.code, second.output).toBe(0)
    expect(second.output).toContain("Importados agora: 0")

    await page.goto(PANEL)
    // Entries 170 and 171 of the old site: only from 171 on it is new.
    const statuses = ["Nova", "Nova", "Em análise", "Nova"]
    for (const [index, name] of NAMES.entries()) {
        const row = page.getByRole("listitem").filter({ hasText: name })
        await expect(row).toHaveCount(1)
        await expect(row).toContainText(statuses[index])
    }

    await page.getByRole("link", { name: NAMES[0] }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(
        page
            .getByText(/^Enviado em 10\/03\/2025.*14:30/)
            .filter({ visible: true })
    ).toBeVisible()
    await expect(page.getByRole("definition")).toHaveText([
        "529.982.247-25",
        "(34) 90000-0001",
        "@amelia_de_teste",
        "amelia@example.com",
        "Rua Fictícia, 10, Bairro de Teste",
        "Ituiutaba",
        "38300-000",
        "Não",
        "Sim",
        "20/05/1990",
        'Primeira linha, com vírgula e "aspas".\nSegunda linha.',
    ])
    // The one of 2019 has the same CPF, so this one was sent before.
    await expect(
        recordOf(page).getByText("Já enviou antes").filter({ visible: true })
    ).toBeVisible()
})

test("o resumo aponta as linhas só pelo número, sem dado de ninguém", async () => {
    const { output } = importCsv(FILE, ["--conferir"])

    expect(output).toContain("Cadastros no arquivo para importar: 4")
    expect(output).toContain("Entram como nova: 3. Em análise: 1.")
    expect(output).toContain("recusaria (linhas da planilha):")
    for (const reason of [
        "CPF (inválido): 3",
        "data de nascimento (inválido): 3, 7",
        "CEP (vazio): 3",
        "cidade (vazio): 3, 7",
        "restrição de crédito (vazio): 3",
    ])
        expect(output).toContain(`  ${reason}\n`)
    expect(output).toMatch(/lixeira ou como spam \(linhas.*\): 5\n/)
    expect(output).toMatch(/data ou número de envio \(linhas.*\): 6\n/)
    for (const value of ["Teste", "529", "111.111", "@", "31/02"])
        expect(output).not.toContain(value)
})

test("entra como importado, com os dados antigos, e não manda e-mail", async ({
    page,
}) => {
    expect(importCsv(FILE, local).code).toBe(0)

    const [row] = savedRegistrations("Antiga de Teste").filter(
        (saved) => saved.first_name === "Berta"
    )
    expect(row).toMatchObject({
        source: "import",
        status: "new",
        sent_at: "2025-04-01T12:00:00.000Z",
        cpf: "11111111111",
        birth_date: "31/02/1990",
        policy_version: null,
    })
    expect(row.imported_at).toMatch(/^\d{4}-\d{2}-\d{2}T/)
    for (const name of NAMES) expect(await emailsWith(name)).toEqual([])

    await page.goto(PANEL)
    await page.getByRole("link", { name: NAMES[1] }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    const answers = page.getByRole("definition")
    await expect(answers.nth(9)).toHaveText("31/02/1990")
    // Not answered is not the same as "Não".
    for (const index of [5, 6, 7])
        await expect(answers.nth(index)).toHaveText("Não informado")

    // A year with two digits is kept as typed, and says nothing about the age.
    await page.goto(PANEL)
    await page.getByRole("link", { name: NAMES[3] }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(answers.nth(9)).toHaveText("30/05/90")
    await expect(
        recordOf(page).getByText("Menor de 18").filter({ visible: true })
    ).toHaveCount(0)
})

test("a exportação em JSON também entra, com a data de cada Cadastro", async ({
    page,
}, testInfo) => {
    const lastName = `de Teste ${randomUUID()}`
    const file = testInfo.outputPath("envios.json")
    // As Fluent Forms writes it: the answers under the names of the fields.
    const submission = {
        id: randomInt(10_000_000, 90_000_000),
        created_at: "2025-03-10 14:30:00",
        status: "read",
        ip: "203.0.113.1",
        response: {
            __fluent_form_embded_post_id: "1",
            names: { first_name: `Zélia ${lastName}`, last_name: "" },
            input_mask_1: "20/05/1990",
            input_mask: "529.982.247-25",
            input_text: "Rua Fictícia, 50",
            input_text_1: "38300000",
            input_text_2: "Cidade de Teste",
            email: "zelia@example.com",
            input_mask_2: "(34) 9.0000-0004",
            input_mask_3: "@zelia_de_teste",
            input_radio_1: "Sim",
            input_radio: "Não sou habilitado",
            description: "Texto de teste.",
        },
    }
    writeFileSync(file, JSON.stringify([submission]))

    const run = importCsv(file, local)
    expect(run.code, run.output).toBe(0)

    await page.goto(PANEL)
    await page.getByRole("link", { name: `Zélia ${lastName}` }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(
        page
            .getByText(/^Enviado em 10\/03\/2025.*14:30/)
            .filter({ visible: true })
    ).toBeVisible()
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        `Zélia ${lastName}`
    )
    await expect(page.getByRole("definition").last()).toHaveText(
        "Texto de teste."
    )
})

test("sem data nem número de envio, o arquivo é recusado", ({}, testInfo) => {
    const file = testInfo.outputPath("sem-data.csv")
    const [header, row] = fileOfOne("de Teste Sem Data").split("\r\n")
    // The export as it first came from WordPress: only the fields of the form.
    const onlyFields = (line: string) => line.split(",").slice(0, -2).join(",")
    writeFileSync(file, `${onlyFields(header)}\n${onlyFields(row)}\n`)

    const run = importCsv(file, local)

    expect(run.code).toBe(1)
    expect(run.output).toContain(
        "Faltam colunas no arquivo: ID de envio, Data de criação do envio."
    )
    expect(run.output).toContain("a data não é inventada")
})

test("o arquivo salvo de novo pelo Excel também entra", async ({
    page,
}, testInfo) => {
    const lastName = `de Teste ${randomUUID()}`
    const file = testInfo.outputPath("excel.csv")
    // As Excel in Portuguese saves: semicolons and the encoding of Windows.
    writeFileSync(file, fileOfOne(lastName, ";"), "latin1")

    const run = importCsv(file, local)
    expect(run.code, run.output).toBe(0)

    await page.goto(PANEL)
    await page.getByRole("link", { name: `Zélia ${lastName}` }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(
        page
            .getByText(/^Enviado em 10\/03\/2025.*14:30/)
            .filter({ visible: true })
    ).toBeVisible()
})

test("um importado que foi excluído não volta ao importar de novo", async ({
    page,
}, testInfo) => {
    const lastName = `de Teste ${randomUUID()}`
    const file = testInfo.outputPath("excluido.csv")
    writeFileSync(file, fileOfOne(lastName))
    expect(importCsv(file, local).output).toContain("Importados agora: 1")

    await deleteRegistrations(lastName)

    expect(importCsv(file, local).output).toContain("Importados agora: 0")
    await page.goto(PANEL)
    await expect(page.getByText(lastName)).toHaveCount(0)
})

test("a produção pede confirmação, e sem ela nada é gravado", () => {
    for (const answer of ["", "não\n", "sim\n"]) {
        const run = importCsv(FILE, ["--producao"], answer)
        expect(run.code, run.output).toBe(1)
        expect(run.output).toContain("Cancelado. Nada foi gravado.")
    }
})

test("sem uma coluna do formulário, nada é lido", ({}, testInfo) => {
    const file = testInfo.outputPath("incompleto.csv")
    const content = fileOfOne("de Teste Incompleto")
    writeFileSync(file, content.replace('"CPF"', '"Documento"'))

    const run = importCsv(file, local)

    expect(run.code).toBe(1)
    expect(run.output).toContain("Faltam colunas no arquivo: CPF.")
    expect(run.output).toContain("Colunas não reconhecidas: Documento")
    expect(run.output).not.toContain("529")
})

test("sem a linha de títulos, o resumo não repete os dados", ({}, testInfo) => {
    const file = testInfo.outputPath("sem-titulos.csv")
    const content = fileOfOne("de Teste Sem Titulos")
    writeFileSync(file, content.slice(content.indexOf("\n") + 1))

    const run = importCsv(file, local)

    expect(run.code).toBe(1)
    for (const value of ["Zélia", "529", "@"])
        expect(run.output).not.toContain(value)
})

test("um JSON de outro formulário é recusado, e não entra em branco", ({}, testInfo) => {
    const file = testInfo.outputPath("outro.json")
    const entry = {
        id: 1,
        created_at: "2025-03-10 14:30:00",
        response: { input_name: "Zélia de Teste", cpf: "529.982.247-25" },
    }
    writeFileSync(file, JSON.stringify([entry]))

    const run = importCsv(file, ["--conferir"])

    expect(run.code).toBe(1)
    expect(run.output).toContain(
        "Faltam colunas no arquivo: Data de nascimento"
    )
    expect(run.output).not.toContain("529")
})

test("a data sem zeros e a do horário de verão são lidas, a impossível não", async ({
    page,
}, testInfo) => {
    const lastName = `de Teste ${randomUUID()}`
    const file = testInfo.outputPath("datas.csv")
    const base = fileOfOne(lastName)
    // Brasília was two hours behind UTC in January 2019.
    writeFileSync(file, base.replace("10/03/2025 14:30", "5/1/2019 9:05"))
    expect(importCsv(file, local).code).toBe(0)

    await page.goto(PANEL)
    await page.getByRole("link", { name: `Zélia ${lastName}` }).click()
    await page.waitForURL(/\/painel\/cadastros\//)
    await expect(
        page
            .getByText(/^Enviado em 05\/01\/2019.*09:05/)
            .filter({ visible: true })
    ).toBeVisible()
    expect(savedRegistrations(lastName)[0].sent_at).toBe(
        "2019-01-05T11:05:00.000Z"
    )

    writeFileSync(file, base.replace("10/03/2025 14:30", "31/02/2025 10:00"))
    expect(importCsv(file, ["--conferir"]).output).toMatch(
        /data ou número de envio \(linhas.*\): 2\n/
    )
})
