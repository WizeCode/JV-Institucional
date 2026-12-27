import logo from "@/site/assets/brand-mark.png"
import type { RegistrationListData } from "@/site/components/sections/registration-list.astro"
import type { PanelHeaderData } from "@/site/components/layout/panel-header.astro"

export const metadata = { title: "Cadastros - Painel JadeVine" }

export const panelHeader: PanelHeaderData = {
    logo: { image: logo, alt: "Painel JadeVine, início", href: "/painel" },
    name: "Painel",
}

export const registrationList: RegistrationListData = {
    title: "Cadastros",
    columns: { name: "Nome", city: "Cidade", sentAt: "Data", status: "Status" },
    statuses: {
        new: "Nova",
        in_review: "Em análise",
        approved: "Aprovada",
        rejected: "Recusada",
    },
    empty: {
        title: "Nenhum Cadastro ainda",
        description:
            "Quando uma Candidata enviar o formulário do site, o Cadastro dela aparece aqui.",
    },
}

/** Answers without a page. They must not say anything about the Cadastros. */
export const refusals = {
    forbidden:
        "Acesso recusado. Entre no Painel pelo endereço de sempre, com o código enviado ao seu e-mail.",
    unavailable:
        "O Painel está fora do ar porque a configuração dele está incompleta. Avise a WizeCode.",
    failed: "Não foi possível abrir o Painel agora. Tente de novo em alguns minutos. Se continuar, avise a WizeCode.",
}
