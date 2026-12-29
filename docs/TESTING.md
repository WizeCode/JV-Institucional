# Testes e CI

Há **um só ponto de teste**: o site construído, em produção e em homologação, rodando
no motor da Cloudflare (`workerd`) e visto por HTTP e pelo navegador. Não há teste
unitário. Nenhum teste chama terceiros nem usa dado real: o navegador só alcança os
sites que ela testa.

## Como rodar

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

| Comando | O que faz |
| --- | --- |
| `npm run test:e2e` | build e suíte inteira |
| `npm run test:e2e:pages` | rotas, textos, metadados, sitemap, contraste, redirecionamento e 404 |
| `npm run test:e2e:interaction` | menus, rodapé, Maleta, perguntas e teclado |
| `npm run test:e2e:forms` | formulário, rota que o recebe e logs |
| `npm run test:e2e:panel` | acesso ao Painel, lista, busca, exportação, ficha, Análise, exclusão e prazo |
| `npm run test:e2e -- -- --headed` | o que vem depois do segundo `--` vai para o Playwright |
| `npm run e2e:site` | só o site, para repetir testes sem novo build |

Com o `e2e:site` aberto, a suíte o reaproveita **sem refazer o build**. Depois de
mudar o código, reinicie-o.

| Variável | O que muda |
| --- | --- |
| `E2E_BASE_URL` | testa outro endereço |
| `E2E_WORKERS` | quantos testes rodam ao mesmo tempo |
| `E2E_SKIP_BUILD=1` | usa os últimos builds feitos pela suíte |
| `E2E_CHROMIUM_PATH` | usa um Chromium já instalado, onde o Playwright não consegue baixar o dele |

O relatório fica em `playwright-report/`.

## Onde fica cada coisa

```
e2e/
  tests/pages/         um arquivo por página
  tests/interaction/   um arquivo por parte interativa
  tests/forms/         formulário, rota e logs
  tests/panel/         acesso e telas do Painel
  support/             checkPage(), comparação de texto, contraste e rolagem
  contract/            o tipo das diferenças declaradas
  snapshots/text/      textos de referência
  site/, scripts/      sobem o site e chamam o Playwright
```

## Cookies e Pixel

`e2e/support/meta-pixel.ts` mostra o site no endereço de produção, respondido pelo local,
com um Pixel falso que só anota as chamadas. O proxy do teste barra o que escapar.

## Formulário e Painel

A suíte sobe, ao lado do site, um D1 local com as migrações do repositório e um serviço
que faz o papel do Turnstile e do emissor do Access (`e2e/site/stub.mjs`). Cada execução
começa com o banco vazio. A importação é testada rodando o comando com `--local`, que só existe
para a suíte, sobre o arquivo fictício de `e2e/fixtures/`. O que nenhuma tela mostra (formato gravado, versão da Política,
origem) é lido direto desse D1, por `e2e/support/database.ts`; o que uma tela mostra é
conferido na tela. Para mudar uma data ou a origem, o teste pede ao próprio motor local, e
não escreve no arquivo do banco, o que faria falhar as consultas dos outros testes. A
rotina diária é disparada por `/cdn-cgi/local/scheduled`, que só existe no motor local. A
caixa de e-mail é simulada pelo motor local: nada é enviado, e `e2e/support/mailbox.ts` lê
o que sairia. Só os sites que a suíte sobe recebem formulário; o envio para qualquer outro
endereço é bloqueado.

| Endereço | O que é |
| --- | --- |
| `SITE_URL` | produção, configurada para o emissor da Cloudflare |
| `STAGING_URL` | homologação, com o emissor de teste |
| `NO_DATABASE_URL` | homologação com o banco sem tabelas: toda consulta falha |
| `EMPTY_URL` | homologação com o banco sempre vazio |
| `NO_MAIL_URL` | homologação em que todo envio de e-mail falha |
| `INCOMPLETE_URL` | produção sem parte da configuração |
| `TEST_ISSUER_URL` | produção configurada, por engano, com o emissor de teste |

**O Painel é testado na homologação**, porque a produção não aceita o emissor de teste.
Use `signIn(page)`, de `e2e/support/panel.ts`, para entrar, e `body()`, de
`e2e/support/registration.ts`, para um Cadastro fictício. O sobrenome é único: é por ele
que um teste acha o próprio Cadastro.

## Textos de referência

`e2e/snapshots/text/` guarda uma linha por bloco de texto. São a fonte da verdade:
**nunca os edite para um teste passar**. Se o site difere de propósito, declare a
diferença; se difere sem querer, corrija o site.

