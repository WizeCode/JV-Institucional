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
4. Depois da resposta, sai o aviso por e-mail para a JadeVine.
5. `/painel` lê o banco a cada visita e mostra a lista, que filtra por status, com a ficha
   aberta ao lado.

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

## E-mails

| Quando | Para quem | O que leva |
| --- | --- | --- |
| Cadastro gravado | JadeVine; fora da produção, WizeCode | nome, cidade e link do Painel |
| O banco falhou | WizeCode | nenhum dado da Candidata |

Saem pelo Email Service da Cloudflare, depois da resposta. Se o envio falhar, ou faltar
configuração, o Cadastro e a resposta não mudam: fica só um código no log. **Fora da
produção, nada vai para a JadeVine**, mesmo com `NOTICE_RECIPIENT` preenchido, e o assunto
começa com `[Teste]`. Os textos estão em `site/data/email.data.ts`.

## Lista e ficha

As duas ficam lado a lado (`panel-workspace.astro`); no celular, uma toma o lugar da outra.
A lista fecha para focar em uma ficha.

- Abrir outra ficha, buscar e filtrar troca só a parte que muda
  (`site/lib/workspace.client.js`). Assim, a busca, as marcadas e a posição na lista
  continuam. O endereço passa a ser o da ficha, sem a busca: ao recarregar, a lista volta
  inteira.
- As setas da ficha seguem a ordem do que a lista mostra.
- Uma ficha que muda de status continua na lista, mesmo fora do filtro, até a próxima
  busca ou filtro. As contagens mudam na hora.
- Trocar de ficha espera salvar a que está aberta. Se não salvar, ela fica.
- Se o login venceu, o navegador recarrega a página para pedi-lo de novo.
- **Sem JavaScript** tudo vira link e formulário, com os botões Buscar e Salvar.
- A lista não leva CPF, e-mail nem telefone.

## Análise

`/painel/cadastros/<id>` é a ficha: os dados da Candidata, o WhatsApp dela, o status e a
Observação.

**Status:** todo Cadastro chega como nova. Abrir a ficha o passa sozinho para em análise,
o que separa os vistos dos não vistos, e nada o devolve a nova. À mão, a cliente só marca
Aprovada ou Recusada; "Voltar para Em análise" desfaz a marcação, na hora ou depois.

- É a visita à ficha que grava (`markSeen`), e vale para quem quer que entre no Painel. Ver a
  lista, imprimir ou baixar não conta.
- É a única mudança feita por um `GET`: um link de fora só conseguiria marcar um Cadastro
  como visto.

**WhatsApp:** o botão abre a conversa com a mensagem do status marcado, que dá para editar
antes de enviar. Os textos estão em `panel.data.ts`; `{nome}` vira o primeiro nome. A de
recusa não diz o motivo nem cita crédito.

**Salvamento automático:** o status é salvo no clique, e a Observação, quando a digitação
para, ao sair do campo e ao sair da página (`site/lib/review.client.js`).

- Vai só o que mudou, para uma aba antiga não desfazer o que outra salvou.
- Se não salvar, a ficha avisa, mantém o texto e oferece tentar de novo; o navegador
  pergunta antes de sair. O texto não é guardado no aparelho.
- Tirar a aprovação de um Cadastro vencido, que seria apagado na madrugada seguinte, pede
  confirmação antes de salvar.
- Depois de salvar, a folha de impressão e o prazo são trocados pelos que o servidor manda.
- Sem JavaScript, a ficha volta a ter o botão Salvar, sem a confirmação.

**Menor de 18:** pela data de nascimento, no dia do envio em Brasília. Também é calculado
na consulta. Cadastros sem data de nascimento não são sinalizados, e a ficha mostra "Não
informado" no que eles não têm.

**Já enviou antes:** há um Cadastro mais antigo com o mesmo CPF. É calculado na consulta,
não gravado, e a ficha leva a todos os outros do mesmo CPF, inclusive os mais novos.

## Busca e exportação

