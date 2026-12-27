import { readdirSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"
import { LOCAL_DATABASE_ID, STAGING_URL } from "../site/ports.mjs"

/** The local D1 of staging, as `e2e/site/start.mjs` leaves it. */
const FOLDER =
    ".cloudflare/e2e/staging/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject"

function open() {
    const file = readdirSync(FOLDER).find(
        (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite"
    )
    return new DatabaseSync(`${FOLDER}/${file}`, { readOnly: true })
}

/**
 * Changes go through the site, which owns the database: writing to the file while
 * it is running makes the queries of other tests fail.
 */
async function change(sql: string, params: string[]) {
    const response = await fetch(
        `${STAGING_URL}/cdn-cgi/local/explorer/api/d1/database/${LOCAL_DATABASE_ID}/raw`,
        {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ sql, params }),
        }
    )
    if (!response.ok) throw new Error(await response.text())
}

/** Leaves a Cadastro as the ones sent before the complete form, or imported. */
export const eraseNewFields = (lastName: string) =>
    change(
        `UPDATE registrations SET birth_date = NULL, address = NULL,
            zip_code = NULL, instagram = NULL, about = NULL,
            has_credit_restriction = NULL, has_drivers_license = NULL
         WHERE last_name = ?`,
        [lastName]
    )

/** As if the Cadastro had arrived at another moment. */
export const changeSentAt = (lastName: string, sentAt: string) =>
    change("UPDATE registrations SET sent_at = ? WHERE last_name = ?", [
        sentAt,
        lastName,
    ])

/** As if the Cadastro had been brought from the old site. */
export const markImported = (lastName: string, importedAt: string) =>
    change(
        `UPDATE registrations SET source = 'import', imported_at = ?
         WHERE last_name = ?`,
        [importedAt, lastName]
    )

/** What the routine or the client do: takes a Cadastro out of the table. */
export const deleteRegistrations = (lastName: string) =>
    change("DELETE FROM registrations WHERE last_name = ?", [lastName])

/**
 * The rows saved in staging for a surname. Only for what no page shows: what a
 * screen shows is checked on the screen.
 */
export function savedRegistrations(lastName: string) {
    const database = open()
    try {
        return database
            .prepare("SELECT * FROM registrations WHERE last_name = ?")
            .all(lastName)
            .map((row) => ({ ...row }))
    } finally {
        database.close()
    }
}

/** What the register of exports and deletions says of someone. No page shows it. */
export function auditOf(email: string | null) {
    const database = open()
    try {
        return database
            .prepare("SELECT * FROM audit_log WHERE email IS ? ORDER BY id")
            .all(email)
            .map((row) => ({ ...row }))
    } finally {
        database.close()
    }
}
