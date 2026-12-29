import type { Difference } from "../../contract/differences"
import { checkPage } from "../../support/check-page"

const oldDomainAndApps: Difference = {
    reason: "O atual citava o endereço provisório e aplicativos móveis, que não existem (#15).",
    before: "Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas em nosso site jadevine.kourlydigital.com.br, serviços associados, aplicativos móveis e outras plataformas digitais sob nosso controle.",
    after: "Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas em nosso site www.jadevine.com.br e serviços associados.",
}

const collected: Difference = {
    reason: "Passa a listar o que o formulário pede, inclusive CNH e restrição de crédito, o que a Análise acrescenta e o que a hospedagem processa (#15).",
    before: [
        "Informações Fornecidas por Você: Isso inclui, mas não se limita a, nome, sobrenome, data de nascimento, CPF, endereço físico, endereço de e-mail, telefone, redes sociais e quaisquer outras informações que você optar por fornecer ao se cadastrar como revendedor(a) ou interagir com a plataforma;",
        "Informações Coletadas Automaticamente: Quando você visita nosso site, coletamos automaticamente informações sobre seu dispositivo e sua interação com nosso site. Isso pode incluir dados como seu endereço IP, tipo de navegador, detalhes do dispositivo, fuso horário, páginas visitadas, produtos visualizados, sites ou termos de busca que o direcionaram ao nosso site, e informações sobre como você interage com nosso site.",
    ].join("\n"),
    after: [
        "Informações Fornecidas por Você: no formulário de cadastro de revendedor(a), pedimos nome, sobrenome, data de nascimento, CPF, endereço, CEP, cidade, e-mail, telefone, Instagram, se o seu nome tem alguma restrição em órgãos de proteção ao crédito (SPC/Serasa), se você possui CNH e, se quiser, um texto sobre você. Só esse texto é opcional;",
        "Informações da Análise: com o cadastro guardamos a data do envio, a versão desta Política aceita no envio (nos cadastros do site anterior, a origem e a data em que foram trazidos), a situação da análise (nova, em análise, aprovada ou recusada) e anotações internas da JadeVine. O sistema também sinaliza cadastros de menores de 18 anos e de um CPF que já foi enviado antes;",
        "Informações Coletadas Automaticamente: quando você visita nosso site, a Cloudflare, que o hospeda, processa dados técnicos, como endereço IP, tipo de navegador e páginas acessadas, para entregar e proteger o site e medir as visitas. O site não grava o seu endereço IP junto do seu cadastro.",
    ].join("\n"),
}

const analysisAndAccess: Difference = {
    reason: "Seções novas: a consulta do CPF ao SPC/Serasa, o Painel, quem acessa e o e-mail de aviso (#15).",
    before: "Uso de Cookies e Tecnologias de Rastreamento",
    after: [
        "Análise do Cadastro e Consulta de Crédito",
        "A JadeVine usa os dados do cadastro para decidir se vai entregar peças em consignação, sem pagamento antecipado, e para falar com você. Nessa análise, a JadeVine consulta o seu CPF no SPC/Serasa. A consulta é feita pela equipe da JadeVine; o site não a faz sozinho. As respostas sobre restrição de crédito e CNH também fazem parte da análise.",
        "Onde seus Dados Ficam e Quem Tem Acesso",
        "Os cadastros ficam em um banco de dados e são consultados em uma área restrita, o Painel. Entram nele apenas pessoas autorizadas da JadeVine e da WizeCode, empresa que desenvolve e mantém o site, com um código enviado ao e-mail. Pelo Painel, é possível buscar, analisar, imprimir, excluir e exportar cadastros para uma planilha. O sistema registra quem exportou ou excluiu pelo Painel e quando, sem dados seus nesse registro. A WizeCode também tem acesso técnico ao banco de dados, para manutenção e recuperação. Quando um cadastro chega, a JadeVine recebe um e-mail com o seu nome, a sua cidade e o link do Painel. Os cadastros enviados pelo site anterior são trazidos para este sistema, com a data original.",
        "Uso de Cookies e Tecnologias de Rastreamento",
    ].join("\n"),
}

const cookies: Difference = {
    reason: "O site não tem carrinho, pagamento nem cookie de análise. Ficam os que ele usa de fato (#15).",
    before: [
        "A JadeVine Semijoias utiliza cookies, que são pequenos arquivos de texto armazenados no seu dispositivo, e outras tecnologias de rastreamento para melhorar a experiência do usuário em nosso site jadevine.kourlydigital.com.br, entender como nossos serviços são utilizados e otimizar nossas estratégias de marketing. Os tipos de cookies utilizados são:",
        "Cookies Essenciais: Essenciais para o funcionamento do site, permitindo que você navegue e use suas funcionalidades. Sem esses cookies, serviços como carrinho de compras e processamento de pagamento não podem ser fornecidos;",
        "Cookies de Desempenho e Analíticos: Coletam informações sobre como os visitantes usam o nosso site, quais páginas são visitadas com mais frequência e se eles recebem mensagens de erro. Esses cookies são usados apenas para melhorar o desempenho e a experiência do usuário no site;",
        "Cookies de Publicidade e Redes Sociais: Usados para oferecer anúncios mais relevantes para você e seus interesses. Eles também são usados para limitar o número de vezes que você vê um anúncio, bem como ajudar a medir a eficácia das campanhas publicitárias.",
    ].join("\n"),
    after: [
        "A JadeVine Semijoias utiliza cookies, que são pequenos arquivos de texto armazenados no seu dispositivo, e outras tecnologias em nosso site www.jadevine.com.br:",
        "Cookie de Preferência: guarda a sua escolha sobre os cookies de publicidade por cerca de 6 meses;",
        "Verificação de Segurança: no formulário, o Cloudflare Turnstile analisa dados técnicos do navegador e o endereço IP para separar pessoas de robôs;",
        "Estatísticas de Visitas: o Cloudflare Web Analytics mede as páginas vistas e o tempo de carregamento, sem cookies;",
        "Cookies de Publicidade (Meta Pixel): usados só depois que você aceitar. Informam à Meta que você visitou o site e que um cadastro foi enviado, com o endereço da página, dados técnicos do navegador e identificadores guardados em cookies (_fbp e _fbc), que a Meta pode associar à sua conta no Facebook ou no Instagram, para medir os nossos anúncios. O que você digita no formulário não é enviado à Meta.",
        "Você pode mudar a sua escolha a qualquer momento em “Gerenciar cookies”, no rodapé. Ao retirar o aceite, o Pixel deixa de ser carregado e os cookies dele são apagados do site.",
    ].join("\n"),
}

