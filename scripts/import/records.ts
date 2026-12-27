import { cepDigits } from "@/lib/cep"
import { cpfDigits } from "@/lib/cpf"
import { birthDateToIso } from "@/lib/date"
import { registrationSchema } from "@/lib/registration/schema"
import { phoneDigits } from "@/lib/phone"

/** The columns of the export: how each one is recognized by its title. */
const COLUMNS = {
    name: /^(nome|names?|input_name)$/,
    lastName: /^(sobrenome|last name)$/,
    birthDate: /nascimento/,
    cpf: /^cpf$/,
    address: /^endereco$/,
    zipCode: /^cep$/,
    city: /^cidade$/,
    email: /^e-?mail$/,
    phone: /^(telefone|whatsapp)/,
    instagram: /^instagram$/,
    hasCreditRestriction: /restricao/,
    hasDriversLicense: /cnh/,
    about: /sobre voce/,
    // The last ones come in Portuguese, the language of the site.
    id: /^(submission id|entry_id|id de envio)$/,
    sentAt: /^(submission create date|created_at|data de criacao do envio)$/,
    status: /^(submission status|entry_status|status de assinatura)$/,
    // Known and not kept: the new table has the version of the new Política.
    consent: /(politica de privacidade|termos e condicoes)/,
}
type Column = keyof typeof COLUMNS

/** Without any of these, something of the Cadastro would be silently lost. */
const REQUIRED: [Column, string][] = [
    ["id", "ID de envio"],
    ["sentAt", "Data de criação do envio"],
    ["name", "Nome"],
    ["birthDate", "Data de nascimento"],
    ["cpf", "CPF"],
    ["address", "Endereço"],
    ["zipCode", "CEP"],
    ["city", "Cidade"],
    ["email", "E-mail"],
    ["phone", "Telefone"],
    ["instagram", "Instagram"],
    ["hasCreditRestriction", "restrição (SPC/Serasa)"],
    ["hasDriversLicense", "CNH"],
    ["about", "Conte-nos um pouco mais sobre você!"],
]

/** From this many on, the first line is surely of titles and not of data. */
const SURELY_A_HEADER = 5

const plain = (value: string) =>
    value
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .trim()
        .toLowerCase()

/** Fluent Forms puts a `'` before what a spreadsheet would take as a formula. */
const clean = (value: string) => value.replace(/^'(?=[=+\-@\t\r\n])/, "").trim()

/** Keeps the digits; a value with words stays as it came, so nothing is lost. */
const digitsOr = (digits: (value: string) => string, value: string) =>
    /\p{Letter}/u.test(value) ? value : digits(value) || value

const wallClock = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
    dateStyle: "short",
    timeStyle: "medium",
})
/** How far the clock of Brasília was from UTC at an instant. */
const offsetAt = (time: number) =>
    Date.parse(`${wallClock.format(time).replace(" ", "T")}Z`) - time

/**
 * The date of the export is the time of the site, which is that of Brasília,
 * with daylight saving time until 2019.
 */
