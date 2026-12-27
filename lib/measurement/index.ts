import { hasMarketingConsent } from "@/lib/consent/saved"
import { loadMetaPixel } from "./adapters/meta-pixel"

/** The same Pixel as the WordPress site. */
const META_PIXEL_ID = "1513278866562703"

/** Test visits, in staging or on a machine, must not reach the ad account. */
const HOSTS = ["www.jadevine.com.br", "jadevine.com.br"]

/** Loads the Pixel, only for who accepted and only at the real address. */
export function startMeasurement() {
    if (HOSTS.includes(location.hostname) && hasMarketingConsent())
        loadMetaPixel(META_PIXEL_ID)
}

/** Only after the server confirms that the Cadastro was saved. */
export function trackLead() {
    if (!hasMarketingConsent()) return
    // Accepted in another tab: this one has no Pixel yet.
    startMeasurement()
    window.fbq?.("track", "Lead")
}