| Referência | De onde veio |
| --- | --- |
| `politica-de-privacidade` | WordPress, lido da página pública em dezembro de 2026: o `innerText` do conteúdo principal numa janela de 1440 px |
| `colecao` | WordPress, dezembro de 2026: o `innerText` de `/colecao` seguido do de seu único catálogo |
| `formulario` | WordPress, lido do mesmo jeito em dezembro de 2026 |
| `home`, `header`, `footer` | versão A do protótipo aprovado |
| `home-faq` | versão A do protótipo aprovado: as perguntas e respostas, todas abertas |
| `revender-semijoias`, `showroom`, `semijoia-ou-bijuteria` | páginas novas, sem versão no WordPress: o texto aprovado pelo Pedro com as respostas da cliente |

### Como ligar a comparação de uma página

Crie **um arquivo novo** em `e2e/tests/pages/`, sem mexer nos outros:

```ts
// e2e/tests/pages/<pagina>.spec.ts
import { checkPage } from "../../support/check-page"

checkPage({
    path: "/<pagina>",
    reference: "<pagina>",
    title: "<título da página>",
    description: "<descrição da página>",
    heading: "<título principal>",
})
```

`checkPage()` cobre a resposta 200, o conteúdo sem JavaScript, o texto palavra por
palavra, o contraste e a ausência de rolagem lateral em três larguras (1440, 821 e
360 px), o título, a descrição, o endereço canônico, os dados de compartilhamento e o
redirecionamento da barra final.

O contraste é medido com o movimento reduzido, com tudo já no lugar, pelo axe: 4,5:1 no texto comum e 3:1 no grande. Texto que ele
não consegue medir, como o que fica sobre uma foto, também falha.

## Diferenças propositais

São declaradas **no teste que as confere**, com o motivo, o valor antigo e o novo:

```ts
const example: Difference = {
    reason: "Por que mudou, e onde foi decidido (#2).",
    before: "texto antigo",
    after: "texto novo",
}
```

Para texto, passe a lista em `textDifferences` do `checkPage()`. Uma diferença cujo
`before` não está na referência faz o teste falhar, então não sobra declaração
velha. A suíte imprime no fim todas as que usou.

As que não são texto, e por isso não aparecem nessa lista:

| Diferença | Motivo |
| --- | --- |
| Na Política de Privacidade, o título é `h1` | a página não tinha `h1` |
| O protótipo não tinha menu no celular; o site tem | a spec pede navegação no celular (#2) |
| As perguntas da home usam o texto do protótipo, e não o do WordPress, como pedia a #5 | o texto antigo destoava da home nova e tinha erros de português |
| Na home, a faixa de 30% usa um tom mais escuro que o do protótipo | texto branco sobre o tom original não chegava a 4,5:1 |
| Na home, a foto do showroom segue a margem do conteúdo, com espaço acima, em vez de ocupar a largura toda | ela encostava na seção da Fernanda (pedido do Pedro) |
| No celular, títulos, frases curtas, botões e rodapé ficam centralizados; parágrafos da Política, perguntas, passos e formulário seguem à esquerda | pedido do Pedro; no protótipo, tudo ficava à esquerda |
| O menu do celular e as perguntas abrem e fecham com movimento, menos para quem pede menos movimento no aparelho | pedido do Pedro |
| Na home e em "Revender semijoias", as barras da comissão sobem, os números contam e os passos entram ao aparecer na tela, menos para quem pede menos movimento no aparelho | pedido do Pedro |
| Na home, o botão da Maleta fica abaixo do desenho, e não sobre a sombra | ele encostava na alça em telas pequenas |
| No formulário, o exemplo de e-mail é fictício | o do WordPress era um endereço real |
| Título e descrição de busca da home, da Coleção e do Formulário, e a descrição da Política, são novos | os do WordPress não diziam o que a empresa faz, e o da Política vinha cortado (pedido do Pedro) |
| Há três páginas que o WordPress não tinha, com links no rodapé | trazer quem procura como revender semijoias (pedido do Pedro) |
| O telefone da Política não é diferença | o texto do WordPress não cita telefone |

## CI

O workflow [`site.yml`](../.github/workflows/site.yml) roda em **todo PR** e em cada
push na `development`. Não usa segredos e não publica nada. São dois checks:

| Nome exato do check | O que confere |
| --- | --- |
| `Tipos e lint` | `typecheck`, `lint` sem avisos e `format:check` |
| `Build e testes` | os dois builds, a publicação simulada, as travas de publicação e a suíte |

Para que nenhum PR entre sem eles, marque os dois nomes como obrigatórios nas regras
da `development` **e** da `main` (GitHub → Settings → Rules).

Quando `Build e testes` falha, o relatório fica no artefato `relatorio-dos-testes`,
por sete dias.