const purposeOfAnalysis: Difference = {
    reason: "A finalidade principal do Cadastro não era citada (#15).",
    before: "Os dados coletados são utilizados para:",
    after: [
        "Os dados coletados são utilizados para:",
        "Analisar o seu cadastro para a consignação, inclusive consultando o seu CPF no SPC/Serasa, e entrar em contato com você;",
    ].join("\n"),
}

const noPersonalization: Difference = {
    reason: "O site não personaliza nem recomenda nada, nem guarda preferência de comunicação, e a JadeVine não envia ofertas nem promoções (#15).",
    before: [
        "Proporcionar, operar e melhorar nossos serviços e ofertas;",
        "Personalizar sua experiência de usuário e recomendar conteúdo ou produtos que possam ser do seu interesse;",
        "Comunicar informações importantes, ofertas e promoções, conforme sua preferência de comunicação;",
    ].join("\n"),
    after: [
        "Proporcionar, operar e melhorar nossos serviços e ofertas;",
        "Comunicar informações importantes;",
    ].join("\n"),
}

const sharing: Difference = {
    reason: "Entram o SPC/Serasa e os nomes dos fornecedores (#15).",
    before: [
        "Nós podemos compartilhar seus dados pessoais com terceiros nas seguintes circunstâncias:",
        "Com fornecedores de serviços e parceiros que nos auxiliam nas operações de negócio, desde que estes atuem em conformidade com nossas diretrizes de proteção de dados e com a legislação aplicável;",
    ].join("\n"),
    after: [
        "Nós podemos compartilhar seus dados pessoais com terceiros nas seguintes circunstâncias:",
        "Com o SPC/Serasa, ao consultar o seu CPF na análise do cadastro;",
        "Com fornecedores de serviços e parceiros que nos auxiliam nas operações de negócio, desde que estes atuem em conformidade com nossas diretrizes de proteção de dados e com a legislação aplicável. Hoje são a Cloudflare (hospedagem, banco de dados, e-mails de aviso, segurança e estatísticas do site), a WizeCode (manutenção do site), o Google (caixa de e-mail da JadeVine) e a Meta (medição de anúncios, só com o seu aceite, e WhatsApp, quando você conversa com a gente);",
    ].join("\n"),
}

const abroadAndTerms: Difference = {
    reason: "Seções novas: dados fora do Brasil e prazos de guarda e exclusão (#15).",
    before: "Links para outros Sites e Redes Sociais",
    after: [
        "Alguns desses fornecedores guardam ou processam dados fora do Brasil.",
        "Prazos de Guarda e Exclusão",
        "Cadastro não aprovado (novo, em análise ou recusado): é apagado automaticamente 2 anos depois do envio;",
        "Cadastro enviado pelo site anterior: não é apagado automaticamente antes de 90 dias depois de trazido para o sistema atual, por isso pode ficar mais de 2 anos;",
        "Cadastro aprovado: fica até a JadeVine excluir.",
        "O que foi apagado ainda pode ser recuperado da cópia de segurança do banco de dados por até 30 dias. Esses prazos valem para o banco de dados do site: o e-mail de aviso, as fichas impressas, as planilhas exportadas e as conversas por WhatsApp não são apagados automaticamente. De um cadastro do site anterior que for excluído, guardamos apenas o número do envio no site antigo, para que ele não seja trazido de novo.",
        "Links para outros Sites e Redes Sociais",
    ].join("\n"),
}

const revision: Difference = {
    reason: "O texto prometia a data da última revisão e não a mostrava (#15).",
    before: "Contato",
    after: ["Última revisão: 28 de dezembro de 2026.", "Contato"].join("\n"),
}

checkPage({
    path: "/politica-de-privacidade",
    reference: "politica-de-privacidade",
    title: "Política de Privacidade - JadeVine Semijoias",
    description:
        "Política de Privacidade da JadeVine Semijoias Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas […]",
    heading: "Política de Privacidade da JadeVine Semijoias",
    textDifferences: [
        oldDomainAndApps,
        collected,
        analysisAndAccess,
        cookies,
        purposeOfAnalysis,
        noPersonalization,
        sharing,
        abroadAndTerms,
        revision,
    ],
})
