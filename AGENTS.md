# AGENTS.md

Regras de trabalho neste repositório. Valem para qualquer agente de IA. São as do
site da Derivada (`WizeCode/DD-Institucional`), adaptadas. Este é o resumo
imperativo de `docs/CONVENTIONS.md`; leia o documento completo quando precisar do
**porquê** de uma regra.

## Stack

Astro (páginas estáticas) no Cloudflare Workers · TypeScript · Tailwind v4 ·
Prettier · ESLint · D1 (Cadastros). React só onde há estado (o formulário). Suíte Playwright (`docs/TESTING.md`); não há testes unitários.
Valide com `npm run typecheck`, `npm run lint`, `npm run format:check`,
`npm run test:e2e` e o navegador.

## Fidelidade

- **Home, cabeçalho e rodapé:** visual e texto da versão A do protótipo, aprovada
  pelo Pedro (#2).
- **Outras páginas:** visual novo, texto **idêntico** ao do WordPress, inclusive os
  erros conhecidos. Não corrija português nem promessa.
- Imagens e fontes são servidas pelo próprio site. Nada de terceiros sem
  consentimento.
- Diferença proposital é declarada no teste, com o motivo (`docs/TESTING.md`).

## Aparência

- Cores só pelos nomes de `site/styles/globals.css`, nunca pelo código da cor.
- Sobre o turquesa, o texto é **sempre escuro**. Contraste mínimo de 4,5:1.
- Nenhuma página rola para o lado, a partir de 360 px.
- Tudo funciona por teclado, com foco visível.

## Componentes e conteúdo

- **Conteúdo nunca vive dentro do componente.** Todo texto vai em
  `site/data/*.data.ts`, **inclusive texto curto**. Sem exceção de tamanho.
- **Telefone, WhatsApp, Instagram e endereço** vêm de `lib/contact.ts`, e de nenhum
  outro lugar.
- **Props de conteúdo são obrigatórias.** Só props de *layout* têm default.
- **Dados são serializáveis:** string, número, array, objeto simples (inclusive a
  imagem importada). **Nunca JSX, markup nem função no `.data.ts`.**
- **A página é só composição:** `site/pages/*.astro` importa o `.data.ts`,
  escolhe componentes, injeta props.

## Astro ou React

`.astro` por padrão: sai HTML, sem JavaScript no navegador. React (`.tsx`) só onde
há estado de verdade, como ilha (`client:*`). Interação pequena vira HTML nativo
(o menu do celular é um `popover`), CSS ou um `<script>` no próprio `.astro`.

## Variante ou componente novo

> Se a variação **cabe num `cva()`**, é uma variante. Se **não cabe**, é um
> componente novo.

Use `cva()` + `VariantProps` e componha com `cn()`. **Nunca use `!important`.**

## Onde cada coisa mora

| Pasta | O que entra |
| --- | --- |
| `site/pages/` | rotas |
| `site/layouts/` | o documento comum a toda página |
| `site/worker.ts` | o que a Cloudflare chama: visita e rotina diária |
| `site/data/` | todo o conteúdo |
| `site/components/layout/` | **só o que é global**: cabeçalho, rodapé, menus |
| `site/components/sections/` | blocos de seção concretos |
| `site/components/templates/` | composições de **página inteira** alimentadas por `data` |
| `site/components/forms/` | formulários |
| `site/components/ui/` | primitivos do site em Astro |
| `site/components/seo/` | metadados |
| `site/lib/` | o que liga as páginas às rotas; em `server/`, só o que roda no Worker |
| `site/integrations/` | o que roda no build |
| `site/assets/` | imagens e fontes processadas no build |
| `lib/` | fontes de verdade compartilhadas (inclusive a aparência dos botões), validação e adaptadores |
| `public/` | arquivos servidos como estão |
| `migrations/` | evolução do banco D1 |
| `scripts/` | comandos rodados à mão pela WizeCode ([importação](docs/IMPORTACAO.md)) |
| `e2e/` | suíte e textos de referência |

Pasta que ainda não existe nasce com o primeiro arquivo dela.

## Fornecedores

Fornecedor de infraestrutura **nunca é importado direto** numa página ou
componente: sempre atrás de uma interface que o app define, em `lib/`. O **ESLint
barra** esses imports; não crie exceção.

## Formulário e Painel

Ver `docs/CADASTROS.md`.

- Toda rota do Painel fica em `/painel`, onde a trava confere a identidade. O banco só
  chega à página por `Astro.locals.panel`.
- Rota nova com código entra em `runWorkerFirst` e manda `X-Robots-Tag` ela mesma.
- O banco muda por arquivo novo em `migrations/`. Nunca edite um já aplicado.
- **Log só com código**, nunca com dado de Candidata nem mensagem de erro.

## Idioma

- **Inglês:** arquivos, componentes, props, variáveis, funções e comentários.
- **pt-BR:** rotas, conteúdo (`*.data.ts`), nomes de teste e documentação, com o
  vocabulário de `CONTEXT.md`.

## Comentários

Curtos. Não comente o óbvio; comente **restrição e motivo**. Use **JSDoc no topo**
de sections, templates e layouts explicando *como usar*.

## Estilo e formatação

Ordem das classes Tailwind é **automática**: rode `npm run format`.

## Git

- `feature/*` e `fix/*` nascem de **`development`** → PR com **squash**.
- `development` → `main`: PR com **merge normal**. **Nunca squash**.
- `hotfix/*` nasce de **`main`** e volta para `main` **e** `development`.
- Versão se marca com **tag**. Não usamos `release/*`.
- **Nunca** `reset --hard` ou `push --force` na `development` nem na `main`.
- Não commite sem o Pedro pedir explicitamente. Commit e PR saem só com a autoria
  dele, sem assinatura de agente.
- **O repositório é público:** nenhum segredo, e-mail de acesso ao Painel, CSV ou
  dado de Candidata em código, commit, issue ou PR. Teste só com dado fictício.

## Agent skills

### Issue tracker

Specs e tickets vivem no GitHub Issues de `WizeCode/JV-Institucional` (repositório público). Ver `docs/agents/issue-tracker.md`.

### Triage labels

Vocabulário padrão: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. Ver `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` e `docs/adr/` na raiz. Ver `docs/agents/domain.md`.
