/** Who signed in to the Painel. */
export interface Identity {
    email: string
}

export type IdentityCheck =
    | { identity: Identity }
    /** Why it was refused: a code, never what the request brought. */
    | { refusal: string }

/** Tells who made a request, or why it is not known. Never rejects. */
export type IdentityReader = (request: Request) => Promise<IdentityCheck>
