# JadeVine Semijoias: site institucional

Site público da **JadeVine Semijoias**, em Astro, feito para o Cloudflare Workers.
Substitui o site em WordPress. Mantido pela WizeCode.

## Como rodar localmente

Requisitos: a versão do Node em [`.nvmrc`](.nvmrc) e npm. Não é preciso conta na
Cloudflare nem segredo.

```bash
npm ci
```

```bash
npm run dev
```

O site fica em [http://localhost:4321](http://localhost:4321). O `dev` não aplica os
redirecionamentos; para vê-los, use `npm run build` e `npm run preview`.

Para construir e testar o site, instale o navegador uma vez e rode a suíte:

```bash
npx playwright install chromium
```

```bash
npm run test:e2e
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | servidor de desenvolvimento |
| `npm run build` | build de produção |
| `npm run build:preview` | build da homologação, fora dos buscadores |
| `npm run preview` | serve o último build no mesmo motor da Cloudflare |
| `npm run typecheck` | tipos do site, da suíte e de `lib/` |
| `npm run lint` | ESLint, inclusive em `.astro` |
| `npm run format` | Prettier (`format:check` só confere) |
| `npm run test:e2e` | build e suíte Playwright ([`docs/TESTING.md`](docs/TESTING.md)) |

## Publicação

O Workers Builds publica a homologação, `https://staging.site.jadevine.com.br`, a cada
merge na `development`, e a produção, `https://www.jadevine.com.br`, a cada merge na
`main`. Ver [`docs/OPERATIONS.md`](docs/OPERATIONS.md).

## Documentação

- [`AGENTS.md`](AGENTS.md): regras de trabalho, em resumo.
- [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md): as mesmas regras com o porquê, e
  o fluxo de branches.
- [`docs/TESTING.md`](docs/TESTING.md): testes, textos de referência, diferenças
  propositais e CI.
- [`docs/OPERATIONS.md`](docs/OPERATIONS.md): publicação, homologação e configuração na
  Cloudflare.
- [`docs/CADASTROS.md`](docs/CADASTROS.md): formulário, banco, Painel e o que
  precisa estar configurado.
- [`CONTEXT.md`](CONTEXT.md): vocabulário do projeto.
- [`docs/adr/`](docs/adr): decisões de arquitetura.

O repositório é público: nunca commite segredo nem dado de Candidata.
