import type {
    NewRegistration,
    RegistrationStatus,
    RegistrationStore,
    Review,
} from "../types"

/** The part of a D1 database in use here. */
export interface D1Binding {
    prepare(sql: string): {
        bind(...values: unknown[]): {
            run(): Promise<unknown>
            all<Row>(): Promise<{ results: Row[] }>
        }
    }
}

interface SummaryRow {
    id: string
    sent_at: string
    status: RegistrationStatus
    first_name: string
    last_name: string
    city: string
    sent_before: number
}

interface RecordRow extends SummaryRow {
    cpf: string
    email: string
    phone: string
    note: string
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

/** The tables are in `migrations/`. */
export const createD1Store = (database: D1Binding): RegistrationStore => ({
    async add(registration: NewRegistration) {
        const { firstName, lastName, cpf, city, email, phone } = registration
        await database
            .prepare(
                `INSERT INTO registrations
                    (id, sent_at, first_name, last_name, cpf, city, email, phone)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
            )
            .bind(
                crypto.randomUUID(),
                new Date().toISOString(),
                firstName,
                lastName,
                cpf,
                city,
                email,
                phone
            )
            .run()
    },

    async list(status) {
        const { results } = await database
            .prepare(
                `SELECT id, sent_at, status, first_name, last_name, city,
                        ${SENT_BEFORE}
                 FROM registrations AS r
                 WHERE ?1 IS NULL OR status = ?1
                 ORDER BY sent_at DESC, rowid DESC`
            )
            .bind(status ?? null)
            .all<SummaryRow>()
        return results.map((row) => ({
            id: row.id,
            name: `${row.first_name} ${row.last_name}`,
            city: row.city,
            sentAt: new Date(row.sent_at),
            status: row.status,
            sentBefore: row.sent_before === 1,
        }))
    },

    async find(id) {
        const { results } = await database
            .prepare(
                `SELECT *, ${SENT_BEFORE}
                 FROM registrations AS r
                 WHERE id = ?`
            )
            .bind(id)
            .all<RecordRow>()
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
            firstName: row.first_name,
            lastName: row.last_name,
            cpf: row.cpf,
            city: row.city,
            email: row.email,
            phone: row.phone,
            sentAt: new Date(row.sent_at),
            status: row.status,
            note: row.note,
            sentBefore: row.sent_before === 1,
            others: others.results.map((other) => ({
                id: other.id,
                sentAt: new Date(other.sent_at),
                status: other.status,
            })),
        }
    },

    async review(id, { status, note }: Review) {
        const { results } = await database
            .prepare(
                `UPDATE registrations SET status = ?, note = ?
                 WHERE id = ? RETURNING id`
            )
            .bind(status, note, id)
            .all()
        return results.length > 0
    },
})
