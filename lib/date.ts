import { applyPattern } from "./mask"

/** A year before this one is a typing mistake. */
const FIRST_BIRTH_YEAR = 1900

/** `2026-12-27`: the day of an instant where JadeVine is. */
const dayOf = (instant: Date) =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
    }).format(instant)

/** Born on 29 February, someone turns 18 on 1 March of a common year. */
export function isUnder18(birthDate: string, at: Date) {
    const day = dayOf(at)
    const adultIfBornBy = `${Number(day.slice(0, 4)) - 18}${day.slice(4)}`
    return birthDate > adultIfBornBy
}

/** `1990-05-20` → `20/05/1990`. */
export const formatIsoDate = (value: string) =>
    value.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1")

/**
 * `20/05/1990`, also while it is being typed. `isAtEnd` is false while something
 * in the middle is being corrected, when nothing may be added.
 */
export function formatDate(value: string, isAtEnd = true) {
    // Autofill may give the date the other way round.
    let date = formatIsoDate(value.trim())
    // A day or a month written with one digit and a slash gets its zero.
    if (isAtEnd) date = date.replace(/(^|\/)(\d)(?=\/)/g, "$10$2")
    return applyPattern(date, "00/00/0000")
}

/**
 * `20/05/1990` → `1990-05-20`. `null` when it is not a day that someone alive
 * may have been born on.
 */
export function birthDateToIso(value: string) {
    const match = /^(\d{2})\/?(\d{2})\/?(\d{4})$/.exec(value.trim())
    if (!match) return null
    const [, day, month, year] = match
    const iso = `${year}-${month}-${day}`
    // A day that does not exist rolls over to another one.
    const date = new Date(`${iso}T00:00:00Z`)
    const exists =
        !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso)
    return exists &&
        Number(year) >= FIRST_BIRTH_YEAR &&
        iso <= dayOf(new Date())
        ? iso
        : null
}
