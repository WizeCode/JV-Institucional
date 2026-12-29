import type { ClosingCallData } from "@/site/components/sections/closing-call.astro"
import type { CommissionTiersData } from "@/site/components/sections/commission-tiers.astro"
import type { FaqData } from "@/site/components/sections/faq.astro"
import type { MessageTopData } from "@/site/components/sections/message-top.astro"
import type { StepsData } from "@/site/components/sections/steps.astro"
import type { TextBlockData } from "@/site/components/sections/text-block.astro"
import { commission as homeCommission, steps as homeSteps } from "./home.data"

const formLink = { label: "Quero revender", href: "/formulario" }

export const metadata = {
    title: "Como revender semijoias em consignação - JadeVine",
    description:
        "Entenda a consignação de semijoias na JadeVine: cadastro, maleta com cerca de 70 peças, acerto, comissão de 20% a 40%, troca e garantia.",
}

export const top: MessageTopData = {
    title: "Como revender semijoias em consignação",
    description:
        "Você recebe as peças antes de pagar por elas, vende para as suas clientes e fica com a comissão. O que não vender, devolve ou troca.",
    link: formLink,
}

export const steps: StepsData = {
    id: "passo-a-passo",
    title: "Como funciona, passo a passo",
    photo: homeSteps.photo,
    steps: [
        {
            title: "Você faz o cadastro",
            description: "Preenche o formulário do site com os seus dados.",
        },
        {
            title: "A resposta vem em até três dias",
            description:
                "A JadeVine analisa o seu perfil e fala com você pelo WhatsApp.",
        },
        {
            title: "Você recebe a maleta",
            description:
                "São cerca de 70 peças, com mostruário, veludo e caixinhas para presente.",
        },
        {
            title: "Vende e faz o acerto",
            description:
                "O acerto é em cerca de 50 dias, e pode variar de 30 a 60. O que não vendeu volta e dá lugar a peças novas.",
        },
    ],
}

export const commission: CommissionTiersData = {
    title: "Quanto você ganha",
    description:
        "A comissão é calculada no acerto, sobre o total que você vendeu no período. Em R$ 800 de vendas, por exemplo, a sua parte é de R$ 240.",
    tiers: homeCommission.tiers,
}

export const comparison: TextBlockData = {
    title: "Consignação ou compra para revender?",
    paragraphs: [
        "Quem compra para revender paga antes e fica com o que não vender. Na consignação, a peça que não saiu volta para a JadeVine.",
        "Em troca, a comissão tem faixas definidas, e a entrega das peças depende da análise do cadastro.",
    ],
}

export const review: TextBlockData = {
    title: "Por que o cadastro passa por análise",
    paragraphs: [
        "As peças são entregues sem pagamento antecipado. Por isso, o cadastro pergunta sobre restrição de crédito e CNH, e a JadeVine pode consultar o seu CPF no SPC/Serasa.",
    ],
    link: {
        label: "Como cuidamos dos seus dados",
        href: "/politica-de-privacidade",
    },
}

export const faq: FaqData = {
    id: "duvidas",
    title: "Dúvidas sobre a consignação",
    questions: [
        {
            question: "Preciso pagar para começar?",
            answer: "Não. Você recebe a maleta sem pagar nada antes e só acerta o que vendeu.",
        },
        {
            question: "Existe venda mínima?",
            answer: "Sim, a partir de R$ 500 por maleta. O valor é flexível: converse com a JadeVine sobre o seu caso, principalmente se você está começando.",
        },
        {
            question: "Como recebo a maleta?",
            answer: "A JadeVine entrega na sua casa, de preferência em Ituiutaba e região. Se preferir, você retira no showroom, em Ituiutaba.",
        },
        {
            question: "E se uma peça der defeito?",
            answer: "As semijoias têm um ano de garantia, e os anéis, seis meses. Nesse prazo, a peça com defeito é trocada ou recebe um novo banho. As bijuterias não têm garantia.",
        },
        {
            question: "De que são feitas as semijoias?",
            answer: "São peças com banho de ouro 18k ou de prata 925, sem níquel e hipoalergênicas.",
        },
        {
            question: "Quais cidades a JadeVine atende?",
            answer: "Principalmente Ituiutaba, Uberlândia, Monte Carmelo e Ribeirão Preto. Se você é de outra cidade da região, pergunte pelo WhatsApp.",
        },
    ],
}

export const closing: ClosingCallData = {
    title: "Vamos montar a sua maleta?",
    description: "Faça o cadastro, e a conversa continua pelo WhatsApp.",
    link: formLink,
}
