import type { RegistrationFormData } from "@/site/components/forms/registration-form"

export const metadata = {
    title: "Formulário - JadeVine Semijoias",
    description: "Você está a um passo de se tornar uma revendedora!",
}

export const pageTitle = "Você está a um passo de se tornar uma revendedora!"

/** Only the essential fields. The others come with #8. */
export const registrationForm: RegistrationFormData = {
    title: "Formulário de Revendedor(a)",
    fields: {
        nome: { label: "Nome", placeholder: "Fernanda" },
        sobrenome: { label: "Sobrenome", placeholder: "Assis" },
        cpf: { label: "CPF", placeholder: "XXX.XXX.XXX-XX" },
        cidade: { label: "Cidade", placeholder: "Ituiutaba" },
        email: { label: "E-mail", placeholder: "nome@exemplo.com.br" },
        telefone: { label: "Telefone", placeholder: "(XX) XXXXX-XXXX" },
    },
    required: "Preencha este campo.",
    tooLong: "O texto deste campo é longo demais.",
    invalid: {
        cpf: "Este CPF não é válido. Confira os números.",
        email: "Este e-mail não é válido. Confira se está completo.",
        telefone: "Este telefone não é válido. Escreva o DDD e o número.",
    },
    consent: {
        before: "Li e estou de acordo com as ",
        link: {
            label: "Políticas de Privacidade",
            href: "/politica-de-privacidade",
        },
        after: ".",
        error: "Para enviar, é preciso estar de acordo com a Política.",
    },
    submit: { idle: "Enviar", sending: "Enviando..." },
    success: {
        title: "Cadastro enviado!",
        description:
            "Recebemos os seus dados. A JadeVine vai analisar o seu cadastro e responder pelo WhatsApp.",
    },
}
