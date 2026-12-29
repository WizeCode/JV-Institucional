import { isUnder18 } from "@/lib/date"
import { matcher } from "../search"
import type {
    ExportedRegistration,
    NewRegistration,
    RegistrationFilter,
    RegistrationStatus,
    RegistrationStore,
    Review,
} from "../types"

interface D1Statement {
    run(): Promise<unknown>
    all<Row>(): Promise<{ results: Row[] }>
}

/** The part of a D1 database in use here. */
export interface D1Binding {
    prepare(sql: string): { bind(...values: unknown[]): D1Statement }
    /** All of them or none. */
    batch(statements: D1Statement[]): Promise<{ results: unknown[] }[]>
}

interface SummaryRow {
    id: string
    sent_at: string
    status: RegistrationStatus
    first_name: string
    last_name: string
    city: string
    birth_date: string | null
    sent_before: number
}

interface RecordRow extends SummaryRow {
    cpf: string
    email: string
    phone: string
    note: string
    address: string | null
    zip_code: string | null
    instagram: string | null
    has_credit_restriction: number | null
    has_drivers_license: number | null
    about: string | null
}

/**
 * Whether an earlier Cadastro has the same CPF as `r`. An empty one, which the
 * old site may bring, matches nobody.
 */
const SENT_BEFORE = `EXISTS (
    SELECT 1 FROM registrations AS earlier
    WHERE earlier.cpf = r.cpf AND r.cpf <> ''
        AND (earlier.sent_at, earlier.rowid) < (r.sent_at, r.rowid)
) AS sent_before`

const isoAfter = (column: string, time: string) =>
    `strftime('%Y-%m-%dT%H:%M:%fZ', ${column}, '${time}')`

/**
 * From when the daily routine deletes a Cadastro that is not approved: 2 years
 * after it was sent and, for an imported one, not before 90 days in the Painel,
 * so that the client can approve who already is a Revendedora. The only place with
 * this date: the routine and the record both use it. `NULL`, which no comparison
 * matches, keeps the Cadastro: it is so for a date that cannot be read.
 */
const DEADLINE = `CASE
    WHEN source = 'import' THEN max(
        ${isoAfter("sent_at", "+2 years")},
        ${isoAfter("imported_at", "+90 days")}
    )
    ELSE ${isoAfter("sent_at", "+2 years")}
END`

/** What the routine deletes. An approved Cadastro never is. */
const expiredAt = (moment: string) =>
    `status <> 'approved' AND ${DEADLINE} <= ${moment}`

const answer = (value: number | null) => (value === null ? null : value === 1)

/** An imported one may have a date kept as typed, which says nothing. */
const isMinor = ({ birth_date, sent_at }: SummaryRow) =>
    /^\d{4}-\d{2}-\d{2}$/.test(birth_date ?? "") &&
    isUnder18(birth_date!, new Date(sent_at))

const toDetails = (row: RecordRow): ExportedRegistration => ({
    firstName: row.first_name,
    lastName: row.last_name,
    cpf: row.cpf,
    city: row.city,
    email: row.email,
    phone: row.phone,
    birthDate: row.birth_date,
    address: row.address,
    zipCode: row.zip_code,
    instagram: row.instagram,
    hasCreditRestriction: answer(row.has_credit_restriction),
    hasDriversLicense: answer(row.has_drivers_license),
    about: row.about,
    isMinor: isMinor(row),
    sentAt: new Date(row.sent_at),
    status: row.status,
    note: row.note,
    sentBefore: row.sent_before === 1,
})

/**
 * The rows of a filter, from the newest to the oldest. The search is made here,
 * and not in SQL: SQLite does not ignore accents, and the Cadastros are few.
 */
async function select(
    database: D1Binding,
    { status, search, ids }: RegistrationFilter
) {
    const { results } = await database
        .prepare(
            `SELECT *, ${SENT_BEFORE}
             FROM registrations AS r
             WHERE ?1 IS NULL OR status = ?1
             ORDER BY sent_at DESC, rowid DESC`
        )
        .bind(status ?? null)
        .all<RecordRow>()
    const asked = ids ? results.filter(({ id }) => ids.includes(id)) : results
    if (!search) return asked
    const matches = matcher(search)
    return asked.filter((row) =>
        matches({
            name: `${row.first_name} ${row.last_name}`,
            city: row.city,
            email: row.email,
            cpf: row.cpf,
            phone: row.phone,
        })
    )
}

