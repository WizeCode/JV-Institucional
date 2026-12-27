import type {
    NewRegistration,
    RegistrationStatus,
    RegistrationStore,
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
}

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

    async list() {
        const { results } = await database
            .prepare(
                `SELECT id, sent_at, status, first_name, last_name, city
                 FROM registrations
                 ORDER BY sent_at DESC, rowid DESC`
            )
            .bind()
            .all<SummaryRow>()
        return results.map((row) => ({
            id: row.id,
            name: `${row.first_name} ${row.last_name}`,
            city: row.city,
            sentAt: new Date(row.sent_at),
            status: row.status,
        }))
    },
})
