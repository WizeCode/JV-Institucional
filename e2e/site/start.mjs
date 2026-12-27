// Builds the site and serves it in the Workers runtime, as Cloudflare does.
//
//   npm run e2e:site                  build and serve
//   npm run e2e:site -- --skip-build  serve the last build
import { preview, build } from "astro"
import { SITE_URL } from "./ports.mjs"

const skipBuild =
    process.argv.includes("--skip-build") || !!process.env.E2E_SKIP_BUILD

if (!skipBuild) await build({})
// Not the CLI: it moves to the background when an AI agent runs it.
const { hostname, port } = new URL(SITE_URL)
await preview({ server: { host: hostname, port: Number(port) } })
for (let attempt = 0; !(await fetch(SITE_URL).catch(() => null)); attempt++) {
    if (attempt === 120) throw new Error(`${SITE_URL} não respondeu`)
    await new Promise((done) => setTimeout(done, 250))
}
console.log(`[e2e] pronto: ${SITE_URL}`)
process.send?.("ready")
