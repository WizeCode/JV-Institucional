import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"

const oldDomain = (sentence: string, next: string): Difference => ({
    reason: "A Política citava o endereço provisório do site. Agora cita o verdadeiro (#2).",
    before: `${sentence} jadevine.kourlydigital.com.br${next}`,
    after: `${sentence} www.jadevine.com.br${next}`,
})

checkPage({
    path: "/politica-de-privacidade",
    reference: "politica-de-privacidade",
    title: "Política de Privacidade - JadeVine Semijoias",
    description:
        "Política de Privacidade da JadeVine Semijoias Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas […]",
    heading: "Política de Privacidade da JadeVine Semijoias",
    textDifferences: [
        oldDomain("realizadas em nosso site", ", serviços associados"),
        oldDomain("do usuário em nosso site", ", entender como"),
    ],
})
