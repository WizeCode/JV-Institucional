import { applyPattern } from "./mask"

/** The area codes in use, then nine digits (mobile) or eight (landline). */
const NATIONAL =
    /^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])(9\d{8}|[2-5]\d{7})$/
const NATIONAL_LENGTH = 11

/**
 * `34900000000`: only the digits, with the area code and without the country
 * code of Brazil. A number of another country keeps its `+`, so it never passes
 * as a Brazilian one.
 */
export function phoneDigits(value: string) {
    const digits = value.replace(/\D/g, "")
    if (/^\D*\+/.test(value))
        return digits.startsWith("55") ? digits.slice(2) : `+${digits}`
    // Without the `+`, 55 may be the area code: it only goes when what is left
    // is a whole number.
    const rest = digits.replace(/^55/, "")
    return digits.length > NATIONAL_LENGTH && NATIONAL.test(rest)
        ? rest
        : digits
}

export const isBrazilianPhone = (value: string) =>
    /^[\d\s().+-]*$/.test(value) && NATIONAL.test(phoneDigits(value))

/**
 * `(34) 90000-0000` or `(34) 3000-0000`, also while it is being typed. A number
 * with a country code is left as it is.
 */
export function formatPhone(value: string) {
    if (/^\D*\+/.test(value)) return value
    // After the area code, only a mobile number starts with 9.
    const isMobile = value.replace(/\D/g, "")[2] === "9"
    return applyPattern(value, isMobile ? "(00) 00000-0000" : "(00) 0000-0000")
}

/**
 * WhatsApp of a Candidata with the message already filled in, or `null` when the
 * number cannot have one.
 */
export function phoneWhatsappUrl(digits: string, message: string) {
    const text = `?text=${encodeURIComponent(message)}`
    if (NATIONAL.test(digits)) return `https://wa.me/55${digits}${text}`
    return /^\+\d{8,15}$/.test(digits)
        ? `https://wa.me/${digits.slice(1)}${text}`
        : null
}
