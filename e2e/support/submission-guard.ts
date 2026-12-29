import {
    INCOMPLETE_URL,
    NO_DATABASE_URL,
    NO_MAIL_URL,
    SITE_URL,
    STAGING_URL,
    TEST_ISSUER_URL,
} from "../site/ports.mjs"

const LOCAL_SITES = [
    SITE_URL,
    STAGING_URL,
    NO_DATABASE_URL,
    NO_MAIL_URL,
    INCOMPLETE_URL,
    TEST_ISSUER_URL,
]

/**
 * Only the sites started by the suite receive a Cadastro. Any other address
 * could be production under another name.
 */
export const acceptsSubmission = (url: string) =>
    LOCAL_SITES.includes(new URL(url).origin)
