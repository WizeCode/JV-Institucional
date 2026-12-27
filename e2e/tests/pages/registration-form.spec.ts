import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"

const QUESTION = "proteção de crédito (SPC/Serasa)?\n"

const creditExplanation: Difference = {
    reason: "O formulário explica por que pergunta sobre restrição de crédito (#8).",
    before: QUESTION,
    after: `${QUESTION}Perguntamos porque as peças são entregues em consignação, sem pagamento antecipado. Na análise do cadastro, a JadeVine também consulta o seu CPF no SPC/Serasa.\n`,
}

checkPage({
    path: "/formulario",
    reference: "formulario",
    title: "Formulário - JadeVine Semijoias",
    description: "Você está a um passo de se tornar uma revendedora!",
    heading: "Você está a um passo de se tornar uma revendedora!",
    textDifferences: [creditExplanation],
})
