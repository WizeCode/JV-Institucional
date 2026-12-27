// Simulated third parties: Turnstile and the issuer of Cloudflare Access.
import { createServer } from "node:http"
import { exportJWK, generateKeyPair, SignJWT } from "jose"
import { FAKE_AUDIENCE, FAKE_TURNSTILE_SECRET, STUB_URL } from "./ports.mjs"

const KEY_ID = "e2e"
const usedTokens = new Set()
const [accessKey, strangerKey] = await Promise.all(
    [1, 2].map(() => generateKeyPair("RS256"))
)

async function readBody(request) {
    const chunks = []
    for await (const chunk of request) chunks.push(chunk)
    return Buffer.concat(chunks).toString("utf8")
}

function reply(response, status, data = {}) {
    response.writeHead(status, { "Content-Type": "application/json" })
    response.end(JSON.stringify(data))
}

/** A token that makes the check itself fail, as in an outage. */
const DOWN_TOKEN = "down"

/** Like the real one: refuses a wrong secret, and a token seen before. */
function verifyToken(body) {
    const form = new URLSearchParams(body)
    const token = form.get("response") ?? ""
    if (form.get("secret") !== FAKE_TURNSTILE_SECRET)
        return { success: false, "error-codes": ["invalid-input-secret"] }
    if (!token.startsWith("valid-"))
        return { success: false, "error-codes": ["invalid-input-response"] }
    if (usedTokens.has(token))
        return { success: false, "error-codes": ["timeout-or-duplicate"] }
    usedTokens.add(token)
    return { success: true }
}

/**
 * Signs what Access puts in `Cf-Access-Jwt-Assertion`. Each option spoils one
 * part of it: `claims` replaces what it says, or leaves it out with `null`, and
 * `isForged` signs with a key that the issuer does not publish.
 */
function signIdentity({ claims = {}, isForged = false }) {
    const now = Math.floor(Date.now() / 1000)
    const content = {
        iss: STUB_URL,
        aud: [FAKE_AUDIENCE],
        email: "analise@example.com",
        type: "app",
        iat: now,
        nbf: now,
        exp: now + 60 * 60,
        ...claims,
    }
    for (const [name, value] of Object.entries(content))
        if (value === null) delete content[name]
    return new SignJWT(content)
        .setProtectedHeader({ alg: "RS256", kid: KEY_ID })
        .sign((isForged ? strangerKey : accessKey).privateKey)
}

async function handle(request, response) {
    const { pathname } = new URL(request.url, STUB_URL)

    if (pathname === "/cdn-cgi/access/certs") {
        const jwk = await exportJWK(accessKey.publicKey)
        return reply(response, 200, {
            keys: [{ ...jwk, kid: KEY_ID, alg: "RS256", use: "sig" }],
        })
    }

    const body = await readBody(request)
    if (request.method !== "POST") return reply(response, 404)

    if (pathname === "/control/identity")
        return reply(response, 200, {
            token: await signIdentity(JSON.parse(body)),
        })

    if (pathname === "/siteverify") {
        if (new URLSearchParams(body).get("response") === DOWN_TOKEN)
            return reply(response, 500)
        return reply(response, 200, verifyToken(body))
    }

    reply(response, 404)
}

export function startStub() {
    const { hostname, port } = new URL(STUB_URL)
    const server = createServer((request, response) => {
        handle(request, response).catch((error) => {
            console.error("[stub]", error)
            if (!response.headersSent) reply(response, 400)
        })
    })
    return new Promise((resolve, reject) => {
        server.once("error", reject)
        server.listen(Number(port), hostname, () => resolve(server))
    })
}
