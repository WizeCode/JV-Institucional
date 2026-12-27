/** `12345678909`: only the digits. */
export const cpfDigits = (value: string) => value.replace(/\D/g, "")

/** Each check digit comes from all the ones before it. */
function checkDigit(digits: string) {
    const sum = [...digits].reduce(
        (total, digit, index) =>
            total + Number(digit) * (digits.length + 1 - index),
        0
    )
    return String(((sum * 10) % 11) % 10)
}

/** Checks the number itself, not whether it belongs to someone. */
export function isCpf(value: string) {
    if (!/^[\d\s.-]*$/.test(value)) return false
    const digits = cpfDigits(value)
    // The arithmetic accepts 111.111.111-11 and the like; the tax office does not.
    if (!/^\d{11}$/.test(digits) || /^(\d)\1*$/.test(digits)) return false
    return (
        checkDigit(digits.slice(0, 9)) === digits[9] &&
        checkDigit(digits.slice(0, 10)) === digits[10]
    )
}

/** `123.456.789-09`, or the text as it is when it does not have 11 digits. */
export const formatCpf = (digits: string) =>
    digits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4")
