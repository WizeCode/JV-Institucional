import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import type { ImportRecord } from "./records"

const CF = fileURLToPath(
    new URL("../../node_modules/cf/bin/cf", import.meta.url)
)
/** The id that the local site of the suite gives to its database. */
const LOCAL_ID = "00000000-0000-4000-8000-000000000000"
/** Windows refuses a command line much longer than this, once escaped. */
const BATCH_CHARACTERS = 12_000

export type Target =
    | { name: "jadevine-cadastros" | "jadevine-cadastros-staging" }
    /** A folder of local state: only the test suite uses it. */
    | { local: string }

export class DatabaseError extends Error {
    /** How many were saved before it failed. */
    saved = 0
}

/**
 * Runs `cf`, which signs in with `cf auth login`. What it writes is never shown:
 * an error of the database may repeat the data of the query.
 */
function cf(args: string[]) {
    const run = spawnSync(process.execPath, [CF, ...args], {
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        env: { ...process.env, CF_SEND_TELEMETRY: "false" },
    })
    if (run.status === 0) return JSON.parse(run.stdout) as unknown
    // The command line did not fit what the system allows.
    if (run.error)
        throw new DatabaseError(
            "Não foi possível chamar o `cf`. Um Cadastro com texto grande demais não cabe no comando."
        )
    const output = `${run.stdout}${run.stderr}`
    const known = /no such (table|column)|has no column named/.exec(output)
    throw new DatabaseError(
        known
            ? "O banco não está atualizado: publique a versão nova antes de importar."
            : "O Cloudflare recusou o comando. Confira `npx cf auth login` e, se a conta tiver mais de uma organização, CLOUDFLARE_ACCOUNT_ID."
    )
}

/** Where `cf d1` finds the database. */
function location(target: Target) {
    if ("local" in target)
        return [LOCAL_ID, "--local", "--persist-to", target.local]
    const found = cf(["d1", "list", "--name", target.name]) as {
        name: string
        uuid: string
    }[]
    // The search by name also brings the ones that only start with it.
    const database = found.find(({ name }) => name === target.name)
    if (!database)
        throw new DatabaseError(
            `O banco ${target.name} não existe nesta conta da Cloudflare.`
        )
    return [database.uuid]
}

/**
 * One row. An id that is already there is left as it is, so the Análise of the
 * client survives a new run; one that was deleted does not come back.
 */
function insert(record: ImportRecord, importedAt: string) {
    const columns: [string, string, string?][] = [
        ["id", record.id],
        ["sent_at", record.sentAt],
        ["source", "import"],
        ["status", record.status],
        ["imported_at", importedAt],
        ["first_name", record.firstName],
        ["last_name", record.lastName],
        ["cpf", record.cpf],
        ["city", record.city],
        ["email", record.email],
        ["phone", record.phone],
        ["birth_date", record.birthDate, "NULLIF(?, '')"],
        ["address", record.address, "NULLIF(?, '')"],
        ["zip_code", record.zipCode, "NULLIF(?, '')"],
        ["instagram", record.instagram, "NULLIF(?, '')"],
        ["about", record.about, "NULLIF(?, '')"],
        [
            "has_credit_restriction",
            record.hasCreditRestriction,
            "NULLIF(?, '')",
        ],
        ["has_drivers_license", record.hasDriversLicense, "NULLIF(?, '')"],
    ]
    return {
        sql: `INSERT INTO registrations (${columns.map(([name]) => name).join(", ")})
              SELECT ${columns.map(([, , value = "?"]) => value).join(", ")}
              WHERE NOT EXISTS (SELECT 1 FROM deleted_imports WHERE id = ?)
              ON CONFLICT (id) DO NOTHING`,
        // The API of D1 only takes text.
        params: [...columns.map(([, value]) => value), record.id],
    }
}

/** Saves the ones that are not there yet, and says how many they were. */
export function save(records: ImportRecord[], target: Target) {
    const database = location(target)
    const importedAt = new Date().toISOString()
    const batches: ReturnType<typeof insert>[][] = []
    let size = 0
    for (const record of records) {
        const statement = insert(record, importedAt)
        const length = JSON.stringify(statement).length
        if (!batches.length || size + length > BATCH_CHARACTERS) {
            batches.push([])
            size = 0
        }
        batches.at(-1)!.push(statement)
        size += length
    }

    let saved = 0
    try {
        for (const batch of batches) {
            const results = cf([
                "d1",
                "raw",
                ...database,
                "--batch",
                JSON.stringify(batch),
            ]) as { meta: { changes: number } }[]
            for (const { meta } of results) saved += meta.changes
        }
    } catch (error) {
        if (error instanceof DatabaseError) error.saved = saved
        throw error
    }
    return saved
}
