/** `new` until the Cadastro is opened in the Painel, and `in_review` from then on. */
export type RegistrationStatus = "new" | "in_review" | "approved" | "rejected"
/** The ones a Cadastro can have after it was opened. */
export type SeenStatus = Exclude<RegistrationStatus, "new">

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
    id: string
    name: string
    city: string
    sentAt: Date
    status: RegistrationStatus
    /** There is an earlier Cadastro with the same CPF. */
    sentBefore: boolean
    /** She was not 18 yet on the day she sent it. */
    isMinor: boolean
}

/** What the client writes in the Análise. Nothing goes back to `new`. */
export interface Review {
    status: SeenStatus
    note: string
}

/**
 * The fields that a Cadastro may not have: the ones sent before the complete
 * form, and the ones brought from the old site.
 */
type LaterFields =
    | "birthDate"
    | "address"
    | "zipCode"
    | "instagram"
    | "hasCreditRestriction"
    | "hasDriversLicense"
    | "about"

/** Everything about one Cadastro. */
export type RegistrationRecord = Omit<
    NewRegistration,
    LaterFields | "policyVersion"
> & { [Field in LaterFields]: NewRegistration[Field] | null } & Pick<
        Review,
        "note"
    > &
    Pick<
        RegistrationSummary,
        "status" | "sentAt" | "sentBefore" | "isMinor"
    > & {
        /**
         * From when the daily routine deletes it, unless it is approved. `null`
         * when the date cannot be read: never.
         */
        deadline: Date | null
        /** The other Cadastros of the same CPF, from the newest to the oldest. */
        others: Pick<RegistrationSummary, "id" | "sentAt" | "status">[]
    }

/** Which Cadastros to show. All of them when nothing is asked. */
export interface RegistrationFilter {
    status?: RegistrationStatus
    /** Name, city, CPF, phone or e-mail, as it was typed. */
    search?: string
    /** Only these, among what the rest lets through. */
    ids?: string[]
}

/** A whole Cadastro, as it goes to the file that the client takes away. */
export type ExportedRegistration = Omit<
    RegistrationRecord,
    "deadline" | "others"
>

/** Where the Cadastros are kept. Every method rejects when the database fails. */
export interface RegistrationStore {
    /** Resolves only after the Cadastro is saved, as new and sent now. */
    add(registration: NewRegistration): Promise<void>
    /** From the newest to the oldest. */
    list(filter?: RegistrationFilter): Promise<RegistrationSummary[]>
    /**
     * What `list` would show, whole, and registers who took it and how many.
     * Nothing comes out without being registered.
     */
    export(
        filter: RegistrationFilter,
        email: string
    ): Promise<ExportedRegistration[]>
    /** `null` when there is no such Cadastro. */
    find(id: string): Promise<RegistrationRecord | null>
    /** The Cadastro was opened: a new one is now in review. */
    markSeen(id: string): Promise<void>
    /** Changes only what comes. `false` when there is no such Cadastro. */
    review(id: string, review: Partial<Review>): Promise<boolean>
    /**
     * Deletes the Cadastro and registers who did it, both or neither. `false`
     * when there is no such Cadastro, and then nothing is registered.
     */
    remove(id: string, email: string): Promise<boolean>
    /**
     * Deletes every Cadastro past its deadline and registers how many. An
     * approved one has no deadline.
     */
    removeExpired(): Promise<void>
}
