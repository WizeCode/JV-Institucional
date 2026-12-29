import logo from "@/site/assets/brand-mark.png"
import type { PanelWorkspaceData } from "@/site/components/templates/panel-workspace.astro"
import type { RegistrationNoneData } from "@/site/components/sections/registration-none.astro"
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
    statuses,
    flags,
    deleted: "Cadastro excluído.",
    filter: { label: "Filtrar por status", all: "Todas" },
    search: {
        label: "Buscar",
        hint: "Nome, cidade, CPF ou telefone",
        submit: "Buscar",
        clear: "Limpar busca",
        failed: "Não foi possível atualizar a lista. Confira a internet e tente de novo.",
    },
    selection: {
        all: "Selecionar todos",
        one: "Selecionar",
        count: { one: "selecionado", many: "selecionados" },
        clear: "Limpar",
        print: "Imprimir",
        export: "Baixar Excel",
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

export const panelWorkspace: PanelWorkspaceData = {
    record: "Ficha",
    back: { label: "Voltar à lista", href: "/painel" },
    close: "Fechar a lista",
    open: "Abrir a lista",
    previous: "Ficha anterior",
    next: "Próxima ficha",
    of: "de",
    absent: "Fora da lista",
}

export const registrationNone: RegistrationNoneData = {
    title: "Escolha um Cadastro na lista",
    description: "A ficha abre aqui.",
}

const back = { label: "Voltar aos Cadastros", href: "/painel" }

export const registrationRecord: RegistrationRecordData = {
    sentAt: "Enviado em",
    whatsapp: {
        label: "WhatsApp",
        messages: {
            in_review:
                "Olá, {nome}! Aqui é a Fernanda da JadeVine Semijoias. Recebemos o seu cadastro para revender as nossas peças, e ele está em análise. Assim que terminarmos, avisamos você por aqui. Se tiver alguma dúvida, é só responder esta mensagem.",
            approved:
                "Olá, {nome}! Aqui é a Fernanda da JadeVine Semijoias. Temos uma ótima notícia: o seu cadastro foi aprovado! Podemos combinar por aqui os próximos passos para você receber a sua maleta?",
            rejected:
                "Olá, {nome}! Aqui é a Fernanda da JadeVine Semijoias. Agradecemos o seu interesse em revender as nossas peças. Neste momento, não vamos seguir com o seu cadastro. Desejamos muito sucesso para você!",
        },
    },
    print: "Imprimir",
    copyCpf: { label: "Copiar CPF", done: "CPF copiado", failed: "Não copiou" },
    contactTitle: "Contato e endereço",
    answersTitle: "Respostas dela",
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
        about: "O que escreveu",
    },
    answers: { yes: "Sim", no: "Não", missing: "Não informado" },
    review: {
        status: "Status",
        note: "Observação",
        noteHint: "Só quem usa o Painel vê.",
        submit: "Salvar",
        saved: "Salvo.",
        auto: "O que você muda aqui é salvo sozinho.",
        saving: "Salvando…",
        failed: "Não salvou. O que você escreveu continua aqui: confira a internet e tente de novo. Se continuar, abra o Painel em outra aba para entrar outra vez, sem fechar esta.",
        retry: "Tentar de novo",
        reopen: "Voltar para Em análise",
    },
    deletion: {
        deadline: "Se não for aprovado, será apagado sozinho a partir de",
        overdue:
            "O prazo deste Cadastro já passou. Se não for aprovado, será apagado sozinho na próxima madrugada.",
        never: "Aprovado: não será apagado sozinho, só se alguém excluir.",
        link: "Excluir Cadastro",
    },
    unapproval: {
        title: "Tirar a aprovação?",
        warning:
            "Este Cadastro chegou ao fim do prazo. Sem o status Aprovada, ele será apagado sozinho na próxima madrugada.",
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
