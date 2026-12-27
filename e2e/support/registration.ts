import { randomUUID } from "node:crypto"
import type { APIRequestContext } from "@playwright/test"
import { baseURL } from "./env"
import { acceptsSubmission } from "./submission-guard"

/**
 * What a Candidata fills in. Everything is made up, and the surname is unique:
 * it tells the Cadastros of parallel tests apart.
 */
export const candidate = () => ({
    firstName: "Candidata",
    lastName: `de Teste ${randomUUID()}`,
    // The number used as an example in documentation all over Brazil.
    cpf: "123.456.789-09",
    city: "Cidade de Teste",
    email: "candidata@example.com",
    phone: "(34) 90000-0000",
})
export type Candidate = ReturnType<typeof candidate>

export const fullName = ({ firstName, lastName }: Candidate) =>
    `${firstName} ${lastName}`

/** What the page sends for a valid Cadastro. */
export const body = (change = {}) => ({
    ...candidate(),
    consent: true,
    // The simulated Turnstile accepts it, once.
    token: `valid-${randomUUID()}`,
    ...change,
})

/** Sends a request to the route of the form, without the page. */
export async function post(
    request: APIRequestContext,
    data: object,
    { site = baseURL, headers = {} } = {}
) {
    // The request goes out without the browser, where the isolation is.
    if (!acceptsSubmission(site))
        throw new Error(`Envio de formulário bloqueado para ${site}.`)
    return request.post(`${site}/api/cadastro`, {
        data: JSON.stringify(data),
        headers: {
            Origin: site,
            "Content-Type": "application/json",
            ...headers,
        },
    })
}
