import { siteContact } from "@/lib/contact"
import birdNecklace from "@/site/assets/home/case-bird-necklace.jpg"
import blueEarring from "@/site/assets/home/case-blue-earring.jpg"
import chainNecklace from "@/site/assets/home/case-chain-necklace.jpg"
import greenStone from "@/site/assets/home/case-green-stone.jpg"
import pawNecklace from "@/site/assets/home/case-paw-necklace.jpg"
import tripleNecklace from "@/site/assets/home/case-triple-necklace.jpg"
import colorfulNecklace from "@/site/assets/home/colorful-necklace.jpg"
import crossNecklaces from "@/site/assets/home/cross-necklaces.jpg"
import crystalBracelets from "@/site/assets/home/crystal-bracelets.jpg"
import earrings from "@/site/assets/home/earrings.jpg"
import fernanda from "@/site/assets/home/fernanda.jpg"
import packedCase from "@/site/assets/home/packed-case.jpg"
import showroomPhoto from "@/site/assets/home/showroom.jpg"
import silverNecklaces from "@/site/assets/home/silver-necklaces.jpg"
import logoFull from "@/site/assets/logo.png"
import type { CaseTopData } from "@/site/components/sections/case-top.astro"
import type { ClosingCallData } from "@/site/components/sections/closing-call.astro"
import type { CommissionTiersData } from "@/site/components/sections/commission-tiers.astro"
import type { FaqData } from "@/site/components/sections/faq.astro"
import type { FounderData } from "@/site/components/sections/founder.astro"
import type { PhotoMosaicData } from "@/site/components/sections/photo-mosaic.astro"
import type { ShowroomData } from "@/site/components/sections/showroom.astro"
import type { StepsData } from "@/site/components/sections/steps.astro"

const formLink = { label: "Quero revender", href: "/formulario" }

export const metadata = {
    title: "JadeVine Semijoias",
    description:
        "Torne-se uma revendedora JadeVine: você recebe a maleta de semijoias em consignação, vende e fica com até 40% de comissão.",
}

export const top: CaseTopData = {
    title: "Sua maleta de semijoias, sem pagar nada para começar",
    description:
        "Você recebe as peças em consignação, vende para as suas clientes e fica com até 40% de comissão. O que não vender, devolve ou troca.",
    action: formLink,
    secondaryLink: { label: "Ver a coleção", href: "#pecas" },
    jewelryCase: {
        logo: logoFull,
        openLabel: "Abrir a maleta",
        closeLabel: "Fechar a maleta",
        photos: [
            {
                image: tripleNecklace,
                alt: "Colares dourados com pingentes",
                zoom: { scale: 1.1, from: "50% 60%" },
            },
            {
                image: greenStone,
                alt: "Colar e anel com pedra verde",
                focus: "50% 92%",
            },
            {
                image: blueEarring,
                alt: "Brinco com pedras azuis",
                zoom: { scale: 1.5, from: "52% 50%" },
            },
            {
                image: pawNecklace,
                alt: "Colar com pingente de patinha",
                zoom: { scale: 1.5, from: "50% 45%" },
            },
            {
                image: birdNecklace,
                alt: "Colar com pingente de pássaro",
                focus: "50% 68%",
                zoom: { scale: 1.35, from: "60% 60%" },
            },
            {
                image: chainNecklace,
                alt: "Colar de elos",
                zoom: { scale: 1.1, from: "50% 50%" },
            },
            {
                image: crossNecklaces,
                alt: "Colares com crucifixo",
                focus: "50% 55%",
                zoom: { scale: 1.7, from: "50% 60%" },
            },
        ],
    },
}

export const steps: StepsData = {
    id: "como-funciona",
    title: "Do cadastro à primeira venda",
    photo: {
        image: packedCase,
        alt: "Maleta JadeVine aberta, com embalagens da marca",
        focus: "50% 45%",
    },
    steps: [
        {
            title: "Você faz o cadastro",
            description: "Preenche o formulário do site com os seus dados.",
        },
        {
            title: "A gente analisa e conversa",
            description:
                "Olhamos o seu perfil e falamos com você pelo WhatsApp.",
        },
        {
            title: "Você recebe a maleta",
            description:
                "As peças são escolhidas para você e vão com mostruário, veludo e caixinhas para presente.",
        },
        {
            title: "Vende, recebe a comissão e troca",
            description:
                "O que não vender volta para a JadeVine e dá lugar a peças novas.",
        },
    ],
}

