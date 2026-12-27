import { CONSENT_COOKIE } from "./config"

/**
 * Whether marketing is accepted right now, in this tab or in any other. Reads
 * the format of vanilla-cookieconsent without loading it.
 */
export function hasMarketingConsent() {
    try {
        const cookie = document.cookie
            .split("; ")
            .find((item) => item.startsWith(`${CONSENT_COOKIE}=`))
        const value = cookie!.slice(CONSENT_COOKIE.length + 1)
        const { categories } = JSON.parse(decodeURIComponent(value))
        return categories.includes("marketing")
    } catch {
        return false
    }
}
