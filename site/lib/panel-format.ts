/** Dates as the client reads them, in the time of Brasília. */
const timeZone = "America/Sao_Paulo"
const day = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone })
const moment = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone,
})

// In two steps: together, the day and the time come with a comma between them,
// which Excel does not read as a date.
const fullDay = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone,
})
const time = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone })

export const formatDay = (date: Date) => day.format(date)
export const formatMoment = (date: Date) => moment.format(date)
/** `27/12/2026 14:05`. */
export const formatFullMoment = (date: Date) =>
    `${fullDay.format(date)} ${time.format(date)}`
