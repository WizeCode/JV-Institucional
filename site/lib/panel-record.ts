import { formatCep } from "@/lib/cep"
import { formatCpf } from "@/lib/cpf"
import { formatIsoDate } from "@/lib/date"
import { formatPhone } from "@/lib/phone"
import type { ExportedRegistration } from "@/lib/registration"
import type { RegistrationRecordData } from "@/site/components/sections/registration-record.astro"

/** A title, a value and whether it needs the whole width. */
export type Fact = [label: string, value: string, isWide?: boolean]

/** What the Candidata sent, as the client reads it, by subject. */
export function recordFacts(
    { fields, answers }: Pick<RegistrationRecordData, "fields" | "answers">,
    record: ExportedRegistration
) {
    const answer = (value: boolean | null) =>
        value === null ? null : value ? answers.yes : answers.no
    const fact = (
        label: string,
        value: string | null,
        isWide = false
    ): Fact => [label, value || answers.missing, isWide]
    return {
        cpf: fact(fields.cpf, formatCpf(record.cpf)),
        contact: [
            fact(fields.phone, formatPhone(record.phone)),
            fact(fields.instagram, record.instagram),
            fact(fields.email, record.email, true),
            fact(fields.address, record.address, true),
            fact(fields.city, record.city),
            fact(fields.zipCode, record.zipCode && formatCep(record.zipCode)),
        ],
        answers: [
            fact(
                fields.hasCreditRestriction,
                answer(record.hasCreditRestriction)
            ),
            fact(fields.hasDriversLicense, answer(record.hasDriversLicense)),
            fact(
                fields.birthDate,
                record.birthDate && formatIsoDate(record.birthDate)
            ),
            fact(fields.about, record.about, true),
        ],
    }
}
