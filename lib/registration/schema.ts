import { z } from "zod"
import { cepDigits, isCep } from "@/lib/cep"
import { cpfDigits, isCpf } from "@/lib/cpf"
import { birthDateToIso } from "@/lib/date"
import { isBrazilianPhone, phoneDigits } from "@/lib/phone"

/** Why a field was refused. The text of each one is in the form's `.data.ts`. */
export type FieldProblem = "required" | "invalid" | "tooLong"
const problem = (code: FieldProblem) => code

const text = (max: number) =>
    z.string().trim().min(1, problem("required")).max(max, problem("tooLong"))

/** A question of yes or no, with nothing chosen at first. */
const yesOrNo = z
    .enum(["yes", "no"], problem("required"))
    .transform((answer) => answer === "yes")

/** The same rules in the browser and in the server. */
export const registrationSchema = z.object({
    firstName: text(100),
    lastName: text(100),
    birthDate: text(20).transform((value, context) => {
        const iso = birthDateToIso(value)
        if (iso) return iso
        context.addIssue({ code: "custom", message: problem("invalid") })
        return z.NEVER
    }),
    cpf: text(20).refine(isCpf, problem("invalid")).transform(cpfDigits),
    address: text(200),
    zipCode: text(12).refine(isCep, problem("invalid")).transform(cepDigits),
    city: text(100),
    email: text(254).pipe(z.email(problem("invalid"))),
    phone: text(30)
        .refine(isBrazilianPhone, problem("invalid"))
        .transform(phoneDigits),
    instagram: text(100),
    hasCreditRestriction: yesOrNo,
    hasDriversLicense: yesOrNo,
    // The only field that may be left empty.
    about: z.string().trim().max(2000, problem("tooLong")).default(""),
    consent: z.boolean().refine(Boolean, problem("required")),
})

/** What the Candidata fills in. */
export type RegistrationValues = z.input<typeof registrationSchema>
/** The same data checked and in the format it is kept in. */
export type RegistrationData = z.output<typeof registrationSchema>

export const NOTE_MAX = 5000

export const statusSchema = z.enum(["new", "in_review", "approved", "rejected"])

/** What the Painel sends to save the Análise. */
const reviewSchema = z.object({
    // Only opening the Cadastro takes it out of `new`, and nothing takes it back.
    status: statusSchema.exclude(["new"]),
    // A form sends each line break as two characters; the field counts one.
    note: z
        .string()
        .transform((value) => value.replaceAll("\r\n", "\n"))
        .pipe(z.string().max(NOTE_MAX)),
})

/** One change in the Análise: the status, the Observação or both. */
export const reviewChangeSchema = reviewSchema
    .partial()
    .refine((change) => Object.keys(change).length > 0)
