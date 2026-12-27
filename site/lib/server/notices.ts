import {
    failureAlert,
    registrationNotice,
    testPrefix,
} from "@/site/data/email.data"
import type { Email } from "@/lib/email"
import type { NewRegistration } from "@/lib/registration"
import { isPreview, readEmailConfig } from "./config"
import { log } from "./log"

/** The codes of the binding, such as `E_RECIPIENT_NOT_ALLOWED`, say no address. */
function failureCode(error: unknown) {
    const { code, name } = (error ?? {}) as { code?: unknown; name?: unknown }
    return String(code ?? name ?? "unknown")
}

/** What was typed stays in its own line. */
const oneLine = (value: string) => value.replace(/\s+/g, " ")

/**
 * Never rejects: an e-mail that fails changes nothing for the Candidata, and only
 * leaves a code in the log.
 */
async function send(
    kind: "notice" | "alert",
    email: Pick<Email, "subject" | "text">
) {
    try {
        // Outside production, nothing reaches JadeVine.
        const config = readEmailConfig(
            kind === "notice" && !isPreview ? "client" : "wizecode"
        )
        if (!config) return
        await config.mailer.send({
            from: config.from,
            to: config.to,
            subject: `${isPreview ? testPrefix : ""}${email.subject}`,
            text: email.text,
        })
    } catch (error) {
        log("email_not_sent", { email: kind, reason: failureCode(error) })
    }
}

/** Tells that a Cadastro arrived: name, city and where to see the rest. */
export function sendRegistrationNotice(
    {
        firstName,
        lastName,
        city,
    }: Pick<NewRegistration, "firstName" | "lastName" | "city">,
    requestUrl: string
) {
    const { subject, name, city: cityLabel, panel } = registrationNotice
    return send("notice", {
        subject,
        text: [
            `${name}: ${oneLine(`${firstName} ${lastName}`)}`,
            `${cityLabel}: ${oneLine(city)}`,
            "",
            `${panel}: ${new URL("/painel", requestUrl)}`,
        ].join("\n"),
    })
}

export const sendFailureAlert = () => send("alert", failureAlert)
