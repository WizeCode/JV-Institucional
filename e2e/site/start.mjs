// Builds production and staging and serves both in the Workers runtime, as
// Cloudflare does, with a local database and simulated third parties. Beside
// them go copies with something wrong, one for each address in `ports.mjs`.
//
//   npm run e2e:site                  build and serve
//   npm run e2e:site -- --skip-build  reuse the last builds made by this script
import { spawn } from "node:child_process"
import { createWriteStream } from "node:fs"
import {
    access,
    cp,
    mkdir,
    readFile,
    rename,
    rm,
    writeFile,
} from "node:fs/promises"
import path from "node:path"
import {
    EMPTY_URL,
    FAKE_AUDIENCE,
    FAKE_TURNSTILE_SECRET,
    INCOMPLETE_URL,
    MAIL,
    NO_DATABASE_URL,
    NO_MAIL_URL,
    SITE_LOG,
    SITE_URL,
    STAGING_URL,
    STUB_URL,
    TEST_ISSUER_URL,
} from "./ports.mjs"
import { startStub } from "./stub.mjs"

const BUILD_OUTPUT = ".cloudflare/output"
const WORKER_CONFIG = `${BUILD_OUTPUT}/v1/workers/default/worker.config.json`
/** Every build writes to the same place, so the suite moves its own here. */
const PRODUCTION_ROOT = ".cloudflare/e2e/production"
const STAGING_ROOT = ".cloudflare/e2e/staging"
const NO_DATABASE_ROOT = ".cloudflare/e2e/no-database"
const EMPTY_ROOT = ".cloudflare/e2e/empty"
const NO_MAIL_ROOT = ".cloudflare/e2e/no-mail"
const INCOMPLETE_ROOT = ".cloudflare/e2e/incomplete"
const TEST_ISSUER_ROOT = ".cloudflare/e2e/test-issuer"
/** The CLI only migrates a database that has one. Nothing uses it remotely. */
const LOCAL_DATABASE_ID = "00000000-0000-4000-8000-000000000000"
const skipBuild =
    process.argv.includes("--skip-build") || !!process.env.E2E_SKIP_BUILD

/** What the site writes, for the tests that look for personal data in it. */
await mkdir(path.dirname(SITE_LOG), { recursive: true })
const siteLog = createWriteStream(SITE_LOG)

const children = []
function stop(code) {
    for (const child of children) child.kill()
    process.exit(code)
}
process.on("SIGINT", () => stop(0))
process.on("SIGTERM", () => stop(0))

function run(args, extraEnv = {}) {
    const child = spawn(process.execPath, args, {
        env: {
            ...process.env,
            NODE_ENV: "production",
            CF_SEND_TELEMETRY: "false",
            // Public test key; the widget itself is simulated by each test.
            TURNSTILE_SITE_KEY: "1x00000000000000000000AA",
            ...extraEnv,
        },
        stdio: ["ignore", "pipe", "pipe"],
    })
    for (const output of ["stdout", "stderr"]) {
        child[output].pipe(process[output], { end: false })
        child[output].pipe(siteLog, { end: false })
    }
    children.push(child)
    return child
}

async function finish(child) {
    if ((await new Promise((done) => child.on("exit", done))) !== 0) stop(1)
}

async function build(root, { isPreview }) {
    await finish(
        run(["node_modules/astro/bin/astro.mjs", "build"], {
            CLOUDFLARE_PREVIEW_BUILD: String(isPreview),
        })
    )
    await rm(root, { recursive: true, force: true })
    await mkdir(`${root}/.cloudflare`, { recursive: true })
    await rename(BUILD_OUTPUT, `${root}/${BUILD_OUTPUT}`)
}

/** Another site with the same build. */
async function copyBuild(from, to) {
    await rm(to, { recursive: true, force: true })
    await cp(`${from}/${BUILD_OUTPUT}`, `${to}/${BUILD_OUTPUT}`, {
        recursive: true,
    })
}

/**
 * Puts simulated values in the configuration of a build, where the account keeps
 * the real ones. `null` leaves one out, as in an incomplete configuration.
 */
