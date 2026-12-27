import { applyPattern } from "./mask"

/** `38300000`: only the digits. */
export const cepDigits = (value: string) => value.replace(/\D/g, "")

export const isCep = (value: string) =>
    /^[\d\s.-]*$/.test(value) && cepDigits(value).length === 8

/** `38300-000`, also while it is being typed. */
export const formatCep = (value: string) => applyPattern(value, "00000-000")
