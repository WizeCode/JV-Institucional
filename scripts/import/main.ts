import { readFileSync } from "node:fs"
import { createInterface } from "node:readline/promises"
import { parseCsv } from "./csv"
import { DatabaseError, save, type Target } from "./database"
import { parseExportJson } from "./json"
import { readRecords, type Reading } from "./records"

const USAGE = `Uso: npm run import:cadastros -- arquivo <destino>

O arquivo é a exportação dos Cadastros no Fluent Forms, em JSON ou CSV.

  --conferir      só lê o arquivo e mostra o resumo; não grava nada
  --homologacao   grava no banco de homologação (só arquivo fictício)
  --producao      grava no banco de produção, depois de confirmar`

/** A file saved again by Excel may not be UTF-8. */
function decode(bytes: Uint8Array) {
    try {
        return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
    } catch {
        return new TextDecoder("windows-1252").decode(bytes)
    }
}

function target(flag?: string, folder?: string): Target | "check" | null {
    if (flag === "--conferir") return "check"
    if (flag === "--homologacao") return { name: "jadevine-cadastros-staging" }
    if (flag === "--producao") return { name: "jadevine-cadastros" }
    return flag === "--local" && folder ? { local: folder } : null
}

/** Only numbers: nothing of a Cadastro is ever written on the screen. */
function printSummary(reading: Reading, numbers: string) {
    const lists: [string, number[]][] = [
        [
            "Ficam de fora por estarem na lixeira ou como spam",
            reading.discarded,
        ],
        [
            "Ficam de fora por não terem data ou número de envio",
            reading.withoutDateOrId,
        ],
        ["Ficam de fora por repetirem o número de envio", reading.repeated],
        [
            "Ficam de fora por terem colunas a mais ou a menos",
            reading.malformed,
        ],
    ]
    console.log(`Cadastros no arquivo para importar: ${reading.records.length}`)
    const fresh = reading.records.filter(({ status }) => status === "new")
    console.log(
        `Entram como nova: ${fresh.length}. Em análise: ${reading.records.length - fresh.length}.`
    )
    if (reading.refusedByTheNewForm.size)
        console.log(
            `Entram como estão, mas o formulário novo recusaria (${numbers}):`
        )
    for (const [reason, lines] of reading.refusedByTheNewForm)
        console.log(`  ${reason}: ${lines.join(", ")}`)
    for (const [title, lines] of lists)
        if (lines.length)
            console.log(`${title} (${numbers}): ${lines.join(", ")}`)
    if (reading.ignoredColumns.length)
        console.log(
            `Colunas que não são trazidas: ${reading.ignoredColumns.join(" | ")}`
        )
}

async function confirm() {
    const terminal = createInterface({
        input: process.stdin,
        output: process.stdout,
    })
    const typed = await Promise.race([
        terminal.question(
            "Isto grava no banco de PRODUÇÃO. Digite produção para continuar: "
        ),
        // The input may end without an answer.
        new Promise<string>((done) => terminal.once("close", () => done(""))),
    ])
    terminal.close()
    return ["produção", "producao"].includes(typed.trim().toLowerCase())
}

/** Returns the exit code of the command. */
export async function main([file, flag, folder]: string[]) {
    const destination = target(flag, folder)
    if (!file || !destination) {
        console.error(USAGE)
        return 1
    }

    let text: string
    try {
        text = decode(readFileSync(file))
    } catch {
        console.error(`Não foi possível abrir ${file}.`)
        return 1
    }
    const isJson = /^\s*\[/.test(text)
    const rows = isJson ? parseExportJson(text) : parseCsv(text)
    if (!rows) {
        console.error(
            isJson
                ? "O arquivo JSON está incompleto ou não é a exportação dos envios."
                : "O arquivo tem aspas abertas e não fechadas."
        )
        return 1
    }
    const reading = readRecords(rows, { numberByEntry: isJson })
    if ("missingColumns" in reading) {
        console.error(
            `Faltam colunas no arquivo: ${reading.missingColumns.join(", ")}.`
        )
        if (reading.isMissingDateOrId)
            console.error(
                "Exporte de novo do WordPress, em JSON ou com essas duas colunas. Sem a data não há como contar os 2 anos, e a data não é inventada."
            )
        if (reading.unknownColumns.length)
            console.error(
                `Colunas não reconhecidas: ${reading.unknownColumns.join(" | ")}`
            )
        return 1
    }
    printSummary(reading, isJson ? "ID de envio" : "linhas da planilha")
    if (destination === "check") return 0

    if (flag === "--producao" && !(await confirm())) {
        console.error("\nCancelado. Nada foi gravado.")
        return 1
    }
    try {
        const saved = save(reading.records, destination)
        console.log(`Importados agora: ${saved}`)
        console.log(
            `Já estavam no Painel ou foram excluídos antes: ${reading.records.length - saved}`
        )
        return 0
    } catch (error) {
        if (!(error instanceof DatabaseError)) throw error
        console.error(error.message)
        if (error.saved)
            console.error(`Antes do erro, ${error.saved} foram gravados.`)
        console.error("Depois de resolver, rode de novo: nada se repete.")
        return 1
    }
}
