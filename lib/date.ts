import { applyPattern } from "./mask"

/** A year before this one is a typing mistake. */
const FIRST_BIRTH_YEAR = 1900

/** `2026-12-27`: the day it is now where JadeVine is. */
const today = () =>
    new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Sao_Paulo",
    }).format(new Date())

/** `1990-05-20` → `20/05/1990`. */
export const formatIsoDate = (value: string) =>
    value.replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1")

/** `20/05/1990`, also while it is being typed. */
export const formatDate = (value: string) =>
    // Autofill may give the date the other way round.
    applyPattern(formatIsoDate(value.trim()), "00/00/0000")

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
    return exists && Number(year) >= FIRST_BIRTH_YEAR && iso <= today()
        ? iso
        : null
}
