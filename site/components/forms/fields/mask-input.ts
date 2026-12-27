/** Formats an input in place, with the cursor after the same digit. */
export function maskInput(
    input: HTMLInputElement,
    format: (value: string, isAtEnd: boolean) => string
) {
    const { value, selectionStart } = input
    const isAtEnd = selectionStart === null || selectionStart === value.length
    const formatted = format(value, isAtEnd)
    if (formatted === value) return
    input.value = formatted
    // The browser leaves the cursor at the end, where it already was.
    if (isAtEnd) return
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
