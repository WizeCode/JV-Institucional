/**
 * Meta's snippet, without the parts the site does not use. No data about the
 * visitor is ever passed to it: keep it that way.
 */
const SCRIPT = "https://connect.facebook.net/en_US/fbevents.js"

interface Fbq {
    (...call: unknown[]): void
    callMethod?: (...call: unknown[]) => void
    queue: unknown[][]
    loaded: boolean
    version: string
}

declare global {
    interface Window {
        /** Exists only after the visitor accepts marketing cookies. */
        fbq?: Fbq
        _fbq?: Fbq
    }
}

export function loadMetaPixel(id: string) {
    if (window.fbq) return
    const fbq: Fbq = Object.assign(
        (...call: unknown[]) => {
            if (fbq.callMethod) fbq.callMethod(...call)
            else fbq.queue.push(call)
        },
        { queue: [] as unknown[][], loaded: true, version: "2.0" }
    )
    window.fbq = window._fbq = fbq

    // Before `init`: keeps the Pixel from reading clicks, links and the page on
    // its own. The WhatsApp link of the form carries the Candidata's name.
    fbq("set", "autoConfig", false, id)
    fbq("init", id)
    fbq("track", "PageView")

    const script = document.createElement("script")
    script.async = true
    script.src = SCRIPT
    document.head.append(script)
}
