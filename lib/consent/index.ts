import { startMeasurement } from "@/lib/measurement"
import { createConsentStore } from "./adapters/vanilla-cookieconsent"
import { hasMarketingConsent } from "./saved"
import type { Consent } from "./types"

/** Cookies of the Meta Pixel. */
const MEASUREMENT_COOKIES = /^_(fbp|fbc)/

/** Reads the saved choice and carries out every new one. */
export async function startConsent(): Promise<Consent> {
    startMeasurement()
    const store = await createConsentStore(({ accepted, revoked }) => {
        if (accepted.length === 0) store.eraseCookies(MEASUREMENT_COOKIES)
        // A Pixel already running only stops with the page.
        if (revoked) location.reload()
        else startMeasurement()
    })

    // The back button can bring back a page from before the choice changed.
    addEventListener("pageshow", ({ persisted }) => {
        if (persisted && window.fbq && !hasMarketingConsent()) location.reload()
    })
    return store
}
