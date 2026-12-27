import { handle } from "@astrojs/cloudflare/handler"
import { applyRetention } from "./lib/server/retention"

/** What Cloudflare calls: a visit, or the schedule of `cloudflare.config.ts`. */
export default {
    fetch: handle,
    scheduled: applyRetention,
}
