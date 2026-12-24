# QA — Criador de Respiração

**Data:** 2026-12-02
**Foundry:** 14.367
**Sistema:** night-assassins 0.0.4
**Mundo:** `qa-night-assassins` (GM `Gamemaster`)
**Ator:** `QA Estágios 20` (`SYu2X7Jl1TQpbbxk`)

## Escopo

Respiração homebrew pela ficha do Slayer: nome, descrição, Formas, ação, dano, níveis 1–4, PDR, efeito e status. A Respiração salva substitui a ativa do ator e entra na aba Combate.

## Resultados

| ID | Teste | Resultado |
| --- | --- | --- |
| CT-01 | Abrir "Criar Respiração" na ficha | Diálogo abre com uma Forma em branco |
| CT-02 | Adicionar e remover Forma | Nome digitado é preservado; cards somem/voltam |
| CT-03 | Salvar "Respiração da Maré de Sangue" com 1 Forma e níveis 1–2 | `system.customBreathing` e `system.breathing` gravados |
| CT-04 | Ficha após salvar | Nome, descrição, "Nível 4 · 1 Formas", botão "Editar Respiração" |
| CT-05 | Aba Combate | "Onda Vermelha" com níveis 1–2, Ação Única, 1–2 PDR, 2d8 + FOR e "Usar" |
| CT-06 | Usar nível 2 | PDR 94 → 92, Ação Única gasta, cartão e dano `2d8 + 3` |
| CT-07 | Recarregar o mundo | Respiração e Formas persistem; `derived.breathing.custom = true` |
| CT-08 | Salvar sem nome | Aviso "Dê um nome à Respiração."; diálogo permanece e o ator não muda |
| CT-09 | Console | 0 erros |

## Observações

- O criador guarda no máximo **4 níveis por Forma** (limite da UI). O normalizador aceita até 10, para conteúdo importado.
- Sem julgamento de balanceamento: o criador valida forma e campos obrigatórios, não custo/efeito. A aprovação é do Mestre.
- Mecânicas especiais por ID do catálogo (Veneno, Chamas, Neve etc.) não disparam em Formas customizadas; o fluxo base (ação, PDR, dano, efeito, status) funciona.
- Respiração customizada não tem ícone próprio; a ficha usa o texto e omite a imagem.
- Não testado: jogador sem permissão de dono, teclado/leitor de tela, Firefox/Safari.

## Capturas

- `.playwright-mcp/breathing-creator.png`
- `.playwright-mcp/slayer-custom-breathing.png`
- `.playwright-mcp/slayer-breathing-panel.png`
