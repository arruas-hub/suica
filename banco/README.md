# Ponte do banco

Um servidor pequeno que lê o saldo e os gastos no Pluggy e entrega para o app Suíça. Existe para a chave do Pluggy não ficar no código público.

- Só faz leitura (`GET`). Não existe aqui nenhum caminho de pagamento.
- Não guarda extrato nem registra pedidos.
- Só responde a quem tem o código do app.

[Instalar no Cloudflare](https://deploy.workers.cloudflare.com/?url=https://github.com/arruas-hub/suica/tree/main/banco)

As chaves são digitadas na página do Cloudflare e nunca entram no GitHub.
