# QA — Criador de Kekkijutsu

**Data:** 2026-12-02
**Foundry:** 14.367
**Sistema:** night-assassins 0.0.4
**Mundo:** `qa-night-assassins` (GM `Gamemaster`)
**Ator:** `QA Oni 12` (`a1qeCG5MgbJ7yqoq`)

## Escopo

Diálogo aberto pela ficha de Oni: template do guia, custo de dano, limitações, CD, prévia e gravação na lista de Kekkijutsu.

## Resultados

| ID | Teste | Resultado |
| --- | --- | --- |
| CT-01 | Abrir pelo botão "Criar Kekkijutsu" | Diálogo abre com rank atual (A) |
| CT-02 | `3d8` Cortante + extras 2 − 1×/combate | Prévia 5 PDK |
| CT-03 | Boss de Campanha + CAR 5 | CD 18 |
| CT-04 | Trocar característica para CAR | Valor do atributo muda de 3 para 4 sozinho |
| CT-05 | Salvar com nome e efeito | Entrada criada com rank, custo, ação, dano e template |
| CT-06 | Salvar sem nome | Aviso "Dê um nome ao Kekkijutsu."; nada é criado |
| CT-07 | Salvar sem efeito | Aviso "Descreva o efeito do Kekkijutsu."; nada é criado |
| CT-08 | Todas as limitações marcadas | Custo nunca abaixo de 1 PDK |
| CT-09 | Cancelar | Diálogo fecha sem alterar o ator |
| CT-10 | Console | 0 erros |

## Observações

- O template gerado começa pelo **Efeito** para caber na prévia da ficha; os demais campos seguem o guia.
- Custos de status, área, alvos, ação incomum e duração ficam no campo manual "Custo extra" até existir tabela fechada.
- Não testado: jogador sem permissão de dono, teclado/leitor de tela, Firefox/Safari.
- Capturas: `.playwright-mcp/kekkijutsu-creator.png`, `.playwright-mcp/kekkijutsu-creator-filled.png`, `.playwright-mcp/oni-kekkijutsu-final.png`.
