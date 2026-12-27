/** Goes before every subject that is not from production. */
export const testPrefix = "[Teste] "

/** To JadeVine. Nothing else about the Candidata goes by e-mail (#2). */
export const registrationNotice = {
    subject: "Novo Cadastro no site da JadeVine",
    name: "Nome",
    city: "Cidade",
    panel: "Ver no Painel",
}

/** To WizeCode. It has no data of the Candidata. */
export const failureAlert = {
    subject: "JadeVine: um Cadastro não foi gravado",
    text: "O banco falhou e um Cadastro do site não foi gravado. Ele não está guardado em nenhum outro lugar. Procure o código registration_not_saved nos logs do Worker.",
}
