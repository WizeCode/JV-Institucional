import logo from "@/site/assets/brand-mark.png"
import type { RegistrationPrintData } from "@/site/components/sections/registration-print.astro"
import type { RegistrationMissingData } from "@/site/components/sections/registration-missing.astro"
import type { RegistrationRecordData } from "@/site/components/sections/registration-record.astro"
import type { RegistrationDeletionData } from "@/site/components/sections/registration-deletion.astro"
import type { RegistrationListData } from "@/site/components/sections/registration-list.astro"
import type { PanelHeaderData } from "@/site/components/layout/panel-header.astro"
import type { RegistrationExportData } from "@/site/lib/server/export-file"

export const metadata = { title: "Cadastros - Painel JadeVine" }

export const panelHeader: PanelHeaderData = {
    logo: { image: logo, alt: "Painel JadeVine, início", href: "/painel" },
    name: "Painel",
}

const statuses = {
    new: "Nova",
    in_review: "Em análise",
    approved: "Aprovada",
    rejected: "Recusada",
}

const flags = { sentBefore: "Já enviou antes", minor: "Menor de 18" }

export const registrationList: RegistrationListData = {
    title: "Cadastros",
    columns: { name: "Nome", city: "Cidade", sentAt: "Data", status: "Status" },
    statuses,
    flags,
    deleted: "Cadastro excluído.",
    filter: { label: "Filtrar por status", all: "Todas" },
    search: {
        label: "Buscar",
        hint: "Nome, cidade, CPF, telefone ou e-mail.",
        submit: "Buscar",
        clear: "Limpar busca",
    },
    export: "Exportar para Excel",
    print: {
        submit: "Imprimir fichas",
        hint: "Marque as fichas que quer imprimir. Sem marcar nenhuma, saem todas as da lista.",
        select: "Marcar",
    },
    emptySearch: {
        title: "Nenhum Cadastro encontrado",
        description:
            "Nada com o que foi buscado neste filtro. Confira o que digitou, escolha Todas ou limpe a busca.",
    },
    emptyFilter: {
        title: "Nenhum Cadastro com este status",
        description: "Escolha outro status, ou Todas para ver o que chegou.",
    },
    empty: {
        title: "Nenhum Cadastro ainda",
        description:
            "Quando uma Candidata enviar o formulário do site, o Cadastro dela aparece aqui.",
    },
}

const back = { label: "Voltar aos Cadastros", href: "/painel" }

export const registrationRecord: RegistrationRecordData = {
    back,
    sentAt: "Enviado em",
    whatsapp: "Abrir o WhatsApp",
    print: "Imprimir",
    fieldsTitle: "Dados da Candidata",
    fields: {
        firstName: "Nome",
        lastName: "Sobrenome",
        birthDate: "Data de nascimento",
        cpf: "CPF",
        address: "Endereço",
        zipCode: "CEP",
        city: "Cidade",
        email: "E-mail",
        phone: "Telefone",
        instagram: "Instagram",
        hasCreditRestriction: "Restrição no SPC/Serasa",
        hasDriversLicense: "CNH",
        about: "Sobre a Candidata",
    },
    answers: { yes: "Sim", no: "Não", missing: "Não informado" },
    review: {
        title: "Análise",
        status: "Status",
        note: "Observação",
        noteHint: "Só quem usa o Painel vê.",
        submit: "Salvar",
        saved: "Análise salva.",
        auto: "O que você muda aqui é salvo sozinho.",
        saving: "Salvando…",
        failed: "Não salvou. O que você escreveu continua aqui: confira a internet e tente de novo. Se continuar, abra o Painel em outra aba para entrar outra vez, sem fechar esta.",
        retry: "Tentar de novo",
        undo: "Voltar para",
    },
    deletion: {
        title: "Exclusão",
        deadline: "Se não for aprovado, será apagado sozinho a partir de",
        overdue:
            "O prazo deste Cadastro já passou. Se não for aprovado, será apagado sozinho na próxima madrugada.",
        never: "Aprovado: não será apagado sozinho, só se alguém excluir.",
        link: "Excluir Cadastro",
    },
    unapproval: {
        title: "Tirar a aprovação?",
        warning:
            "Este Cadastro já passou do prazo de 2 anos. Sem o status Aprovada, ele será apagado sozinho na próxima madrugada.",
        confirm: "Tirar a aprovação",
        cancel: "Manter aprovada",
    },
    others: "Outros Cadastros deste CPF",
    statuses,
    flags,
}

export const registrationPrint: RegistrationPrintData = {
    title: "Imprimir fichas",
    back,
    count: { one: "ficha", many: "fichas" },
    submit: "Imprimir",
    empty: "Nenhum Cadastro para imprimir.",
}

/** The file that opens in Excel. */
export const registrationExport: RegistrationExportData = {
    fileName: "cadastros",
    columns: {
        sentAt: "Data do envio",
        status: "Status",
        ...registrationRecord.fields,
        note: registrationRecord.review.note,
        isMinor: flags.minor,
        sentBefore: flags.sentBefore,
    },
    answers: registrationRecord.answers,
    statuses,
}

export const registrationMissing: RegistrationMissingData = {
    title: "Cadastro não encontrado",
    description: "Ele pode ter sido excluído, ou o endereço está incompleto.",
    back,
}

export const registrationDeletion: RegistrationDeletionData = {
    title: "Excluir este Cadastro?",
    sentAt: "Enviado em",
    warning:
        "Os dados da Candidata e a Observação serão apagados. Não dá para desfazer pelo Painel.",
    others: "Outros Cadastros da mesma pessoa não são apagados.",
    submit: "Excluir de vez",
    back: "Voltar à ficha",
}

/** Answers without a page. They must not say anything about the Cadastros. */
export const refusals = {
    forbidden:
        "Acesso recusado. Entre no Painel pelo endereço de sempre, com o código enviado ao seu e-mail.",
    unavailable:
        "O Painel está fora do ar porque a configuração dele está incompleta. Avise a WizeCode.",
    failed: "Não foi possível abrir o Painel agora. Tente de novo em alguns minutos. Se continuar, avise a WizeCode.",
    notSaved:
        "Não foi possível salvar. Volte à página anterior e tente de novo. Se continuar, avise a WizeCode.",
    origin: "Alteração recusada. Abra a ficha de novo pelo Painel e tente outra vez.",
    invalid:
        "Não foi possível salvar: confira o status e o tamanho da Observação.",
}
