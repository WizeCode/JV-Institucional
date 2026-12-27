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
