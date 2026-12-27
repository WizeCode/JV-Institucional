/** Dates as the client reads them, in the time of Brasília. */
const timeZone = "America/Sao_Paulo"
const day = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone })
const moment = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone,
})

export const formatDay = (date: Date) => day.format(date)
export const formatMoment = (date: Date) => moment.format(date)
