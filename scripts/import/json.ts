/** The names that the fields have in the form of the old site, and their titles. */
const FIELDS = {
    input_mask_1: "Data de nascimento",
    input_mask: "CPF",
    input_text: "Endereço",
    input_text_1: "CEP",
    input_text_2: "Cidade",
    email: "E-mail",
    input_mask_2: "Telefone",
    input_mask_3: "Instagram",
    input_radio_1: "Restrição SPC/Serasa",
    input_radio: "Possui CNH",
    description: "Conte-nos um pouco mais sobre você!",
}

interface Entry {
    id?: unknown
    created_at?: unknown
    status?: unknown
    response?: Record<string, unknown>
}

type Column = [title: string, value: (entry: Entry) => string]

const text = (value: unknown) =>
    typeof value === "string" || typeof value === "number" ? String(value) : ""

const answerColumn = (title: string, field: string): Column => [
    title,
    (entry) => text(entry?.response?.[field]),
]

const namePart = (entry: Entry, part: string) =>
    text((entry?.response?.names as Record<string, unknown>)?.[part])

const NAME_COLUMNS: Column[] = [
    [
        "Nome",
        (entry) =>
            `${namePart(entry, "first_name")} ${namePart(entry, "middle_name")}`.trim(),
    ],
    ["Sobrenome", (entry) => namePart(entry, "last_name")],
]

/** What WordPress and the form add to the answers, which is not one of them. */
const isInternal = (field: string) =>
    field.startsWith("_") || field === "terms-n-condition"

/**
 * The export of Fluent Forms in JSON, which always has the number and the date
 * of each entry, as the same rows of the CSV. `null` when it is not one.
 *
 * A field that no entry has gets no column, so a file of another form is
 * refused for what is missing instead of coming in blank.
 */
export function parseExportJson(content: string) {
    let entries: Entry[]
    try {
        entries = JSON.parse(content)
        if (!Array.isArray(entries)) return null
    } catch {
        return null
    }

    const found = new Set(
        entries.flatMap((entry) => Object.keys(entry?.response ?? {}))
    )
    const columns: Column[] = [
        ...(found.has("names") ? NAME_COLUMNS : []),
        ...Object.entries(FIELDS)
            .filter(([field]) => found.has(field))
            .map(([field, title]) => answerColumn(title, field)),
        // Fields that the import does not know, to be named in the summary.
        ...[...found]
            .filter(
                (field) =>
                    field !== "names" &&
                    !(field in FIELDS) &&
                    !isInternal(field)
            )
            .map((field) => answerColumn(field, field)),
        ["ID de envio", (entry) => text(entry?.id)],
        ["Data de criação do envio", (entry) => text(entry?.created_at)],
        ["Status de assinatura", (entry) => text(entry?.status)],
    ]
    return [
        columns.map(([title]) => title),
        ...entries.map((entry) => columns.map(([, value]) => value(entry))),
    ]
}
