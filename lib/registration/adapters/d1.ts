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
    sent_at: string
    status: RegistrationStatus
    first_name: string
    last_name: string
    city: string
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

    async list() {
        const { results } = await database
            .prepare(
                `SELECT sent_at, status, first_name, last_name, city
                 FROM registrations
                 ORDER BY sent_at DESC, rowid DESC`
            )
            .bind()
            .all<SummaryRow>()
        return results.map((row) => ({
            name: `${row.first_name} ${row.last_name}`,
            city: row.city,
            sentAt: new Date(row.sent_at),
            status: row.status,
        }))
    },
})
