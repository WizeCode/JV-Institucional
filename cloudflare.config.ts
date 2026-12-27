import { defineConfig } from "cf/config"

/**
 * One Worker for the whole site. Domains stay out of this file on purpose: with
 * them here, every automatic deploy replaces an existing DNS record without
 * asking.
 */
export default defineConfig({
    worker: {
        name: "jadevine-institucional",
        compatibilityDate: "2026-12-17",
        // No public copies in workers.dev.
        workersDev: false,
        previewUrls: false,
        assets: {
            htmlHandling: "drop-trailing-slash",
            notFoundHandling: "404-page",
        },
        // Invocation logs keep the address and the headers of every visitor.
        observability: {
            logs: { enabled: true, invocationLogs: false },
        },
    },
})
