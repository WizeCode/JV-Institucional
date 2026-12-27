# Importação dos Cadastros antigos

Um comando, rodado na máquina da WizeCode, lê a exportação do WordPress (Fluent
Forms), em JSON ou CSV, e grava os Cadastros antigos no banco do Painel. O arquivo real tem CPF e
restrição de crédito: **nunca o coloque no repositório**, em PR, issue, e-mail ou
conversa. A importação real acontece uma vez, na virada.

## O que acontece

- Cada Cadastro entra com a data original (hora de Brasília) e origem **importação**.
  Nenhum e-mail é enviado.
- Status inicial, pelo `ID de envio` do site antigo: até o **170** entra **em análise**;
  do **171** em diante, **nova**.
- Dados que o formulário novo recusaria (CPF inválido, data que não existe) **entram**.
  O resumo mostra o motivo e só o número: a linha da planilha no CSV, o `ID de envio`
  no JSON. CPF, CEP e telefone são guardados só com os algarismos.
- Resposta que o Cadastro antigo não tem fica como **não informado**, nunca como "Não".
- Ficam de fora, também apontados pelo número: o que está na lixeira ou marcado como
  spam, o que não tem data ou `ID de envio`, `ID de envio` repetido e linha com colunas
  a mais ou a menos.
- Cadastros de teste feitos no site antigo entram também: ponha-os na lixeira do
  WordPress antes de exportar.
- Rodar de novo não duplica nem apaga a Análise já feita: o número de envio do site
  antigo identifica cada Cadastro. Um importado que foi excluído não volta.
- **Em análise não protege da exclusão.** A cliente precisa marcar como aprovadas as
  Revendedoras atuais nos **90 dias** seguintes: depois disso, o que não foi aprovado e
  tem mais de 2 anos é apagado.

## Roteiro

1. No WordPress: **Fluent Forms → Entries**, formulário de cadastro, **Export → JSON**.
   O JSON traz sempre a data e o número de cada Cadastro. Salve fora da pasta do
   repositório. Também serve o CSV, desde que venha com as colunas `ID de envio` e
   `Data de criação do envio`; sem elas o comando recusa o arquivo.
2. No repositório, na `development` atualizada: `npm ci`.
3. Confira o arquivo, sem gravar nada:

    ```bash
    npm run import:cadastros -- /caminho/arquivo.json --conferir
    ```

    Se faltar uma coluna, o comando diz qual e mostra os títulos que não reconheceu.
    Os títulos aceitos estão em `scripts/import/records.ts`. Não mude os dados do
    arquivo para resolver.

4. Entre na Cloudflare: `npx cf auth login`. Se a sua conta tiver mais de uma
   organização, defina `CLOUDFLARE_ACCOUNT_ID` com a da zona `jadevine.com.br`.
5. Ensaie na homologação **com o arquivo fictício**, nunca com o real:

    ```bash
    npm run import:cadastros -- e2e/fixtures/cadastros-antigos.csv --homologacao
    ```

6. Na virada, grave na produção. O comando mostra o resumo e só grava depois que você
   digitar `produção`:

    ```bash
    npm run import:cadastros -- /caminho/arquivo.json --producao
    ```

7. Compare no Painel a quantidade e alguns Cadastros com a tela do WordPress.
8. **Apague o arquivo exportado**, inclusive da pasta de downloads e da lixeira.

Se o comando parar no meio, resolva o erro e rode de novo. Rode em um computador só
seu: enquanto grava, os dados passam pela linha de comando do `cf`, que outros usuários
da mesma máquina poderiam ver.

## Desfazer

Isto apaga **todos** os importados do banco escolhido, inclusive o status e a Observação
que a cliente já tiver escrito neles. Os Cadastros do site novo não são tocados. A
segunda linha permite importar de novo; sem ela, os apagados não voltam. Ela também
esquece o que a cliente excluiu: exclua outra vez depois de reimportar.

```bash
npx cf d1 list
npx cf d1 raw <ID do banco> --sql "DELETE FROM registrations WHERE source = 'import'"
npx cf d1 raw <ID do banco> --sql "DELETE FROM deleted_imports"
```

O D1 também volta o banco inteiro a um momento anterior (`npx cf d1 time-travel`), por 7
dias no plano gratuito ou 30 no pago. Isso desfaz tudo o que houve depois, inclusive
Cadastros novos do site.
