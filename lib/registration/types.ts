export type RegistrationStatus = "new" | "in_review" | "approved" | "rejected"

/** What the Candidata sent, checked and in the format it is kept in. */
export interface NewRegistration {
    firstName: string
    lastName: string
    /** `YYYY-MM-DD`. */
    birthDate: string
    cpf: string
    address: string
    zipCode: string
    city: string
    email: string
    phone: string
    instagram: string
    hasCreditRestriction: boolean
    hasDriversLicense: boolean
    /** Empty when the Candidata wrote nothing. */
    about: string
    /** Version of the Política de Privacidade that was accepted. */
    policyVersion: string
}

/** One line of the list. The CPF stays out of it on purpose (#2). */
export interface RegistrationSummary {
    name: string
    city: string
    sentAt: Date
    status: RegistrationStatus
}

/** Where the Cadastros are kept. Every method rejects when the database fails. */
export interface RegistrationStore {
    /** Resolves only after the Cadastro is saved, as new and sent now. */
    add(registration: NewRegistration): Promise<void>
    /** All of them, from the newest to the oldest. */
    list(): Promise<RegistrationSummary[]>
}