**Busca:** por nome, cidade ou e-mail, sem ligar para acentos, maiúsculas e pontuação, ou
por um pedaço do CPF ou do telefone. O que se busca vai no corpo de um `POST`, nunca no
endereço, que fica no histórico e em logs; por isso, com uma busca ativa, o filtro por
status também vai por `POST`. A comparação é feita em `lib/registration/search.ts`, e não
no SQL, que não ignora acentos.

**Selecionar:** imprimir e baixar valem só para as marcadas na lista. "Selecionar todos"
marca o que a busca e o filtro mostram, e o que sai da lista deixa de estar marcado. Um
pedido sem nenhuma marcada volta à lista e não é registrado.

**Exportação:** "Baixar Excel" (`POST /painel/exportar`) baixa um CSV das marcadas: `;` entre as colunas e marca UTF-8, como o Excel em português espera. O que
começaria uma fórmula (`=`, `+`, `-`, `@`) ganha um apóstrofo na frente; no Instagram,
o `@` de um nome de usuário sai. O arquivo tem todos os dados das Candidatas: depois de
baixado, o site não o alcança mais, nem pelo prazo nem pela exclusão.

## Impressão

**Ficha:** o botão Imprimir, ou o Ctrl+P do navegador, leva ao papel só a folha do
Cadastro, com o status e a Observação (`registration-sheet.astro`). Mostra o que está
salvo; o botão espera salvar o que acabou de ser digitado.

**Várias:** "Imprimir", na lista, manda por `POST /painel/imprimir` as marcadas, uma por
folha, em outra aba, para a lista não perder a busca nem as marcadas. É registrada como
exportação.

**Script:** o Painel só tem um, no fim de cada página, feito dos arquivos `.client.js`
(`site/lib/panel-script.ts`). A política da trava libera só esse texto, pelo hash. Sem
JavaScript o botão Imprimir não aparece.

## Exclusão e prazo

**Pela cliente:** a ficha leva a `/painel/cadastros/<id>/excluir`, que pede confirmação.
Abrir a página não apaga nada; só o botão apaga.

**Sozinha:** todo dia, às 3h de Brasília, uma rotina apaga os Cadastros nova, em análise e
recusada que passaram do prazo:

| Cadastro | Prazo |
| --- | --- |
| do site | 2 anos do envio |
| importado | 2 anos do envio, e nunca antes de 90 dias da importação |
| aprovado | nenhum: só sai se alguém excluir |

- O prazo é uma conta só, `DEADLINE`, em `lib/registration/adapters/d1.ts`. A rotina e a
  ficha usam a mesma, então a data mostrada é a que vale. Se uma data não puder ser lida, o
  Cadastro fica.
- Mudar o status muda o prazo na hora: um Cadastro antigo que deixa de ser aprovado é
  apagado na próxima rotina, e a ficha avisa.
- A rotina começa em `site/worker.ts`, e o horário está no `cloudflare.config.ts`. **A
  Cloudflare não a executa em Preview**: na homologação nada é apagado sozinho.

**Registro:** a tabela `audit_log` guarda a ação (`export`, `delete` ou `expire`), o e-mail
de quem fez, a data e a quantidade, sem nada da Candidata, nem o identificador do Cadastro.
A rotina entra como `expire`, sem e-mail, e só quando apaga algo. A exclusão e o registro
são gravados juntos: ou os dois, ou nenhum. Nenhuma tela mostra o registro.