/** The tables are in `migrations/`. */
export const createD1Store = (database: D1Binding): RegistrationStore => ({
    async add(registration: NewRegistration) {
        const columns = {
            id: crypto.randomUUID(),
            sent_at: new Date().toISOString(),
            first_name: registration.firstName,
            last_name: registration.lastName,
            birth_date: registration.birthDate,
            cpf: registration.cpf,
            address: registration.address,
            zip_code: registration.zipCode,
            city: registration.city,
            email: registration.email,
            phone: registration.phone,
            instagram: registration.instagram,
            has_credit_restriction: Number(registration.hasCreditRestriction),
            has_drivers_license: Number(registration.hasDriversLicense),
            about: registration.about || null,
            policy_version: registration.policyVersion,
        }
        const names = Object.keys(columns)
        await database
            .prepare(
                `INSERT INTO registrations (${names.join(", ")})
                 VALUES (${names.map(() => "?").join(", ")})`
            )
            .bind(...Object.values(columns))
            .run()
    },

    async list(filter = {}) {
        const rows = await select(database, filter)
        return rows.map((row) => ({
            id: row.id,
            name: `${row.first_name} ${row.last_name}`,
            city: row.city,
            sentAt: new Date(row.sent_at),
            status: row.status,
            sentBefore: row.sent_before === 1,
            isMinor: isMinor(row),
        }))
    },

    async export(filter, email) {
        const rows = await select(database, filter)
        await database
            .prepare(
                `INSERT INTO audit_log (action, email, done_at, quantity)
                 VALUES ('export', ?, ?, ?)`
            )
            .bind(email, new Date().toISOString(), rows.length)
            .run()
        return rows.map(toDetails)
    },

    async find(id) {
        const { results } = await database
            .prepare(
                `SELECT *, ${SENT_BEFORE}, ${DEADLINE} AS deadline
                 FROM registrations AS r
                 WHERE id = ?`
            )
            .bind(id)
            .all<RecordRow & { deadline: string | null }>()
        const row = results[0]
        if (!row) return null
        const others = await database
            .prepare(
                `SELECT id, sent_at, status FROM registrations
                 WHERE cpf = ? AND cpf <> '' AND id <> ?
                 ORDER BY sent_at DESC, rowid DESC`
            )
            .bind(row.cpf, id)
            .all<Pick<SummaryRow, "id" | "sent_at" | "status">>()
        return {
            ...toDetails(row),
            deadline: row.deadline ? new Date(row.deadline) : null,
            others: others.results.map((other) => ({
                id: other.id,
                sentAt: new Date(other.sent_at),
                status: other.status,
            })),
        }
    },

    async remove(id, email) {
        const [, deleted] = await database.batch([
            // First, while the Cadastro is still there to be counted.
            database
                .prepare(
                    `INSERT INTO audit_log (action, email, done_at, quantity)
                     SELECT 'delete', ?, ?, count(*) FROM registrations
                     WHERE id = ? HAVING count(*) > 0`
                )
                .bind(email, new Date().toISOString(), id),
            database
                .prepare("DELETE FROM registrations WHERE id = ? RETURNING id")
                .bind(id),
        ])
        return deleted.results.length > 0
    },

    async removeExpired() {
        const now = new Date().toISOString()
        await database.batch([
            database
                .prepare(
                    `INSERT INTO audit_log (action, done_at, quantity)
                     SELECT 'expire', ?1, count(*) FROM registrations
                     WHERE ${expiredAt("?1")} HAVING count(*) > 0`
                )
                .bind(now),
            database
                .prepare(`DELETE FROM registrations WHERE ${expiredAt("?")}`)
                .bind(now),
        ])
    },

    async markSeen(id) {
        await database
            .prepare(
                `UPDATE registrations SET status = 'in_review'
                 WHERE id = ? AND status = 'new'`
            )
            .bind(id)
            .run()
    },

    async review(id, { status, note }: Partial<Review>) {
        const { results } = await database
            .prepare(
                `UPDATE registrations SET status = coalesce(?, status), note = coalesce(?, note)
                 WHERE id = ? RETURNING id`
            )
            .bind(status ?? null, note ?? null, id)
            .all()
        return results.length > 0
    },
})
