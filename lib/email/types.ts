/** A short e-mail in plain text, to a single person. */
export interface Email {
    from: string
    to: string
    subject: string
    text: string
}

/** Who sends the e-mails of the site. Rejects when the e-mail is refused. */
export interface Mailer {
    send(email: Email): Promise<void>
}