export const commission: CommissionTiersData = {
    title: "Quanto mais você vende, maior a sua parte",
    description: "A comissão sobe de faixa junto com o total das suas vendas.",
    tiers: [
        { rate: "20%", range: "até R$ 500" },
        { rate: "30%", range: "de R$ 500 a R$ 1.000" },
        { rate: "40%", range: "acima de R$ 1.000" },
    ],
}

export const pieces: PhotoMosaicData = {
    id: "pecas",
    title: "O que vai na sua maleta",
    link: { label: "Ver a coleção completa", href: "/colecao" },
    photos: [
        { image: earrings, alt: "Brincos dourados e prateados" },
        { image: crystalBracelets, alt: "Pulseiras com cristais coloridos" },
        { image: crossNecklaces, alt: "Colares com crucifixo" },
        { image: colorfulNecklace, alt: "Colar com pedras coloridas" },
        { image: silverNecklaces, alt: "Colares prateados" },
    ],
}

export const founder: FounderData = {
    title: "Olá, eu sou a Fernanda",
    photo: {
        image: fernanda,
        alt: "Fernanda, fundadora da JadeVine, com uma maleta de peças",
        focus: "50% 15%",
    },
    paragraphs: [
        "Criei a JadeVine com paixão por semijoias que encantam e com um propósito: dar a você, revendedora, uma chance real de conquistar a sua independência financeira.",
        "Meu compromisso é com o seu sucesso.",
    ],
    numbers: [
        { label: "anos de mercado", value: "+5" },
        { label: "revendedoras", value: "+70" },
        { label: "peças vendidas", value: "+7.000" },
        { label: "modelos de peças", value: "+1.000" },
    ],
}

export const showroom: ShowroomData = {
    // The WordPress site used this name: links to it are out there.
    id: "contato",
    title: "Venha conhecer o showroom",
    photo: { image: showroomPhoto, alt: "Showroom da JadeVine" },
    address: {
        label: siteContact.address.display,
        href: siteContact.address.href,
    },
    invitation: `Marque um horário pelo WhatsApp ${siteContact.whatsapp.display}.`,
    link: { label: "Marcar pelo WhatsApp", href: siteContact.whatsapp.href },
}

/** The questions keep the text of the WordPress site, mistakes included (#5). */
export const faq: FaqData = {
    // The WordPress site used this name: links to it are out there.
    id: "faq",
    title: "Dúvidas de quem está começando",
    questions: [
        {
            question: "Zero Investimento? Como assim?",
            answer: [
                "Isso mesmo, nós trabalhamos com o método consignado, ou seja você não precisa investir nada para começar, e o que não revender você devolve e troca por outras mercadorias.",
                "Assim você sempre terá novas peças para mostrar às suas clientes, além de não perder dinheiro com peças que poderiam ser vendidas!",
            ],
        },
        {
            question: "Mas, eu não tenho maleta e agora?",
            answer: [
                "Não se preocupe, nós oferecemos material de apoio, veludo, caixinhas para presente, maleta e mostruários!",
            ],
        },
        {
            question: "As peças possuem garantia?",
            answer: [
                "Sim. Todas as nossas peças de semijoias possuem um ano de garantia, exceto os anéis que são seis meses. As bijoux não possui garantia.",
            ],
        },
        {
            question: "Na JadeVine tenho comissionamento?",
            answer: [
                "É claro! Vamos te explicar melhor:",
                "🔹Para as vendas de até R$500,00 – 20%",
                "🔹Para as vendas de 500 a até R$1000,00 – 30%",
                "🔹Para as vendas acima de R$1000,00 – 40%",
                "💰Quanto mais você vende, mais você ganha!",
                "🤫E vamos te contar um segredinho, nossa peças são lindas e se vendem sozinhas!✨",
            ],
        },
    ],
}

export const closing: ClosingCallData = {
    title: "Vamos montar a sua maleta?",
    description: "Faça o cadastro, e a conversa continua pelo WhatsApp.",
    link: formLink,
}
