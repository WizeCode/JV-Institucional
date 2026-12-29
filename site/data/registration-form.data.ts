import { siteContact } from "@/lib/contact"
import type { RegistrationFormData } from "@/site/components/forms/registration-form"

export const metadata = {
    title: "Cadastro de revendedora de semijoias - JadeVine Semijoias",
    description:
        "Faça o cadastro para revender semijoias JadeVine em consignação. A JadeVine analisa os seus dados e responde pelo WhatsApp.",
}

export const pageTitle = "Você está a um passo de se tornar uma revendedora!"

export const registrationForm: RegistrationFormData = {
    title: "Formulário de Revendedor(a)",
    fields: {
        firstName: { label: "Nome", placeholder: "Fernanda" },
        lastName: { label: "Sobrenome", placeholder: "Assis" },
        birthDate: { label: "Data de nascimento", placeholder: "XX/XX/XXXX" },
        cpf: { label: "CPF", placeholder: "XXX.XXX.XXX-XX" },
        address: {
            label: "Endereço",
            placeholder: `${siteContact.address.street}, Gerônimo Mendonça`,
        },
        zipCode: { label: "CEP", placeholder: "XXXXX-XXX" },
        city: { label: "Cidade", placeholder: "Ituiutaba" },
        email: { label: "E-mail", placeholder: "nome@exemplo.com.br" },
        phone: { label: "Telefone", placeholder: "(XX) XXXXX-XXXX" },
        instagram: {
            label: "Instagram",
            placeholder: siteContact.instagram.display,
        },
        about: {
            label: "Conte-nos um pouco mais sobre você!",
            placeholder:
                "Sou casado(a), já tenho experiência como vendedor(a) e estou buscando minha independência financeira...",
        },
    },
    questions: {
        hasCreditRestriction: {
            label: "Seu nome possui alguma restrição em órgãos de proteção de crédito (SPC/Serasa)?",
            hint: "Perguntamos porque as peças são entregues em consignação, sem pagamento antecipado. Na análise do cadastro, a JadeVine também consulta o seu CPF no SPC/Serasa.",
            yes: "Sim",
            no: "Não",
        },
        hasDriversLicense: {
            label: "Possui CNH? (Ex.: A, B, AB)",
            yes: "Sim, sou habilitado",
            no: "Não sou habilitado",
        },
    },
    required: "Preencha este campo.",
    choose: "Escolha uma das opções.",
    tooLong: "O texto deste campo é longo demais.",
    invalid: {
        birthDate: "Esta data não é válida. Escreva o dia, o mês e o ano.",
        cpf: "Este CPF não é válido. Confira os números.",
        zipCode: "Este CEP não é válido. Ele tem 8 números.",
        email: "Este e-mail não é válido. Confira se está completo.",
        phone: "Este telefone não é válido. Escreva o DDD e o número.",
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
        whatsapp: {
            button: "Avisar no WhatsApp",
            // The message of the WordPress site, around the first name.
            beforeName: "Olá, Jadevine!\nMeu nome é *",
            afterName:
                "*, e acabei de realizar o meu cadastro para me tornar um(a) revendedor(a)! Após a análise do meu perfil, coloco-me à disposição para conversarmos sobre!\nAguardo um retorno. Obrigado(a)!",
        },
    },
}
