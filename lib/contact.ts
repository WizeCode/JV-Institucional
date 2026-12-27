/** Single source of the company's contact channels. */

/** As the visitor reads it. Every WhatsApp link is made from it. */
const PHONE = "34 98434-5298"
const STREET = "Av. Minas Gerais, 1017"
const ADDRESS = `${STREET}, Ituiutaba (MG)`

/** WhatsApp link with the message already filled in. */
export function whatsappUrl(message: string): string {
    const number = `55${PHONE.replace(/\D/g, "")}`
    return `https://wa.me/${number}?text=${encodeURIComponent(message)}`
}

export const siteContact = {
    whatsapp: { display: PHONE, href: whatsappUrl("Olá, JadeVine!") },
    instagram: {
        display: "@jadevinesemijoia",
        href: "https://www.instagram.com/jadevinesemijoia/",
    },
    address: {
        display: ADDRESS,
        street: STREET,
        href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`JadeVine Semijoias, ${ADDRESS}`)}`,
    },
}
