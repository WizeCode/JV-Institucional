import { z } from "zod"
import { cpfDigits, isCpf } from "@/lib/cpf"
import { isBrazilianPhone, phoneDigits } from "@/lib/phone"

/** Why a field was refused. The text of each one is in the form's `.data.ts`. */
export type FieldProblem = "required" | "invalid" | "tooLong"
const problem = (code: FieldProblem) => code

const text = (max: number) =>
    z.string().trim().min(1, problem("required")).max(max, problem("tooLong"))

/** The same rules in the browser and in the server. */
export const registrationSchema = z.object({
    nome: text(100),
    sobrenome: text(100),
    cpf: text(20).refine(isCpf, problem("invalid")).transform(cpfDigits),
    cidade: text(100),
    email: text(254).pipe(z.email(problem("invalid"))),
    telefone: text(30)
        .refine(isBrazilianPhone, problem("invalid"))
        .transform(phoneDigits),
    aceite: z.boolean().refine(Boolean, problem("required")),
})

/** What the Candidata fills in. */
export type RegistrationValues = z.input<typeof registrationSchema>
/** The same data checked and in the format it is kept in. */
export type RegistrationData = z.output<typeof registrationSchema>
