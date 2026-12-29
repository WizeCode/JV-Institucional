/** Single source of the company's contact channels. */

/** As the visitor reads it. Every WhatsApp link is made from it. */
const PHONE = "34 98434-5298"
const STREET = "Av. Minas Gerais, 1017"
const CITY = "Ituiutaba"
const STATE = "MG"
const ADDRESS = `${STREET}, ${CITY} (${STATE})`
const DIGITS = `55${PHONE.replace(/\D/g, "")}`

/** WhatsApp link with the message already filled in. */
export function whatsappUrl(message: string): string {
    return `https://wa.me/${DIGITS}?text=${encodeURIComponent(message)}`
}

export const siteContact = {
    whatsapp: {
        display: PHONE,
        /** With the country code, as machines read it. */
        international: `+${DIGITS}`,
        href: whatsappUrl("Olá, JadeVine!"),
    },
    instagram: {
        display: "@jadevinesemijoia",
        href: "https://www.instagram.com/jadevinesemijoia/",
    },
    address: {
        display: ADDRESS,
        street: STREET,
        city: CITY,
        state: STATE,
        href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`JadeVine Semijoias, ${ADDRESS}`)}`,
    },
}
