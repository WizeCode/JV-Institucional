import type { MessageTopData } from "@/site/components/sections/message-top.astro"

export const metadata = {
    title: "Página não encontrada - JadeVine Semijoias",
    description: "Parece que nada foi encontrado neste local.",
}

export const content: MessageTopData = {
    title: "Opa! Essa página não pode ser encontrada.",
    description: "Parece que nada foi encontrado neste local.",
    link: { label: "Voltar para o início", href: "/" },
}
