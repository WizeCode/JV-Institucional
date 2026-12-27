import { spawnSync } from "node:child_process"

/** The local D1 of staging, where `e2e/site/start.mjs` keeps it. */
export const STAGING_STATE = ".cloudflare/e2e/staging/.cloudflare/state"

/** Runs the command of the import as WizeCode does, on a file. */
export function importCsv(file: string, args: string[], answer = "") {
    const run = spawnSync(
        process.execPath,
        ["scripts/import/run.mjs", file, ...args],
        { encoding: "utf8", input: answer }
    )
    return { code: run.status, output: `${run.stdout}${run.stderr}` }
}
