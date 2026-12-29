export type ConsentCategory = "marketing"

/** The visitor's choice about cookies, whatever library keeps it. */
export interface Consent {
    hasChoice(): boolean
    choose(answer: "accept" | "refuse"): void
}

export interface ConsentStore extends Consent {
    /** On this host and on every domain above it, where tags usually write. */
    eraseCookies(names: RegExp): void
}

/** Called only when the choice is new or different, never on page load. */
export type ChoiceListener = (choice: {
    accepted: ConsentCategory[]
    /** Something accepted before no longer is. */
    revoked: boolean
}) => void
