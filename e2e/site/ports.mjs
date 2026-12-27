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
/** Simulated third parties: Turnstile and the issuer of Access. */
export const STUB_URL = "http://127.0.0.1:4310"
/** Values the site under test is configured with. */
export const FAKE_TURNSTILE_SECRET = "e2e-fake-turnstile-secret"
export const FAKE_AUDIENCE = "e2e-fake-audience"
/** Everything the local site writes to its log. */
export const SITE_LOG = ".cloudflare/e2e/site.log"
