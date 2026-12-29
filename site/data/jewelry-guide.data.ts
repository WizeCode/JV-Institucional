import type { ClosingCallData } from "@/site/components/sections/closing-call.astro"
import type { ComparisonTableData } from "@/site/components/sections/comparison-table.astro"
import type { MessageTopData } from "@/site/components/sections/message-top.astro"
import type { PhotoMosaicData } from "@/site/components/sections/photo-mosaic.astro"
import type { TextBlockData } from "@/site/components/sections/text-block.astro"
import { pieces as homePieces } from "./home.data"

export const metadata = {
    title: "Semijoia ou bijuteria: diferenças e cuidados - JadeVine",
    description:
        "Entenda a diferença entre semijoia, bijuteria e joia, e veja como cuidar das peças para o banho durar mais.",
}

export const top: MessageTopData = {
    title: "Semijoia ou bijuteria: qual é a diferença?",
    description:
        "A semijoia recebe um banho de metal nobre, como ouro ou prata. A bijuteria tem um acabamento mais simples.",
    link: { label: "Ver a coleção", href: "/colecao" },
}

export const comparison: ComparisonTableData = {
    title: "Lado a lado",
    description:
        "As duas têm uma base de metal comum. O que muda é a camada por cima. Já a joia é feita do próprio metal nobre.",
    aspectLabel: "O que comparar",
    columns: ["Semijoia", "Bijuteria"],
    rows: [
        {
            aspect: "Acabamento",
            values: ["Banho de metal nobre", "Pintura ou banho muito fino"],
        },
        {
            aspect: "Duração",
            values: ["Maior, com cuidado", "Menor"],
        },
        {
            aspect: "Garantia na JadeVine",
            values: ["Um ano; anéis, seis meses", "Sem garantia"],
        },
    ],
}

export const plating: TextBlockData = {
    title: "O banho das peças da JadeVine",
    paragraphs: [
        "As semijoias da JadeVine têm banho de ouro 18k ou de prata 925, não têm níquel e são hipoalergênicas.",
        "Se uma peça der defeito dentro da garantia, ela é trocada ou recebe um novo banho.",
    ],
}

export const care: TextBlockData = {
    title: "Como cuidar das semijoias",
    paragraphs: ["O banho dura mais com quatro hábitos simples:"],
    list: [
        "Coloque as peças depois do perfume, do creme e da maquiagem.",
        "Tire antes do banho, da piscina, do mar e do exercício.",
        "Passe um pano macio e seco depois de usar.",
        "Guarde cada peça separada, em lugar seco.",
    ],
}

export const pieces: PhotoMosaicData = {
    ...homePieces,
    title: "Algumas das nossas semijoias",
}

export const closing: ClosingCallData = {
    title: "Quer revender semijoias?",
    description: "Você recebe a maleta em consignação, sem pagar nada antes.",
    link: { label: "Como revender", href: "/revender-semijoias" },
}
