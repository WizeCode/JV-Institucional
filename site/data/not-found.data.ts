import type { NotFoundData } from "@/site/components/templates/not-found.astro"

export const metadata = { title: "Página não encontrada - JadeVine Semijoias" }

export const content: NotFoundData = {
    title: "Opa! Essa página não pode ser encontrada.",
    description: "Parece que nada foi encontrado neste local.",
    link: { label: "Voltar para o início", href: "/" },
}
