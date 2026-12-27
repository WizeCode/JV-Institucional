import { readdirSync } from "node:fs"
import { DatabaseSync } from "node:sqlite"

/** The local D1 of staging, as `e2e/site/start.mjs` leaves it. */
const FOLDER =
    ".cloudflare/e2e/staging/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject"

/**
 * The rows saved in staging for a surname. Only for what no page shows: what a
 * screen shows is checked on the screen.
 */
export function savedRegistrations(lastName: string) {
    const file = readdirSync(FOLDER).find(
        (name) => name.endsWith(".sqlite") && name !== "metadata.sqlite"
    )
    const database = new DatabaseSync(`${FOLDER}/${file}`, { readOnly: true })
    try {
        return database
            .prepare("SELECT * FROM registrations WHERE last_name = ?")
            .all(lastName)
            .map((row) => ({ ...row }))
    } finally {
        database.close()
    }
}
