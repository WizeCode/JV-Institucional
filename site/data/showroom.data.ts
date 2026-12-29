import type { ClosingCallData } from "@/site/components/sections/closing-call.astro"
import type { MessageTopData } from "@/site/components/sections/message-top.astro"
import type { ShowroomData } from "@/site/components/sections/showroom.astro"
import type { TextBlockData } from "@/site/components/sections/text-block.astro"
import { showroom as homeShowroom } from "./home.data"

const formLink = { label: "Quero revender", href: "/formulario" }

export const metadata = {
    title: "Revenda de semijoias em Ituiutaba, Uberlândia e região",
    description:
        "A JadeVine entrega maletas de semijoias em consignação para revendedoras de Ituiutaba, Uberlândia, Monte Carmelo e Ribeirão Preto. Conheça o showroom.",
}

export const top: MessageTopData = {
    title: "Revenda semijoias em Ituiutaba e região",
    description:
        "A JadeVine é de Ituiutaba (MG) e trabalha com revendedoras da cidade e de perto dela. As peças vão em consignação, sem pagamento antecipado.",
    link: formLink,
}

export const showroom: ShowroomData = {
    ...homeShowroom,
    id: "onde-fica",
    title: "O showroom, em Ituiutaba",
}

export const cities: TextBlockData = {
    title: "Onde estão as revendedoras",
    paragraphs: ["A maioria das maletas da JadeVine vai para estas cidades:"],
    list: [
        "Ituiutaba (MG)",
        "Uberlândia (MG)",
        "Monte Carmelo (MG)",
        "Ribeirão Preto (SP)",
    ],
}

export const visit: TextBlockData = {
    title: "Para quem é o showroom",
    paragraphs: [
        "O showroom é voltado para quem revende ou quer começar a revender. Nele você vê de perto colares, brincos, pulseiras e anéis e tira as suas dúvidas sobre a consignação.",
        "A maleta pode ser retirada aqui ou entregue na sua casa, de preferência em Ituiutaba e região.",
    ],
    link: {
        label: "Entender como funciona a consignação",
        href: "/revender-semijoias",
    },
}

export const closing: ClosingCallData = {
    title: "Quer revender na sua cidade?",
    description: "Faça o cadastro, e a conversa continua pelo WhatsApp.",
    link: formLink,
}
