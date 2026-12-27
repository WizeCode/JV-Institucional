import { phoneDigits } from "@/lib/phone"

/** Lower case, without accents, punctuation or spaces. */
const squash = (value: string) =>
    value
        .normalize("NFD")
        .toLowerCase()
        .replace(/[^a-z0-9]/g, "")

/** A CPF or a phone, however it was written. */
const NUMBER = /^[\d\s().+\/-]+$/

interface Searchable {
    name: string
    city: string
    email: string
    cpf: string
    phone: string
}

/**
 * Whether a Cadastro answers to what was typed: every word of it in the name, in
 * the city or in the e-mail, or the number inside the CPF or the phone.
 * Something with no letter nor digit matches nobody.
 */
export function matcher(search: string) {
    const words = search.split(/\s+/).map(squash).filter(Boolean)
    const digits = NUMBER.test(search) ? search.replace(/\D/g, "") : ""
    // Without the country code, as the phones are kept.
    const phone = digits ? phoneDigits(search).replace(/\D/g, "") : ""
    return (registration: Searchable) =>
        words.length > 0 &&
        ((!!digits && registration.cpf.includes(digits)) ||
            // Empty when only the country code was typed, which is in every one.
            (!!phone && registration.phone.includes(phone)) ||
            [registration.name, registration.city, registration.email]
                .map(squash)
                .some((field) => words.every((word) => field.includes(word))))
}