Para consultar o registro ou recuperar o que foi apagado, ver
[`OPERATIONS.md`](OPERATIONS.md#cadastros-apagados).

## Cadastros antigos

Os do WordPress são trazidos por um comando, descrito em
[`IMPORTACAO.md`](IMPORTACAO.md), com origem `import` e a data original em `sent_at`. O
gatilho `remember_deleted_import` guarda o número dos importados que forem excluídos,
para uma nova importação não os trazer de volta.

## Quem entra no Painel

O Cloudflare Access pede o login antes de o pedido chegar ao site. O Worker confere de
novo a identidade que ele manda: assinatura, emissor, destinatário, validade e e-mail.
Assim, um erro na configuração do Access não abre o Painel.

- Toda alteração (qualquer pedido que não seja `GET` ou `HEAD`) precisa vir do próprio
  Painel: sem o cabeçalho `Origin` dele, a trava recusa.
- A trava é `site/lib/server/panel-guard.ts`. Ela vale para toda rota em `/painel`,
  inclusive as que ainda vão existir, e é ela que entrega o banco à página, em
  `Astro.locals.panel`.
- Toda resposta sai sem cache, fora dos buscadores e com uma política que impede o
  navegador de carregar qualquer coisa de fora, inclusive scripts. O script do Painel só
  fala com o próprio site.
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
| `NOTICE_SENDER` | segredo do Worker ou do Preview | endereço que envia, de um domínio ligado ao Email Sending |
| `NOTICE_RECIPIENT` | segredo do Worker | e-mail da JadeVine que recebe o aviso; o Preview não usa |
| `ALERT_RECIPIENT` | segredo do Worker ou do Preview | e-mail da WizeCode |
| `TURNSTILE_SITE_KEY` | variável de **build** | chave pública do Turnstile; só a produção precisa |
| `SITE_ENVIRONMENT`, `DB`, `EMAIL` | no código | `cloudflare.config.ts` |

A homologação usa a chave pública de teste do Turnstile, que pede o
[segredo de teste](https://developers.cloudflare.com/turnstile/troubleshooting/testing/)
e aprova qualquer um.

**Falha fechada:** se faltar qualquer item do formulário ou do Painel, o formulário ou o Painel responde 503. Em
produção, o Painel também recusa um emissor que não seja da Cloudflare: o emissor de
teste só vale no Preview. O `cf` se recusa a publicar a produção sem os segredos, mas
não confere isso no Preview.

## Cookies e medição

- O aviso de cookies aparece até a visitante escolher; o link "Gerenciar cookies" do
  rodapé o reabre. A escolha fica no cookie `consentimento`.
- O Pixel da Meta (`lib/measurement/`) só carrega depois do aceite, e só em
  `www.jadevine.com.br`. Homologação e máquina local não mandam nada.
- Retirar o aceite apaga `_fbp` e `_fbc` e recarrega a página. No formulário, o que
  estava digitado se perde.
- `Lead` sai depois da gravação confirmada, sem nenhum dado da Candidata. A coleta
  automática (`autoConfig`) fica desligada.
- **Correspondência avançada automática** é uma opção da conta, no Gerenciador de
  Eventos da Meta, e o código não a controla. Ela precisa ficar **desligada**.
- O Painel usa outro layout e não tem aviso nem Pixel.

## Logs

Só códigos, nunca dados da Candidata nem de quem entra no Painel. Os logs de invocação
ficam desligados.

| Código | O que houve |
| --- | --- |
| `config_missing` | falta o que está em `names` |
| `config_wrong_environment` | emissor de teste em produção |
| `turnstile_refused` | verificação de segurança recusada |
| `registration_not_saved` | o banco falhou, e o Cadastro não foi gravado |
| `email_not_sent` | o aviso (`notice`) ou o alerta (`alert`) não saiu, com o código do erro |
| `identity_refused` | alguém chegou ao Painel sem identidade válida |
| `unexpected_error` | qualquer outra falha, na rota indicada (`retention` é a rotina diária) |

## Rodar localmente

Crie um `.dev.vars`, que fica fora do Git, com os segredos da tabela acima. Para
mexer no visual, qualquer valor serve. O `npm run dev` conta como Preview. O envio falha,
porque o banco local não tem tabelas, o Painel recusa a visita, porque não há Access na
máquina local, e nenhum e-mail sai: o envio é simulado. Para o caminho inteiro com Cadastros fictícios, use a homologação ou a
suíte ([`TESTING.md`](TESTING.md)).
