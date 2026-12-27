import { readdirSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"

/** The local D1 of staging, as `e2e/site/start.mjs` leaves it. */
const FOLDER =
    ".cloudflare/e2e/staging/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject"

function open(options: { readOnly: boolean }) {
    const file = readdirSync(FOLDER).find(
        (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite"
    )
    return new DatabaseSync(`${FOLDER}/${file}`, options)
}

/** Leaves a Cadastro as the ones sent before the complete form, or imported. */
export function eraseNewFields(lastName: string) {
    const database = open({ readOnly: false })
    try {
        database.exec("PRAGMA busy_timeout = 5000")
        database
            .prepare(
                `UPDATE registrations SET birth_date = NULL, address = NULL,
                    zip_code = NULL, instagram = NULL, about = NULL,
                    has_credit_restriction = NULL, has_drivers_license = NULL
                 WHERE last_name = ?`
            )
            .run(lastName)
    } finally {
        database.close()
    }
}

/**
 * The rows saved in staging for a surname. Only for what no page shows: what a
 * screen shows is checked on the screen.
 */
export function savedRegistrations(lastName: string) {
    const database = open({ readOnly: true })
    try {
        return database
            .prepare("SELECT * FROM registrations WHERE last_name = ?")
            .all(lastName)
            .map((row) => ({ ...row }))
    } finally {
        database.close()
    }
}

/** What the routine or the client do: takes a Cadastro out of the table. */
export function deleteRegistrations(lastName: string) {
    const database = open({ readOnly: false })
    try {
        database.exec("PRAGMA busy_timeout = 5000")
        database
            .prepare("DELETE FROM registrations WHERE last_name = ?")
            .run(lastName)
    } finally {
        database.close()
    }
}
