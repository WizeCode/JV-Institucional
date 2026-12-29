/** Production build. Not the port of the other WizeCode sites. */
export const SITE_URL = "http://127.0.0.1:3300"
/** Preview build of the same code, the one staging publishes. */
export const STAGING_URL = "http://127.0.0.1:3301"
/** Preview build whose database has no tables: every query fails. */
export const NO_DATABASE_URL = "http://127.0.0.1:3302"
/** Production build without the secrets of the form and of the Painel. */
export const INCOMPLETE_URL = "http://127.0.0.1:3303"
/** Production build that was told to trust the simulated issuer. */
export const TEST_ISSUER_URL = "http://127.0.0.1:3304"
/** Preview build whose database stays empty: no test writes to it. */
export const EMPTY_URL = "http://127.0.0.1:3305"
/** Preview build that is not allowed to send to anybody: every e-mail fails. */
export const NO_MAIL_URL = "http://127.0.0.1:3306"
/** Simulated third parties: Turnstile and the issuer of Access. */
export const STUB_URL = "http://127.0.0.1:4310"
/** Values the site under test is configured with. */
export const FAKE_TURNSTILE_SECRET = "e2e-fake-turnstile-secret"
export const FAKE_AUDIENCE = "e2e-fake-audience"
/** Who the site under test writes to. The mailbox is simulated. */
export const MAIL = {
    sender: "avisos@example.com",
    client: "cliente@example.com",
    wizecode: "wizecode@example.com",
}
/** Everything the local site writes to its log. */
export const SITE_LOG = ".cloudflare/e2e/site.log"
/** The CLI only migrates a database that has one. Nothing uses it remotely. */
export const LOCAL_DATABASE_ID = "00000000-0000-4000-8000-000000000000"
