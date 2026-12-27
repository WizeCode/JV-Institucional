import { TURNSTILE_SITE_KEY } from "astro:env/client"
import { env } from "cloudflare:workers"
import {
    createIdentityReader,
    isTrustedIssuer,
    type IdentityReader,
} from "@/lib/identity"
import {
    createRegistrationStore,
    type DatabaseBinding,
    type RegistrationStore,
} from "@/lib/registration"
import { SITEVERIFY } from "@/lib/turnstile/verify"
import { log } from "./log"

/** Set outside the code. Anything may be missing at runtime. */
interface SiteEnv {
    SITE_ENVIRONMENT?: string
    DB?: DatabaseBinding
    TURNSTILE_SECRET_KEY?: string
    /** Only the test suite sets it: no test calls the real Turnstile. */
    TURNSTILE_VERIFY_URL?: string
    /** `https://<team>.cloudflareaccess.com`. */
    ACCESS_ISSUER?: string
    /** The AUD tag of the application in Access. */
    ACCESS_AUDIENCE?: string
}

const bindings = env as unknown as SiteEnv

/** Only what is declared as a Preview gets what a Preview may do. */
export const isPreview = bindings.SITE_ENVIRONMENT === "preview"

/** Logs the names of what is missing. */
function isComplete<Values extends Record<string, unknown>>(
    values: Values
): values is { [Name in keyof Values]: NonNullable<Values[Name]> } & Values {
    const missing = Object.keys(values).filter((name) => !values[name])
    if (missing.length) log("config_missing", { names: missing.join(",") })
    return missing.length === 0
}

/**
 * Everything the form needs to save a Cadastro, or `null` when something is
 * missing. The caller then refuses the submission.
 */
export function readFormConfig(): {
    turnstile: { url: string; secret: string }
    store: RegistrationStore
} | null {
    const { DB, TURNSTILE_SECRET_KEY } = bindings
    // The site key is already in the page, since the build. It is here so that
    // the log tells why nobody can send the form.
    const values = { DB, TURNSTILE_SECRET_KEY, TURNSTILE_SITE_KEY }
    if (!isComplete(values)) return null
    return {
        turnstile: {
            url: bindings.TURNSTILE_VERIFY_URL ?? SITEVERIFY,
            secret: values.TURNSTILE_SECRET_KEY,
        },
        store: createRegistrationStore(values.DB),
    }
}

/** Kept between requests, with the public keys it has already fetched. */
let identityReader: IdentityReader | undefined

/**
 * Everything the Painel needs, or `null` when something is missing or, in
 * production, when the issuer is not Cloudflare. The caller then refuses the
 * request.
 */
export function readPanelConfig(): {
    readIdentity: IdentityReader
    store: RegistrationStore
} | null {
    const { DB, ACCESS_ISSUER, ACCESS_AUDIENCE } = bindings
    const values = { DB, ACCESS_ISSUER, ACCESS_AUDIENCE }
    if (!isComplete(values)) return null
    if (!isPreview && !isTrustedIssuer(values.ACCESS_ISSUER)) {
        log("config_wrong_environment", { names: "ACCESS_ISSUER" })
        return null
    }
    identityReader ??= createIdentityReader({
        issuer: values.ACCESS_ISSUER,
        audience: values.ACCESS_AUDIENCE,
    })
    return {
        readIdentity: identityReader,
        store: createRegistrationStore(values.DB),
    }
}
