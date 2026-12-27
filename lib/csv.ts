/**
 * A first character that makes a spreadsheet read a formula, also in its wide
 * form and after spaces.
 */
const FORMULA = /^\s*[=+\-@＝＋－＠]|^[\t\r\n]/

/** The apostrophe keeps what a visitor wrote as text. */
const cell = (value: string) =>
    `"${(FORMULA.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`

/**
 * The text of a CSV that Excel in Portuguese opens as it is: `;` between the
 * columns and the mark at the start, without which it gets the accents wrong.
 */
export const toCsv = (rows: string[][]) =>
    "\uFEFF" + rows.map((row) => `${row.map(cell).join(";")}\r\n`).join("")
