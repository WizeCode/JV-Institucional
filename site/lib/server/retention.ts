import { readRetentionConfig } from "./config"
import { errorName, log } from "./log"

/**
 * Deletes the Cadastros past their deadline. A failure shows in the history of
 * the schedule, in Cloudflare, and the next day tries again.
 */
export async function applyRetention() {
    try {
        const config = readRetentionConfig()
        if (config) return await config.store.removeExpired()
    } catch (error) {
        log("unexpected_error", {
            route: "retention",
            reason: errorName(error),
        })
    }
    // Not the error itself: the runtime would log its message.
    throw new Error("retention_failed")
}
