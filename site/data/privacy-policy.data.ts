import type { LegalPageData } from "@/site/components/templates/legal-page.astro"

/**
 * Saved with each Cadastro, to know which text was accepted. Change it in the
 * same commit that changes what the Política says.
 */
export const POLICY_VERSION = "2026-12-27.3"

export const metadata = {
    title: "Política de Privacidade - JadeVine Semijoias",
    description:
        "Política de Privacidade da JadeVine Semijoias Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas […]",
}

export const content: LegalPageData = {
    title: "Política de Privacidade da JadeVine Semijoias",
    blocks: [
        {
            paragraph:
                "Bem-vindo à JadeVine Semijoias, inscrita no CNPJ 38.614.550/0001-73, com sede na Av. Minas Gerais, 1017 – Gerônimo Mendonça, Ituiutaba, Minas Gerais. Nosso compromisso é com a integridade e a segurança dos dados pessoais dos nossos usuários e clientes. Esta Política de Privacidade aplica-se a todas as interações digitais realizadas em nosso site www.jadevine.com.br e serviços associados.",
        },
        {
            paragraph:
                "Ao acessar e utilizar nossas plataformas, você reconhece e concorda com as práticas descritas nesta política. Nós tratamos a proteção de seus dados pessoais com a máxima seriedade e nos comprometemos a processá-los de forma responsável, transparente e segura.",
        },
        { heading: "Definições" },
        {
            list: [
                "“Dados Pessoais” são informações que identificam ou podem identificar uma pessoa natural;",
                "“Dados Pessoais Sensíveis” são informações que revelam características pessoais íntimas, como origem racial, convicções religiosas, opiniões políticas, dados genéticos ou biométricos;",
                "“Tratamento de Dados Pessoais” abrange qualquer operação com Dados Pessoais, como coleta, registro, armazenamento, uso, compartilhamento ou destruição;",
                "“Leis de Proteção de Dados” são todas as leis que regulamentam o Tratamento de Dados Pessoais, incluindo a LGPD (Lei Geral de Proteção de Dados Pessoais, Lei nº 13.709/18).",
            ],
        },
        { heading: "Dados Coletados e Motivos de Coleta" },
        {
            paragraph:
                "Nós coletamos e processamos os seguintes tipos de Dados Pessoais:",
        },
        {
            list: [
                "Informações Fornecidas por Você: no formulário de cadastro de revendedor(a), pedimos nome, sobrenome, data de nascimento, CPF, endereço, CEP, cidade, e-mail, telefone, Instagram, se o seu nome tem alguma restrição em órgãos de proteção ao crédito (SPC/Serasa), se você possui CNH e, se quiser, um texto sobre você. Só esse texto é opcional;",
                "Informações da Análise: com o cadastro guardamos a data do envio, a versão desta Política aceita no envio (nos cadastros do site anterior, a origem e a data em que foram trazidos), a situação da análise (nova, em análise, aprovada ou recusada) e anotações internas da JadeVine. O sistema também sinaliza cadastros de menores de 18 anos e de um CPF que já foi enviado antes;",
                "Informações Coletadas Automaticamente: quando você visita nosso site, a Cloudflare, que o hospeda, processa dados técnicos, como endereço IP, tipo de navegador e páginas acessadas, para entregar e proteger o site e medir as visitas. O site não grava o seu endereço IP junto do seu cadastro.",
            ],
        },
        { heading: "Análise do Cadastro e Consulta de Crédito" },
        {
            paragraph:
                "A JadeVine usa os dados do cadastro para decidir se vai entregar peças em consignação, sem pagamento antecipado, e para falar com você. Nessa análise, a JadeVine consulta o seu CPF no SPC/Serasa. A consulta é feita pela equipe da JadeVine; o site não a faz sozinho. As respostas sobre restrição de crédito e CNH também fazem parte da análise.",
        },
        { heading: "Onde seus Dados Ficam e Quem Tem Acesso" },
        {
            paragraph:
                "Os cadastros ficam em um banco de dados e são consultados em uma área restrita, o Painel. Entram nele apenas pessoas autorizadas da JadeVine e da WizeCode, empresa que desenvolve e mantém o site, com um código enviado ao e-mail. Pelo Painel, é possível buscar, analisar, imprimir, excluir e exportar cadastros para uma planilha. O sistema registra quem exportou ou excluiu pelo Painel e quando, sem dados seus nesse registro. A WizeCode também tem acesso técnico ao banco de dados, para manutenção e recuperação. Quando um cadastro chega, a JadeVine recebe um e-mail com o seu nome, a sua cidade e o link do Painel. Os cadastros enviados pelo site anterior são trazidos para este sistema, com a data original.",
        },
        { heading: "Uso de Cookies e Tecnologias de Rastreamento" },
        {
            paragraph:
                "A JadeVine Semijoias utiliza cookies, que são pequenos arquivos de texto armazenados no seu dispositivo, e outras tecnologias em nosso site www.jadevine.com.br:",
        },
        {
            list: [
                "Cookie de Preferência: guarda a sua escolha sobre os cookies de publicidade por cerca de 6 meses;",
                "Verificação de Segurança: no formulário, o Cloudflare Turnstile analisa dados técnicos do navegador e o endereço IP para separar pessoas de robôs;",
                "Estatísticas de Visitas: o Cloudflare Web Analytics mede as páginas vistas e o tempo de carregamento, sem cookies;",
                "Cookies de Publicidade (Meta Pixel): usados só depois que você aceitar. Informam à Meta que você visitou o site e que um cadastro foi enviado, com o endereço da página, dados técnicos do navegador e identificadores guardados em cookies (_fbp e _fbc), que a Meta pode associar à sua conta no Facebook ou no Instagram, para medir os nossos anúncios. O que você digita no formulário não é enviado à Meta.",
            ],
        },
        {
            paragraph:
                "Você pode mudar a sua escolha a qualquer momento em “Gerenciar cookies”, no rodapé. Ao retirar o aceite, o Pixel deixa de ser carregado e os cookies dele são apagados do site.",
        },
        { heading: "Finalidades do Processamento de Dados" },
        { paragraph: "Os dados coletados são utilizados para:" },
        {
            list: [
                "Analisar o seu cadastro para a consignação, inclusive consultando o seu CPF no SPC/Serasa, e entrar em contato com você;",
                "Proporcionar, operar e melhorar nossos serviços e ofertas;",
                "Comunicar informações importantes;",
                "Realizar análises internas para desenvolver e aprimorar nossos serviços;",
                "Cumprir obrigações legais e regulatórias aplicáveis.",
            ],
        },
        { heading: "Compartilhamento e Transferência de Dados Pessoais" },
        {
            paragraph:
                "Nós podemos compartilhar seus dados pessoais com terceiros nas seguintes circunstâncias:",
        },
        {
            list: [
                "Com o SPC/Serasa, ao consultar o seu CPF na análise do cadastro;",
                "Com fornecedores de serviços e parceiros que nos auxiliam nas operações de negócio, desde que estes atuem em conformidade com nossas diretrizes de proteção de dados e com a legislação aplicável. Hoje são a Cloudflare (hospedagem, banco de dados, e-mails de aviso, segurança e estatísticas do site), a WizeCode (manutenção do site), o Google (caixa de e-mail da JadeVine) e a Meta (medição de anúncios, só com o seu aceite, e WhatsApp, quando você conversa com a gente);",
                "Para cumprir com obrigações legais, responder a processos judiciais, ou proteger nossos direitos e propriedades, bem como a segurança de nossos clientes e do público;",
                "Em caso de reestruturação corporativa, venda, fusão ou outra transferência de ativos, garantindo que a entidade receptora concorde em respeitar a privacidade de seus dados de acordo com uma política equivalente à nossa.",
            ],
        },
        {
            paragraph:
                "Alguns desses fornecedores guardam ou processam dados fora do Brasil.",
        },
        { heading: "Prazos de Guarda e Exclusão" },
        {
            list: [
                "Cadastro não aprovado (novo, em análise ou recusado): é apagado automaticamente 2 anos depois do envio;",
                "Cadastro enviado pelo site anterior: não é apagado automaticamente antes de 90 dias depois de trazido para o sistema atual, por isso pode ficar mais de 2 anos;",
                "Cadastro aprovado: fica até a JadeVine excluir.",
            ],
        },
        {
            paragraph:
                "O que foi apagado ainda pode ser recuperado da cópia de segurança do banco de dados por até 30 dias. Esses prazos valem para o banco de dados do site: o e-mail de aviso, as fichas impressas, as planilhas exportadas e as conversas por WhatsApp não são apagados automaticamente. De um cadastro do site anterior que for excluído, guardamos apenas o número do envio no site antigo, para que ele não seja trazido de novo.",
        },
        { heading: "Links para outros Sites e Redes Sociais" },
        {
            paragraph:
                "Nossa plataforma pode incluir links para sites externos de parceiros, anunciantes e fornecedores. Clicar nesses links implica que você será direcionado para fora do nosso site, entrando em domínios que seguem suas próprias políticas de privacidade, pelas quais não somos responsáveis.",
        },
        {
            paragraph:
                "Recomendamos a leitura atenta dessas políticas antes de fornecer qualquer dado pessoal. Da mesma forma, não assumimos responsabilidade pelas práticas de privacidade de terceiros como Facebook, Apple, Google e Microsoft. Aconselhamos você a se informar sobre as políticas de privacidade dessas entidades ao utilizar seus serviços ou aplicativos.",
        },
        { heading: "Direitos dos Titulares dos Dados" },
        {
            paragraph:
                "Você possui diversos direitos em relação aos seus dados pessoais, incluindo:",
        },
        {
            list: [
                "O direito de acesso, retificação ou exclusão de seus dados pessoais sob nossa posse;",
                "O direito de limitar ou se opor ao nosso processamento de seus dados;",
                "O direito à portabilidade de dados;",
                "O direito de retirar seu consentimento a qualquer momento, quando o processamento for baseado em consentimento.",
            ],
        },
        {
            paragraph:
                "Para exercer esses direitos, entre em contato conosco através de jadevinesemijoias@gmail.com.",
        },
        { heading: "Segurança dos Dados" },
        {
            paragraph:
                "Implementamos medidas de segurança técnica e organizacional para proteger seus dados pessoais contra acesso não autorizado, alteração, divulgação ou destruição. No entanto, é importante notar que nenhum sistema é completamente seguro. Nos comprometemos a notificar você e qualquer autoridade aplicável de quaisquer brechas de segurança de acordo com a legislação vigente.",
        },
        { heading: "Alterações na Política de Privacidade" },
        {
            paragraph:
                "Nossa Política de Privacidade pode ser atualizada periodicamente. A versão mais atual será sempre publicada em nosso site, indicando a data da última revisão. Encorajamos você a revisar regularmente nossa política para estar sempre informado sobre como estamos protegendo seus dados.",
        },
        { paragraph: "Última revisão: 27 de dezembro de 2026." },
        { heading: "Contato" },
        {
            paragraph:
                "Se tiver dúvidas ou preocupações sobre nossa Política de Privacidade ou práticas de dados, por favor, não hesite em nos contatar em jadevinesemijoias@gmail.com. Estamos comprometidos em resolver quaisquer questões relacionadas à privacidade de nossos usuários e clientes.",
        },
    ],
}
