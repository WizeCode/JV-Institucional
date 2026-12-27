# Cadastros em D1, com Painel próprio atrás do Cloudflare Access

O Cadastro traz CPF, endereço e restrição de crédito, então fica em um só lugar: um banco D1, consultado em `/painel`, com entrada pelo Cloudflare Access. Diferente da Derivada, ele não passa pelo n8n, por planilha nem por e-mail de backup; o aviso por e-mail leva só nome, cidade e o link do Painel.

## Considered Options

- **Google Sheets via n8n**, como na Derivada: mais rápido de fazer, mas espalha CPF em planilhas fáceis de copiar e é pior de usar.
- **Só e-mail**: quase sem manutenção, mas sem lista, busca nem prazo de exclusão.

## Consequences

- A WizeCode mantém um pequeno sistema, não só um site estático.
- Se o banco falhar, o Cadastro não é guardado em outro lugar. A Candidata vê o erro, mantém o que digitou e recebe o link do WhatsApp; a WizeCode recebe um alerta sem dados.
- Uma rotina diária apaga, 2 anos depois do envio, o Cadastro que não foi aprovado. O importado do site antigo tem ao menos 90 dias no Painel antes disso, para a JadeVine marcar quem já é Revendedora. O aprovado fica até a JadeVine excluir. O que foi apagado ainda pode ser recuperado pelo D1 durante o prazo de recuperação do plano.
