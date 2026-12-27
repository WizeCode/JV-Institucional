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

const text = (value: unknown) =>
    typeof value === "string" || typeof value === "number" ? String(value) : ""

/**
 * The export of Fluent Forms in JSON, which always has the number and the date
 * of each entry, as the same rows of the CSV. `null` when it is not one.
 */
export function parseExportJson(content: string) {
    let entries: Entry[]
    try {
        entries = JSON.parse(content)
        if (!Array.isArray(entries)) return null
    } catch {
        return null
    }
    const rows = entries.map((entry) => {
        const answers = entry?.response ?? {}
        const name = (answers.names ?? {}) as Record<string, unknown>
        return [
            text(name.first_name),
            text(name.last_name),
            ...Object.keys(FIELDS).map((field) => text(answers[field])),
            text(entry?.id),
            text(entry?.created_at),
            text(entry?.status),
        ]
    })
    return [
        [
            "Nome",
            "Sobrenome",
            ...Object.values(FIELDS),
            "ID de envio",
            "Data de criação do envio",
            "Status de assinatura",
        ],
        ...rows,
    ]
}
