# Publicação e operação

Quem publica é o **Workers Builds**, da Cloudflare. O CI só testa. O repositório é
público: nada de segredo, token, e-mail de acesso nem identificador de conta ou de
banco aqui, em PRs ou em issues.

## Homologação

Há um Worker só, `jadevine-institucional`. A homologação é um
[Preview](https://developers.cloudflare.com/workers/previews/) dele, como no site da
Derivada:

| | Homologação | Produção |
| --- | --- | --- |
| Endereço | `https://staging.site.jadevine.com.br` | nenhum: o `www` continua no WordPress |
| Quando | push na `development` | ainda não configurado; vem na virada |
| Build | `npm run build:preview` | `npm run build` |
| Buscadores | bloqueados em toda resposta (`X-Robots-Tag`) | liberados |
| Banco D1 | `jadevine-cadastros-staging` | `jadevine-cadastros` |

Comando de build:

```bash
[ "$WORKERS_CI_BRANCH" != development ] || npm run build:preview
```

Comando de deploy:

```bash
[ "$WORKERS_CI_BRANCH" != development ] || { { [ ! -d migrations ] || npx cf d1 migrations apply "$D1_STAGING_ID"; } && npx cf previews deploy --prebuilt --preview-name staging; }
```

`D1_STAGING_ID` é uma variável de **build**, cadastrada no Workers Builds com o ID do
banco de homologação. Sem ela o build para: o `cf` publicaria o Preview sem banco, sem
avisar.

As migrações rodam antes da publicação. Para isso, o token do Workers Builds precisa
da permissão **D1: Edit**, que o token criado automaticamente não traz.

A Cloudflare bloqueia buscadores nos Previews do `workers.dev`, mas **não** nos de
domínio próprio. Quem bloqueia é `site/integrations/edge-rules.ts`. Rota gerada por
código não passa pelo `_headers` e precisa mandar o cabeçalho ela mesma.

### O que impede publicar errado

- **Outra branch:** os builds de prévia valem para todas as branches. A trava fica no
  próprio comando: fora da `development`, ele termina com sucesso sem publicar.
  **Não a remova.** Sem ela, `site/integrations/publish-check.ts` ainda interrompe o
  build, mas não segura quem altere esse arquivo na própria branch.
- **Ambiente trocado:** o `cf` recusa publicar um build de Preview em produção, e o
  contrário.
- **Código quebrado:** o Workers Builds **não espera o CI**. A proteção é o merge: a
  `development` só deve aceitar PR com os checks verdes
  ([`TESTING.md`](TESTING.md#ci)).

## Buscadores

O build escreve `/sitemap.xml` com as páginas estáticas, menos a 404
(`site/integrations/sitemap.ts`). O Painel nunca entra. Os endereços dos sitemaps do
WordPress redirecionam para ele (`site/integrations/edge-rules.ts`).

O `public/robots.txt` não tem regra para robôs de IA: quem as põe é a Cloudflare, na
zona, na frente do arquivo do site. Não desligue essa opção na virada. Confira que as
duas partes aparecem, a da Cloudflare (`Managed content`) e a linha `Sitemap`:

```bash
curl -s https://www.jadevine.com.br/robots.txt
```

## Configuração na Cloudflare

Feita uma vez, à mão, na conta que tem a zona `jadevine.com.br`.

1. Crie o banco D1 `jadevine-cadastros-staging`.
2. Crie o Worker `jadevine-institucional`, ligue-o a este repositório, com `main`
   como branch de produção, os builds de prévia **ligados** e os comandos acima. O
   Node vem do `.nvmrc`. A `main` ainda não publica nada: os dois comandos terminam
   sem fazer nada fora da `development`.
3. Desligue o `workers.dev`, de produção e de Preview. Não ligue rota nem domínio de
   produção.
4. Publique uma versão provisória em produção, que só responde 404 com `noindex` e não
   tem endereço público. A Cloudflare recusa o domínio de Preview (erro 100124)
   enquanto o Worker não tiver um deploy de produção.
5. Confira que o DNS não tem registro para `site` nem `*.site`. No Worker, adicione o
   domínio `site.jadevine.com.br` **só para Preview**. A Cloudflare cria o curinga e o
   certificado, que pode demorar. O domínio fica fora do `cloudflare.config.ts` de
   propósito: com ele no arquivo, cada deploy substituiria, sem perguntar, um registro
   de DNS que já existisse.
6. Crie uma regra de configuração na zona, só para `staging.site.jadevine.com.br`, que
   desligue o Rocket Loader e a ofuscação de e-mail. Os dois alteram o HTML publicado.
7. No Access, crie um aplicativo *self-hosted* para
   `staging.site.jadevine.com.br/painel` e `/painel/*`, com login só por código no
   e-mail (*One-time PIN*) e sessão de 7 dias. Os e-mails autorizados ficam só na
   política do Access.
   A conta exige MFA em todo aplicativo do Access. Neste, escolha **Disable MFA**: o
   combinado é só o código no e-mail. O aplicativo de produção precisa do mesmo.
8. Cadastre no Preview `staging` os segredos que o formulário, o Painel e os e-mails
   pedem ([`CADASTROS.md`](CADASTROS.md#configuração)), depois da primeira publicação.
   Os da *Previews Base* não chegaram a ela. Cada publicação herda os da anterior;
   apagar o Preview apaga os segredos.

### E-mails

1. No Email Service, ligue ao **Email Sending** um subdomínio só para os avisos. Não use
   a raiz: a ligação cria um registro DMARC `p=reject`, que recusaria o e-mail que outro
   servidor mande em nome dela.
2. Em *Destination addresses*, cadastre o e-mail da JadeVine e o da WizeCode. Cada um
   recebe um link e precisa confirmar. Para endereços confirmados o envio é gratuito;
   sem a confirmação, o plano gratuito não envia.

## Conferir depois de publicar

```bash
curl -sI https://staging.site.jadevine.com.br | grep -i x-robots-tag
```

Deve mostrar `noindex, nofollow`. O `www` precisa continuar no WordPress: este comando
deve imprimir um número maior que zero.

```bash
curl -s https://www.jadevine.com.br/ | grep -o wp-content | wc -l
```

## Cadastros apagados

Quem apagou e quando:

```bash
npx cf d1 query <ID do banco> --sql "SELECT * FROM audit_log ORDER BY id DESC LIMIT 20"
```

As execuções da rotina diária e as falhas aparecem no Worker, junto do *Cron
Trigger*, em *Settings*. Em Preview ela não roda.

O D1 guarda o histórico do banco por **7 dias no plano gratuito ou 30 no pago**
([Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)). Depois
disso, não há como recuperar. A volta é do **banco inteiro**, então os Cadastros e as
Análises feitos depois do momento escolhido somem dele. Para recuperar só o que falta:

1. Anote o ponto atual: `npx cf d1 time-travel get-bookmark <ID do banco>`.
2. Volte para antes da exclusão:
   `npx cf d1 time-travel restore <ID do banco> --timestamp <data em ISO 8601>`.
3. Copie as linhas que faltam. É dado pessoal: não salve em pasta sincronizada nem no
   repositório.
4. Volte ao ponto anotado: `npx cf d1 time-travel restore <ID do banco> --bookmark <ponto>`.
5. Grave as linhas de novo. Se o prazo delas já venceu, a próxima rotina as apaga outra
   vez, a menos que estejam aprovadas.

Faça isso num horário calmo: entre os passos 2 e 4, o que chegar pelo site se perde.

## Voltar uma versão

Reverta a mudança por PR na `development`. O merge publica a versão revertida. O
Rollback do painel não serve: ele age sobre a produção, e um Preview sempre mostra a
última publicação dele.
