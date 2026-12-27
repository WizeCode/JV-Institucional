import { readFile } from "node:fs/promises"
import { SITE_LOG } from "../site/ports.mjs"

/**
 * The mailbox is simulated: the local runtime sends nothing. It writes to the log
 * who each e-mail is for and the file that holds its text.
 */
const SENT =
    /send_email binding called with MessageBuilder:\s*From: (.*)\nTo: (.*)\nSubject: (.*)\n\s*Text: (.*)/g

export interface Email {
    from: string
    to: string
    subject: string
    text: string
}

/** Every e-mail sent so far whose subject or text has `value`. */
export async function emailsWith(value: string): Promise<Email[]> {
    const sent = await readSent()
    return sent.filter((email) =>
        `${email.subject}\n${email.text}`.includes(value)
    )
}

export async function readSent(): Promise<Email[]> {
    const log = await readFile(SITE_LOG, "utf8")
    // Without the colors of the terminal.
    const plain = log.replace(/\u001b\[[0-9;]*m/g, "")
    return Promise.all(
        [...plain.matchAll(SENT)].map(async ([, from, to, subject, file]) => ({
            from,
            to,
            subject,
            text: await readFile(file.trim(), "utf8"),
        }))
    )
}