async function configure(root, changes = {}, emailBinding = {}) {
    const file = `${root}/${WORKER_CONFIG}`
    const config = JSON.parse(await readFile(file, "utf8"))
    const values = {
        TURNSTILE_SECRET_KEY: FAKE_TURNSTILE_SECRET,
        TURNSTILE_VERIFY_URL: `${STUB_URL}/siteverify`,
        ACCESS_ISSUER: STUB_URL,
        ACCESS_AUDIENCE: FAKE_AUDIENCE,
        NOTICE_SENDER: MAIL.sender,
        NOTICE_RECIPIENT: MAIL.client,
        ALERT_RECIPIENT: MAIL.wizecode,
        ...changes,
    }
    for (const [name, value] of Object.entries(values))
        if (value === null) delete config.env[name]
        else config.env[name] = { type: "text", value }
    config.env.DB.id = LOCAL_DATABASE_ID
    Object.assign(config.env.EMAIL, emailBinding)
    await writeFile(file, JSON.stringify(config))
}

/** Starts from an empty database, with the same migrations as the real one. */
async function migrate(root) {
    const state = `${root}/.cloudflare/state`
    await rm(state, { recursive: true, force: true })
    await finish(
        run([
            "node_modules/cf/bin/cf",
            ...["d1", "migrations", "apply", LOCAL_DATABASE_ID],
            ...["--local", "--persist-to", state],
        ])
    )
}

/** Any answer will do: which pages exist is for the tests to say. */
async function serve(url, root) {
    run(["e2e/site/preview.mjs", url, root]).on("exit", () => {
        console.error(`[e2e] o site em ${url} parou`)
        stop(1)
    })
    for (let attempt = 0; attempt < 120; attempt++) {
        if (await fetch(url).catch(() => null)) return
        await new Promise((done) => setTimeout(done, 250))
    }
    console.error(`${url} não respondeu`)
    stop(1)
}

if (skipBuild) {
    await access(`${PRODUCTION_ROOT}/${BUILD_OUTPUT}`)
    await access(`${STAGING_ROOT}/${BUILD_OUTPUT}`)
} else {
    await build(STAGING_ROOT, { isPreview: true })
    await build(PRODUCTION_ROOT, { isPreview: false })
}
await copyBuild(STAGING_ROOT, NO_DATABASE_ROOT)
await copyBuild(STAGING_ROOT, EMPTY_ROOT)
await copyBuild(STAGING_ROOT, NO_MAIL_ROOT)
await copyBuild(PRODUCTION_ROOT, INCOMPLETE_ROOT)
await copyBuild(PRODUCTION_ROOT, TEST_ISSUER_ROOT)

await startStub()
await configure(STAGING_ROOT)
await configure(NO_DATABASE_ROOT)
await configure(EMPTY_ROOT)
await configure(
    NO_MAIL_ROOT,
    {},
    { allowedDestinationAddresses: ["ninguem@example.com"] }
)
// An address that belongs to nobody: the tests never reach it.
const ACCESS_ISSUER = "https://e2e-teste.cloudflareaccess.com"
await configure(PRODUCTION_ROOT, { ACCESS_ISSUER })
await configure(INCOMPLETE_ROOT, {
    ACCESS_ISSUER,
    TURNSTILE_SECRET_KEY: null,
    ACCESS_AUDIENCE: null,
})
await configure(TEST_ISSUER_ROOT)
for (const root of [
    STAGING_ROOT,
    EMPTY_ROOT,
    NO_MAIL_ROOT,
    PRODUCTION_ROOT,
    INCOMPLETE_ROOT,
    TEST_ISSUER_ROOT,
])
    await migrate(root)

// One at a time: together, they fight for the same debugger port.
await serve(STAGING_URL, STAGING_ROOT)
await serve(NO_DATABASE_URL, NO_DATABASE_ROOT)
await serve(EMPTY_URL, EMPTY_ROOT)
await serve(NO_MAIL_URL, NO_MAIL_ROOT)
await serve(INCOMPLETE_URL, INCOMPLETE_ROOT)
await serve(TEST_ISSUER_URL, TEST_ISSUER_ROOT)
// Last: `run.mjs` takes this address answering as everything being ready.
await serve(SITE_URL, PRODUCTION_ROOT)
console.log(`[e2e] pronto: produção ${SITE_URL}, homologação ${STAGING_URL}`)
process.send?.("ready")
