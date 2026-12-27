import { siteContact } from "@/lib/contact"
import logoFull from "@/site/assets/logo.png"
import brandMark from "@/site/assets/brand-mark.png"
import type { FooterData } from "@/site/components/layout/footer.astro"
import type { HeaderData } from "@/site/components/layout/header.astro"

export const skipLink = { label: "Pular para o conteúdo", href: "#conteudo" }

export const header: HeaderData = {
    logo: { image: brandMark, alt: "JadeVine, início", href: "/" },
    menuLabel: "Principal",
    // `#faq` and `#contato` are the names the WordPress site used: links to them
    // are out there.
    menu: [
        { label: "Como funciona", href: "/#como-funciona" },
        { label: "Coleção", href: "/colecao" },
        { label: "Dúvidas", href: "/#faq" },
        { label: "Contato", href: "/#contato" },
    ],
    action: { label: "Quero revender", href: "/formulario" },
    mobileMenu: {
        title: "Menu",
        openLabel: "Abrir menu",
        closeLabel: "Fechar menu",
    },
}

export const footer: FooterData = {
    logo: { image: logoFull, alt: "JadeVine Semijoias, início", href: "/" },
    channels: [
        {
            label: `WhatsApp ${siteContact.whatsapp.display}`,
            href: siteContact.whatsapp.href,
        },
        {
            label: `Instagram ${siteContact.instagram.display}`,
            href: siteContact.instagram.href,
        },
        {
            label: siteContact.address.display,
            href: siteContact.address.href,
        },
    ],
    copyright: "© 2026 JadeVine Semijoias.",
    credit: {
        before: "Desenvolvido por",
        link: {
            label: "WizeCode",
            href: "https://www.instagram.com/wize.code/",
        },
    },
    privacyPolicy: {
        label: "Política de Privacidade",
        href: "/politica-de-privacidade",
    },
}
