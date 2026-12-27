export type RegistrationStatus = "new" | "in_review" | "approved" | "rejected"

/** What the Candidata sent, checked and in the format it is kept in. */
export interface NewRegistration {
    firstName: string
    lastName: string
    cpf: string
    city: string
    email: string
    phone: string
}

/** One line of the list. The CPF stays out of it on purpose (#2). */
export interface RegistrationSummary {
    id: string
    name: string
    city: string
    sentAt: Date
    status: RegistrationStatus
    /** There is an earlier Cadastro with the same CPF. */
    sentBefore: boolean
}

/** What the client writes in the Análise. */
export interface Review {
    status: RegistrationStatus
    note: string
}

/** Everything about one Cadastro. */
export interface RegistrationRecord extends NewRegistration, Review {
    sentAt: Date
    sentBefore: boolean
    /** The other Cadastros of the same CPF, from the newest to the oldest. */
    others: { id: string; sentAt: Date; status: RegistrationStatus }[]
}

/** Where the Cadastros are kept. Every method rejects when the database fails. */
export interface RegistrationStore {
    /** Resolves only after the Cadastro is saved, as new and sent now. */
    add(registration: NewRegistration): Promise<void>
    /** All of them, or the ones of a status, from the newest to the oldest. */
    list(status?: RegistrationStatus): Promise<RegistrationSummary[]>
    /** `null` when there is no such Cadastro. */
    find(id: string): Promise<RegistrationRecord | null>
    /** `false` when there is no such Cadastro. */
    review(id: string, review: Review): Promise<boolean>
}