function instant(value: string) {
    const match =
        /^(?:(\d{4})-(\d{2})-(\d{2})|(\d{1,2})\/(\d{1,2})\/(\d{4}))[ T](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(
            value
        )
    if (!match) return null
    const [, y1, m1, d1, d2, m2, y2, hour, minute, second = "00"] = match
    const two = (part: string) => part.padStart(2, "0")
    const day = `${y1 ?? y2}-${two(m1 ?? m2)}-${two(d1 ?? d2)}`
    const asUtc = Date.parse(`${day}T${two(hour)}:${minute}:${second}Z`)
    // A day that does not exist rolls over to another one.
    if (Number.isNaN(asUtc) || !new Date(asUtc).toISOString().startsWith(day))
        return null
    return new Date(asUtc - offsetAt(asUtc - offsetAt(asUtc))).toISOString()
}

/** The options of the two questions of the old form, and nothing else. */
function answer(value: string) {
    if (/^sim(, sou habilitado)?$/.test(plain(value))) return "yes"
    if (/^nao( sou habilitado)?$/.test(plain(value))) return "no"
    return undefined
}

const yesNoColumn = (value?: "yes" | "no") =>
    value ? (value === "yes" ? "1" : "0") : ""

/** How the summary names each field that the new form would not accept. */
const FIELD_NAMES: Record<string, string> = {
    firstName: "nome",
    lastName: "sobrenome",
    birthDate: "data de nascimento",
    cpf: "CPF",
    address: "endereço",
    zipCode: "CEP",
    city: "cidade",
    email: "e-mail",
    phone: "telefone",
    instagram: "Instagram",
    hasCreditRestriction: "restrição de crédito",
    hasDriversLicense: "CNH",
    about: "texto livre",
}
const PROBLEMS: Record<string, string> = {
    required: "vazio",
    invalid: "inválido",
    tooLong: "longo demais",
}

/**
 * The entries of the old site from this number on still wait for a first look,
 * and come in as new. The ones before come in as in review (#13).
 */
const FIRST_NEW_ENTRY = 171

/** One Cadastro as it goes into the table. Empty is kept as `NULL`. */
export interface ImportRecord {
    /** From the old site, so that running again does not repeat it. */
    id: string
    sentAt: string
    status: "new" | "in_review"
    firstName: string
    lastName: string
    birthDate: string
    cpf: string
    address: string
    zipCode: string
    city: string
    email: string
    phone: string
    instagram: string
    hasCreditRestriction: "1" | "0" | ""
    hasDriversLicense: "1" | "0" | ""
    about: string
}

export interface Reading {
    records: ImportRecord[]
    /** Titles of columns that are not brought. */
    ignoredColumns: string[]
    /**
     * Where each problem is: numbers of the lines, as a spreadsheet counts
     * them, or of the entries in the old site.
     */
    refusedByTheNewForm: Map<string, number[]>
    discarded: number[]
    withoutDateOrId: number[]
    repeated: number[]
    malformed: number[]
}

export type ReadingResult =
    | Reading
    | {
          missingColumns: string[]
          unknownColumns: string[]
          isMissingDateOrId: boolean
      }

export function readRecords(
    [header = [], ...rows]: string[][],
    { numberByEntry = false } = {}
): ReadingResult {
    const columns: Partial<Record<Column, number>> = {}
    const unknown: string[] = []
    header.forEach((title, index) => {
        const name = (Object.keys(COLUMNS) as Column[]).find(
            (column) =>
                columns[column] === undefined &&
                COLUMNS[column].test(plain(clean(title)))
        )
        if (name) columns[name] = index
        else unknown.push(title)
    })
    const missing = REQUIRED.filter(([column]) => columns[column] === undefined)
    // A file without a header would have personal data here.
    const unknownColumns =
        Object.keys(columns).length < SURELY_A_HEADER ? [] : unknown
    if (missing.length)
        return {
            missingColumns: missing.map(([, title]) => title),
            unknownColumns,
            isMissingDateOrId: missing.some(
                ([column]) => column === "id" || column === "sentAt"
            ),
        }

    const reading: Reading = {
        records: [],
        ignoredColumns: unknownColumns,
        refusedByTheNewForm: new Map(),
        discarded: [],
        withoutDateOrId: [],
        repeated: [],
        malformed: [],
    }
    const seen = new Set<string>()
    rows.forEach((row, index) => {
        const read = (column: Column) => clean(row[columns[column] ?? -1] ?? "")
        if (row.every((value) => !value.trim())) return
        const line =
            (numberByEntry && Number(read("id"))) ||
            index + (numberByEntry ? 1 : 2)
        // Read by position, a shifted line would mix up the fields.
        if (row.length !== header.length)
            return void reading.malformed.push(line)
        // What the client threw away in the old site does not come back.
        if (/^(trashed|trash|spam)$/.test(plain(read("status"))))
            return void reading.discarded.push(line)
        const id = read("id")
        const sentAt = instant(read("sentAt"))
        if (!/^\d+$/.test(id) || !sentAt)
            return void reading.withoutDateOrId.push(line)
        if (seen.has(id)) return void reading.repeated.push(line)
        seen.add(id)

        let firstName = read("name")
        let lastName = read("lastName")
        // One column, or one field of the two, may hold the whole name.
        if (!lastName) {
            const [first = "", ...rest] = firstName.split(/\s+/)
            firstName = first
            lastName = rest.join(" ")
        }
        const credit = answer(read("hasCreditRestriction"))
        const license = answer(read("hasDriversLicense"))
        const { error } = registrationSchema.safeParse({
            firstName,
            lastName,
            birthDate: read("birthDate"),
            cpf: read("cpf"),
            address: read("address"),
            zipCode: read("zipCode"),
            city: read("city"),
            email: read("email"),
            phone: read("phone"),
            instagram: read("instagram"),
            hasCreditRestriction: credit,
            hasDriversLicense: license,
            about: read("about"),
            consent: true,
        })
        for (const { path, message } of error?.issues ?? []) {
            const field = String(path[0])
            // An answer that is there, but is none of the options.
            const isUnknown = message === "required" && !!read(field as Column)
            const problem = PROBLEMS[isUnknown ? "invalid" : message]
            const reason = `${FIELD_NAMES[field]} (${problem})`
            const lines = reading.refusedByTheNewForm.get(reason) ?? []
            reading.refusedByTheNewForm.set(reason, [...lines, line])
        }

        reading.records.push({
            id: `wp-${id}`,
            sentAt,
            status: Number(id) >= FIRST_NEW_ENTRY ? "new" : "in_review",
            firstName,
            lastName,
            // What is not a date, as a year of two digits, stays as typed.
            birthDate: birthDateToIso(read("birthDate")) ?? read("birthDate"),
            cpf: digitsOr(cpfDigits, read("cpf")),
            address: read("address"),
            zipCode: digitsOr(cepDigits, read("zipCode")),
            city: read("city"),
            email: read("email"),
            phone: digitsOr(phoneDigits, read("phone")),
            instagram: read("instagram"),
            hasCreditRestriction: yesNoColumn(credit),
            hasDriversLicense: yesNoColumn(license),
            about: read("about").replaceAll("\r\n", "\n"),
        })
    })
    return reading
}
