import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"

/** Remove each one when its field is added. */
const comingLater = (before: string, after = ""): Difference => ({
    reason: "O formulário começa pelos campos essenciais (#7). Os outros vêm com o formulário completo (#8).",
    before,
    after,
})

checkPage({
    path: "/formulario",
    reference: "formulario",
    title: "Formulário - JadeVine Semijoias",
    description: "Você está a um passo de se tornar uma revendedora!",
    heading: "Você está a um passo de se tornar uma revendedora!",
    textDifferences: [
        comingLater("Data de nascimento\n"),
        comingLater("Endereço\nCEP\n"),
        comingLater("Instagram\n"),
        comingLater(
            "Seu nome possui alguma restrição em órgãos de proteção de crédito (SPC/Serasa)?\nSim Não\n"
        ),
        comingLater(
            "Possui CNH? (Ex.: A, B, AB)\nSim, sou habilitado Não sou habilitado\n"
        ),
        comingLater("Conte-nos um pouco mais sobre você!\n"),
    ],
})
