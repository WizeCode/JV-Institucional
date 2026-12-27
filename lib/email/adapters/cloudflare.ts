import type { Email, Mailer } from "../types"

/** The part of the `send_email` binding of Cloudflare in use here. */
export interface SendEmailBinding {
    send(message: Email): Promise<unknown>
}

export const createCloudflareMailer = (binding: SendEmailBinding): Mailer => ({
    async send(email) {
        await binding.send(email)
    },
})
