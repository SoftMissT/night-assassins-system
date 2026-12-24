# Design curto: captura de erros e Registro de Erros

Data: 2026-12-24. Projeto 1 do roteiro `2026-12-24-roteiro-sistema-redondo.md`.

## Por quê

"Redondo" quer dizer sem erro. Para o Nelson saber o que quebrou na mesa sem abrir o console, todo erro do sistema fica registrado num Diário.

## Abordagens

- **A. Dentro do sistema (escolhida pelo Nelson).** Captura desde que o mundo abre, sem ninguém precisar rodar nada.
- B. Só uma macro de mundo. Descartada porque perde os erros que acontecem antes de a macro rodar, que costumam ser os mais graves.

## O que é construído

- **Captura:** um módulo `module/core/error-log.mjs` é instalado no `init`. Ele escuta `error` e `unhandledrejection` da janela e envolve, num wrapper com `try/catch` que registra e relança, os pontos de entrada do sistema: hooks registrados, ações das fichas e apps. Só entra no registro o que tem `night-assassins` na pilha ou o que vem do wrapper.
- **Registro:** cada entrada guarda data e hora, usuário, mensagem, pilha, contexto (ficha ou ator, ação, app) e versão do sistema e do Foundry.
- **Duplicados:** erros com a mesma mensagem e a mesma primeira linha da pilha viram uma só entrada, com contador e data da última ocorrência.
- **Gravação:** só o GM grava. Erros no cliente de um jogador chegam ao GM por socket (`system.json` passa a ter `"socket": true`). Sem GM conectado, ficam numa fila local do cliente e são enviados quando um GM entrar.
- **Diário:** JournalEntry "Registro de Erros", com uma página por dia, visível só para o GM. Fica com limite de tamanho, e as entradas mais antigas são descartadas acima dele.
- **Macro no compêndio:** "Registro de Erros". Abre o Diário, exporta em JSON e limpa (pedindo confirmação).
- **Proteção:** uma falha dentro do próprio registrador nunca gera outro registro (sem recursão) e nunca quebra o jogo.

## Fora do escopo

Erros de outros módulos e do core que não passam pelo sistema.

## Decisões da construtora (TANG-ROU)

- Nome do arquivo e do Diário; limite de 500 entradas por página.
- Configuração `errorLog.enabled`, ligada por padrão.
- APIs do Foundry v14 (JournalEntry, sockets, settings) conferidas no Context7 antes de codar.
- Testes Node para a deduplicação, o filtro e a fila; gate runtime na 30001 com um erro provocado no GM e no jogador.
