import cloudflare from "@astrojs/cloudflare"
import react from "@astrojs/react"
import { defineConfig, envField, fontProviders } from "astro/config"
import { edgeRules } from "./site/integrations/edge-rules"
import { publishCheck } from "./site/integrations/publish-check"
import { sitemap } from "./site/integrations/sitemap"

// Production takes its key from the environment of the build. Everything else
// uses the official test key, which goes with the test secret of the Preview.
// https://developers.cloudflare.com/turnstile/troubleshooting/testing/
const isProductionBuild =
    process.argv.includes("build") &&
    process.env.CLOUDFLARE_PREVIEW_BUILD !== "true"

/** The site lives in `site/`. See AGENTS.md. */
export default defineConfig({
    site: "https://www.jadevine.com.br",
    srcDir: "./site",
    output: "static",
    // `politica-de-privacidade.html`, not `politica-de-privacidade/index.html`:
    // the Worker serves it without the slash and without redirecting. Must agree
    // with `htmlHandling` in cloudflare.config.ts.
    trailingSlash: "never",
    build: { format: "file" },
    // Images are optimized by Sharp during the build, not by the Worker.
    adapter: cloudflare({ imageService: "compile" }),
    // Not used; without this the adapter creates a KV namespace on deploy.
    session: false,
    integrations: [react(), sitemap(), edgeRules(), publishCheck()],
    env: {
        schema: {
            TURNSTILE_SITE_KEY: envField.string({
                context: "client",
                access: "public",
                default: isProductionBuild ? "" : "1x00000000000000000000AA",
            }),
        },
    },
    fonts: [
        {
            provider: fontProviders.local(),
            name: "Gabarito",
            cssVariable: "--font-gabarito",
            fallbacks: ["sans-serif"],
            options: {
                variants: [
                    {
                        weight: "400 900",
                        style: "normal",
                        src: ["./site/assets/fonts/gabarito-latin.woff2"],
                    },
                ],
            },
        },
    ],
})
