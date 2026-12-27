# Formulário e Painel

Como um Cadastro sai do site, onde fica e quem o vê. As decisões estão na
[ADR 0002](adr/0002-cadastros-em-d1-com-painel-proprio.md).

## Caminho de um Cadastro

1. `/formulario` é estática. O formulário é uma ilha em React, com o Turnstile.
2. O navegador envia para `/api/cadastro`. A rota confere método, origem, tipo e
   tamanho do pedido, valida os dados com o mesmo schema do navegador
   (`lib/registration/schema.ts`) e só então confere o Turnstile.
3. O Cadastro é gravado no D1. O sucesso só aparece depois da gravação confirmada. Se
   ela falhar, a Candidata vê o erro com o link do WhatsApp, e o que digitou continua no
   formulário.
4. `/painel` lê o banco a cada visita e mostra a lista.

**Repetição:** o botão trava durante o envio e o token do Turnstile só vale uma vez,
então um clique duplo gera um só Cadastro.

## O que a Candidata preenche

Só o texto livre é opcional. As regras de cada campo estão no schema; os formatos de
CPF, data, CEP e telefone, em `lib/`, e servem à digitação e a quem mostrar os dados.

- A data precisa existir, não estar no futuro (no dia de Brasília) e ser de 1900 em
  diante. Menor de 18 anos envia normalmente.
- O formulário envia o que foi digitado, e o servidor converte: data em `AAAA-MM-DD`;
  CPF, CEP e telefone só com algarismos.
- CPF repetido é gravado de novo, e a resposta é a mesma de um CPF novo.
- A versão da Política aceita é `POLICY_VERSION`, em `privacy-policy.data.ts`. **Mude-a
  no mesmo commit que mudar o que a Política diz.**
- Colunas acrescentadas depois do primeiro formulário aceitam `NULL`: Cadastros antigos
  e importados podem não ter esses dados.
- O botão de WhatsApp da confirmação leva o primeiro nome na mensagem. Nenhuma medição
  pode coletar cliques ou endereços de links sozinha nessa página.

## Quem entra no Painel

O Cloudflare Access pede o login antes de o pedido chegar ao site. O Worker confere de
novo a identidade que ele manda: assinatura, emissor, destinatário, validade e e-mail.
Assim, um erro na configuração do Access não abre o Painel.

- A trava é `site/lib/server/panel-guard.ts`. Ela vale para toda rota em `/painel`,
  inclusive as que ainda vão existir, e é ela que entrega o banco à página, em
  `Astro.locals.panel`.
- Toda resposta sai sem cache, fora dos buscadores e com uma política que impede o
  navegador de carregar qualquer coisa de fora, inclusive scripts.
- Os e-mails autorizados ficam só na Cloudflare. O site não os conhece.
- **Rota nova com código precisa estar em `runWorkerFirst`**, no
  `cloudflare.config.ts`. Sem isso, ela responde 404.

## Banco

O D1 evolui por arquivos numerados em `migrations/`. **Nunca edite um que já foi
aplicado**: crie outro.

```bash
npx cf d1 migrations create descricao_da_mudanca
```

A publicação aplica as migrações antes de trocar o código, então, por alguns segundos, o
código antigo usa o banco novo. Não remova nem renomeie uma coluna no mesmo PR que deixa
de usá-la.

CPF e telefone são gravados só com algarismos, e a data do envio em UTC. O Painel mostra
a data de Brasília.

## Configuração

Nenhum valor está no repositório, que é público.

| Nome | Tipo | O que é |
| --- | --- | --- |
| `TURNSTILE_SECRET_KEY` | segredo do Worker ou do Preview | chave secreta do Turnstile |
| `ACCESS_ISSUER` | segredo do Worker ou do Preview | `https://<time>.cloudflareaccess.com`, sem barra no fim |
| `ACCESS_AUDIENCE` | segredo do Worker ou do Preview | a etiqueta AUD do aplicativo no Access |
| `TURNSTILE_SITE_KEY` | variável de **build** | chave pública do Turnstile; só a produção precisa |
| `SITE_ENVIRONMENT`, `DB` | no código | `cloudflare.config.ts` |

A homologação usa a chave pública de teste do Turnstile, que pede o
[segredo de teste](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
e aprova qualquer um.

**Falha fechada:** se faltar qualquer item, o formulário ou o Painel responde 503. Em
produção, o Painel também recusa um emissor que não seja da Cloudflare: o emissor de
teste só vale no Preview. O `cf` se recusa a publicar a produção sem os segredos, mas
não confere isso no Preview.

## Logs

Só códigos, nunca dados da Candidata nem de quem entra no Painel. Os logs de invocação
ficam desligados.

| Código | O que houve |
| --- | --- |
| `config_missing` | falta o que está em `names` |
| `config_wrong_environment` | emissor de teste em produção |
| `turnstile_refused` | verificação de segurança recusada |
| `registration_not_saved` | o banco falhou, e o Cadastro não foi gravado |
| `identity_refused` | alguém chegou ao Painel sem identidade válida |
| `unexpected_error` | qualquer outra falha, na rota indicada |

## Rodar localmente

Crie um `.dev.vars`, que fica fora do Git, com os três segredos da tabela acima. Para
mexer no visual, qualquer valor serve. O `npm run dev` conta como Preview. O envio falha,
porque o banco local não tem tabelas, e o Painel recusa a visita, porque não há Access na
máquina local. Para o caminho inteiro com Cadastros fictícios, use a homologação ou a
suíte ([`TESTING.md`](TESTING.md)).
