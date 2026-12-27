import type { Link } from "@/lib/link"

export interface WhatsappHintData {
    before: string
    link: Link
    after: string
}

/** The other way to reach JadeVine, when the form cannot be sent. */
export function WhatsappHint({ before, link, after }: WhatsappHintData) {
    return (
        <p>
            {before}
            <a
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold underline underline-offset-3"
            >
                {link.label}
            </a>
            {after}
        </p>
    )
}
