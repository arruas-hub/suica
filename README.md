# Suíça

App pessoal de faculdade, dinheiro, treino e metas, para iPhone e iPad. Abre pela tela de início, funciona sem internet e guarda tudo só no aparelho.

## Usar aqui

- `npm install` e `npm run build`: monta o app em `docs/` e a versão de teste em `teste/index.html`
- `npm run serve`: abre em http://localhost:4173
- `npm test`: confere as contas, datas, frases e extratos

## Colocar no ar

O app é só a pasta `docs/`, sem servidor. O GitHub Pages publica essa pasta: em Settings, Pages, escolha "Deploy from a branch", `main` e `/docs`. Depois disso, cada mudança enviada para `main` atualiza o app sozinha.

O que vai para lá é só o programa. O que você anota nunca sai do aparelho.

O endereço não pode mudar depois: os dados ficam presos a ele. Se precisar trocar, guarde uma cópia nos Ajustes antes e volte a cópia no endereço novo.

## Instalar no iPhone e no iPad

1. Abra o endereço no Safari.
2. Toque em compartilhar (pode estar dentro dos três pontos) e em "Adicionar à Tela de Início".
3. Abra pelo ícone do bulldog e cadastre tudo lá dentro. O que for anotado no Safari não passa para o app.

iPhone e iPad guardam dados separados. Para levar de um para o outro, use Ajustes, "Guardar cópia" e "Voltar uma cópia".

## Onde mexer

- `src/lib/`: contas e regras (datas, notas, dinheiro, treino, metas, frases, extrato)
- `src/vm.js` e `src/vm2.js`: o que cada tela mostra
- `src/views/`: o desenho das telas
- `src/forms.js`: os formulários
- `tools/icones.py`: refaz ícones e telas de abertura

## Banco ligado

A pasta `banco/` é um servidor pequeno para o Cloudflare (plano grátis). Ele guarda a chave do Pluggy, lê saldo e gastos e entrega só para quem tem o código do app. Nenhuma chave fica neste repositório. O passo a passo está no app: Ajustes, Banco, Ligar.

- O app busca ao abrir, no máximo a cada hora e meia. O saldo na hora tem limite mensal imposto pelo banco.
- `src/lib/link.js` encaixa os lançamentos sem repetir o que já foi anotado. `test/link.test.mjs` testa isso com um banco inventado.
- A chave do Pluggy vence em 180 dias: gere outra no Passport e troque no Cloudflare.
