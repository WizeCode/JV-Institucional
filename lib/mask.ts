/**
 * Puts the digits of a value in a pattern where `0` stands for a digit. A
 * separator only appears before the digit that follows it, so that it never
 * gets in the way of deleting. A value with too many digits is left as it is:
 * cutting it could turn a wrong number into a valid one.
 */
export function applyPattern(value: string, pattern: string) {
    const digits = value.replace(/\D/g, "")
    if (digits.length > pattern.split("0").length - 1) return value
    let used = 0
    let result = ""
    for (const character of pattern) {
        if (used === digits.length) break
        result += character === "0" ? digits[used++] : character
    }
    return result
}

/** Formats an input in place, with the cursor after the same digit. */
export function maskInput(
    input: HTMLInputElement,
    format: (value: string) => string
) {
    const { value, selectionStart } = input
    const formatted = format(value)
    if (formatted === value) return
    input.value = formatted
    // The browser leaves the cursor at the end, where it already was.
    if (selectionStart === null || selectionStart === value.length) return
    const digitsBefore = value.slice(0, selectionStart).replace(/\D/g, "")
    let position = 0
    for (
        let left = digitsBefore.length;
        left && formatted[position];
        position++
    )
        if (/\d/.test(formatted[position])) left--
    input.setSelectionRange(position, position)
}
