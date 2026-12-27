import { isCep, formatCep } from "@/lib/cep"
import { formatCpf } from "@/lib/cpf"
import { toCsv } from "@/lib/csv"
import { formatIsoDate } from "@/lib/date"
import { formatPhone, isBrazilianPhone } from "@/lib/phone"
import type {
    ExportedRegistration,
    RegistrationStatus,
} from "@/lib/registration"
import { formatDay, formatFullMoment } from "@/site/lib/panel-format"

type Column =
    | "sentAt"
    | "status"
    | "firstName"
    | "lastName"
    | "birthDate"
    | "cpf"
    | "address"
    | "zipCode"
    | "city"
    | "email"
    | "phone"
    | "instagram"
    | "hasCreditRestriction"
    | "hasDriversLicense"
    | "about"
    | "note"
    | "isMinor"
    | "sentBefore"

export interface RegistrationExportData {
    /** Without the day nor `.csv`. */
    fileName: string
    /** The title of each column, in the order of the file. */
    columns: Record<Column, string>
    answers: { yes: string; no: string }
    statuses: Record<RegistrationStatus, string>
}

/** `@ana.silva` alone: the sign would start a formula, and adds nothing. */
const HANDLE = /^@(?=[\w.]+$)/

/** The file of the Cadastros, ready to be downloaded. */
export function exportFile(
    data: RegistrationExportData,
    registrations: ExportedRegistration[]
) {
    const columns = Object.keys(data.columns) as Column[]
    const answer = (value: boolean | null) =>
        value === null ? "" : data.answers[value ? "yes" : "no"]
    const rows = registrations.map((registration) => {
        const { cpf, zipCode, phone, birthDate } = registration
        // Imported ones may bring what is not a whole number: it goes as it is.
        const cells: Record<Column, string> = {
            sentAt: formatFullMoment(registration.sentAt),
            status: data.statuses[registration.status],
            firstName: registration.firstName,
            lastName: registration.lastName,
            birthDate: birthDate ? formatIsoDate(birthDate) : "",
            cpf: /^\d{11}$/.test(cpf) ? formatCpf(cpf) : cpf,
            address: registration.address ?? "",
            zipCode:
                zipCode && isCep(zipCode)
                    ? formatCep(zipCode)
                    : (zipCode ?? ""),
            city: registration.city,
            email: registration.email,
            phone: isBrazilianPhone(phone) ? formatPhone(phone) : phone,
            instagram: (registration.instagram ?? "").replace(HANDLE, ""),
            hasCreditRestriction: answer(registration.hasCreditRestriction),
            hasDriversLicense: answer(registration.hasDriversLicense),
            about: registration.about ?? "",
            note: registration.note,
            isMinor: answer(registration.isMinor),
            sentBefore: answer(registration.sentBefore),
        }
        return columns.map((column) => cells[column])
    })
    const day = formatDay(new Date()).split("/").reverse().join("-")
    return new Response(
        toCsv([columns.map((column) => data.columns[column]), ...rows]),
        {
            headers: {
                "Content-Type": "text/csv; charset=utf-8",
                "Content-Disposition": `attachment; filename="${data.fileName}-${day}.csv"`,
            },
        }
    )
}
