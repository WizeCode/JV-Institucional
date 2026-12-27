import { formatCep } from "@/lib/cep"
import { formatCpf } from "@/lib/cpf"
import { formatIsoDate } from "@/lib/date"
import { formatPhone } from "@/lib/phone"
import type { ExportedRegistration } from "@/lib/registration"
import type { RegistrationRecordData } from "@/site/components/sections/registration-record.astro"

/**
 * What the Candidata sent, as the client reads it: the title and the value of
 * each field, in the order of the form.
 */
export function recordValues(
    { fields, answers }: Pick<RegistrationRecordData, "fields" | "answers">,
    record: ExportedRegistration
): [string, string][] {
    const answer = (value: boolean | null) =>
        value === null ? null : value ? answers.yes : answers.no
    const values: [string, string | null][] = [
        [fields.firstName, record.firstName],
        [fields.lastName, record.lastName],
        [fields.birthDate, record.birthDate && formatIsoDate(record.birthDate)],
        [fields.cpf, formatCpf(record.cpf)],
        [fields.address, record.address],
        [fields.zipCode, record.zipCode && formatCep(record.zipCode)],
        [fields.city, record.city],
        [fields.email, record.email],
        [fields.phone, formatPhone(record.phone)],
        [fields.instagram, record.instagram],
        [fields.hasCreditRestriction, answer(record.hasCreditRestriction)],
        [fields.hasDriversLicense, answer(record.hasDriversLicense)],
        [fields.about, record.about],
    ]
    return values.map(([label, value]) => [label, value || answers.missing])
}
