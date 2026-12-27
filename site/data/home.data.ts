import type { MessageTopData } from "@/site/components/sections/message-top.astro"

export const metadata = {
    title: "JadeVine Semijoias",
    description:
        "Torne-se uma revendedora JadeVine: você recebe a maleta de semijoias em consignação, vende e fica com até 40% de comissão.",
}

/** Only the opening of the approved home page. The rest comes with #5. */
export const hero: MessageTopData = {
    title: "Sua maleta de semijoias, sem pagar nada para começar",
    description:
        "Você recebe as peças em consignação, vende para as suas clientes e fica com até 40% de comissão. O que não vender, devolve ou troca.",
    link: { label: "Quero revender", href: "/formulario" },
}
