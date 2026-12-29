import { siteContact } from "@/lib/contact"
import showroom from "@/site/assets/home/showroom.jpg"
import logoFull from "@/site/assets/logo.png"
import type { BusinessData } from "@/site/components/seo/business-data.astro"

/** The same on every page's `<head>`. */
export const siteMetadata = {
    name: "JadeVine Semijoias",
    /** Shown when a link to the site is shared. */
    shareImage: {
        image: showroom,
        alt: "Showroom da JadeVine Semijoias, com o logo na parede",
    },
}

/** Who the company is, for search engines. Only facts the pages also state. */
export const business: BusinessData = {
    name: siteMetadata.name,
    alternateName: "JadeVine",
    description:
        "Semijoias em consignação para revendedoras: a maleta é entregue sem pagamento antecipado, e a comissão chega a 40%. Showroom em Ituiutaba (MG), com horário marcado pelo WhatsApp.",
    logo: logoFull,
    photo: showroom,
    taxId: "38.614.550/0001-73",
    telephone: siteContact.whatsapp.international,
    address: {
        street: siteContact.address.street,
        city: siteContact.address.city,
        state: siteContact.address.state,
        country: "BR",
    },
    profiles: [siteContact.instagram.href],
}
