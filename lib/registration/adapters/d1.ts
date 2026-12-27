import { isUnder18 } from "@/lib/date"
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

const answer = (value: number | null) => (value === null ? null : value === 1)

/** An imported one may have a date kept as typed, which says nothing. */
const isMinor = ({ birth_date, sent_at }: SummaryRow) =>
    /^\d{4}-\d{2}-\d{2}$/.test(birth_date ?? "") &&
    isUnder18(birth_date!, new Date(sent_at))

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

    async list(status) {
        const { results } = await database
            .prepare(
                `SELECT id, sent_at, status, first_name, last_name, city,
                        birth_date,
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
            isMinor: isMinor(row),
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
