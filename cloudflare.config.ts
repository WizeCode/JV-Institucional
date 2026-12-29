import { bindings, defineConfig, triggers } from "cf/config"

/**
 * One Worker: static files, the route that receives the form, the Painel
 * and the daily routine.
 * Staging is its Preview, built by `npm run build:preview`. See
 * docs/OPERATIONS.md.
 *
 * Domains stay out of this file on purpose: with them here, every automatic
 * deploy replaces an existing DNS record without asking.
 */
export default defineConfig(({ isPreview, mode }) => ({
    worker: {
        name: "jadevine-institucional",
        entrypoint: "./site/worker.ts",
        compatibilityDate: "2026-12-17",
        // No public copies in workers.dev.
        workersDev: false,
        previewUrls: false,
        assets: {
            htmlHandling: "drop-trailing-slash",
            notFoundHandling: "404-page",
            // Every route with code must be here. No file has its name, so the
            // address would get the 404 page.
            runWorkerFirst: ["/api/*", "/painel", "/painel/*"],
        },
        // Deletes the Cadastros past their deadline: 03:00 in Brasília. Cloudflare
        // runs no schedule in a Preview.
        triggers: isPreview
            ? []
            : [triggers.scheduled({ schedule: "0 6 * * *" })],
        env: {
            // Decides who may sign the identities of the Painel: `astro dev`
            // counts as Preview.
            SITE_ENVIRONMENT: bindings.text(
                isPreview || mode === "development" ? "preview" : "production"
            ),
            DB: bindings.d1({
                name: isPreview
                    ? "jadevine-cadastros-staging"
                    : "jadevine-cadastros",
                // `cf previews deploy --prebuilt` silently drops a D1 binding
                // without an ID. It comes from a build variable, not from here.
                id: isPreview
                    ? process.env.D1_STAGING_ID
                    : process.env.D1_PRODUCTION_ID,
            }),
            // Declared without a value: this repository is public. Production
            // refuses to deploy if any is missing. A Preview does not check: it
            // publishes, and the form and the Painel answer 503.
            TURNSTILE_SECRET_KEY: bindings.secret(),
            ACCESS_ISSUER: bindings.secret(),
            ACCESS_AUDIENCE: bindings.secret(),
            // The e-mails: who sends, JadeVine and WizeCode. Both recipients
            // are verified destination addresses of the account, which makes
            // sending to them free.
            EMAIL: bindings.sendEmail(),
            NOTICE_SENDER: bindings.secret(),
            NOTICE_RECIPIENT: bindings.secret(),
            ALERT_RECIPIENT: bindings.secret(),
        },
        // The form and the Painel log codes when they fail. Invocation logs stay
        // off: they keep the address and the headers of every visitor.
        observability: {
            logs: { enabled: true, invocationLogs: false },
        },
    },
}))
