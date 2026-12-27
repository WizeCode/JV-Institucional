import { createRemoteJWKSet, errors, jwtVerify } from "jose"
import type { IdentityReader } from "../types"

const HEADER = "Cf-Access-Jwt-Assertion"
const CLOUDFLARE_ISSUER = /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/

/** Whether Cloudflare is who signs for this issuer, and not a test. */
export const isCloudflareIssuer = (issuer: string) =>
    CLOUDFLARE_ISSUER.test(issuer)

/**
 * Checks again what Access already checked, so that a mistake in its
 * configuration does not open the Painel. The keys always come from the issuer
 * configured here, never from an address inside the token.
 *
 * https://developers.cloudflare.com/cloudflare-one/access-controls/applications/http-apps/authorization-cookie/validating-json/
 */
export function createAccessReader({
    issuer,
    audience,
}: {
    issuer: string
    audience: string
}): IdentityReader {
    const keys = createRemoteJWKSet(new URL(`${issuer}/cdn-cgi/access/certs`))

    return async (request) => {
        const token = request.headers.get(HEADER)
        if (!token) return { refusal: "missing" }
        try {
            const { payload } = await jwtVerify(token, keys, {
                issuer,
                audience,
                algorithms: ["RS256"],
                // Without a date it would never expire. A service token has no
                // e-mail, and only people use the Painel.
                requiredClaims: ["exp", "email"],
            })
            return typeof payload.email === "string" && payload.email
                ? { identity: { email: payload.email } }
                : { refusal: "without-email" }
        } catch (error) {
            return {
                refusal:
                    error instanceof errors.JOSEError
                        ? error.code
                        : "keys-unavailable",
            }
        }
    }
}
