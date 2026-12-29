/**
 * The rows of a CSV. Fluent Forms separates with a comma; a file saved again by
 * Excel in Portuguese comes with a semicolon, so the header line says which.
 */
export function parseCsv(text: string) {
    const header = text.slice(0, text.search(/\r|\n|$/))
    const separator =
        header.split(";").length > header.split(",").length ? ";" : ","

    const rows: string[][] = []
    let row: string[] = []
    let value = ""
    let isQuoted = false
    for (let index = 0; index < text.length; index++) {
        const character = text[index]
        if (isQuoted) {
            if (character !== '"') value += character
            else if (text[index + 1] === '"') value += text[++index]
            else isQuoted = false
        } else if (character === '"' && value === "") isQuoted = true
        else if (character === separator) {
            row.push(value)
            value = ""
        } else if (character === "\n" || character === "\r") {
            if (character === "\r" && text[index + 1] === "\n") index++
            rows.push([...row, value])
            row = []
            value = ""
        } else value += character
    }
    // A quote left open would swallow the rest of the file into one field.
    if (isQuoted) return null
    if (row.length || value) rows.push([...row, value])
    return rows
}
