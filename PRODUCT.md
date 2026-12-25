# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primário:** a mesa do autor (Nelson como Mestre e seus jogadores), jogando Night Assassin's no Foundry VTT.
- **Secundário (confirmado):** outros Mestres e jogadores de língua portuguesa que instalam o sistema pela release pública e precisam conseguir jogar sem o autor por perto.
- **Jobs:** o jogador cria e evolui o Caçador e joga o combate; o Mestre conduz a sessão, cria Onis, gerencia missões, facções e recompensas; todos consultam as regras.

## Product Purpose

Sistema nativo de Foundry VTT v14 para o RPG Night Assassin's (Caçadores, Onis, Respirações, Marca do Caçador, progressão 1–20). Automatiza a mecânica da mesa (derivados, rolagens, acerto, dano, status por turno, recursos, descansos, subida de nível) e entrega as regras dentro do Foundry. Sucesso: uma sessão inteira roda sem planilha nem PDF aberto ao lado, e um Mestre de fora consegue instalar e jogar.

## Positioning

É o único sistema que implementa as regras homebrew de Night Assassin's a partir da fonte canônica do autor (`plans/docs-sistema/`), com a mecânica automatizada e o livro de regras no mesmo pacote. Não é um sistema genérico nem uma adaptação de D&D.

## Operating Context

- Foundry VTT v14 no navegador ou no app desktop; testes em instância isolada (`D:\FoundryData-Test`, porta 30001), nunca no mundo real.
- Momentos que precisam funcionar bem: combate ao vivo (acerto, Forma, dano), criação e subida de nível, leitura de regras (livro base, Respirações, Diário J) e gestão do Mestre (missões, facções, recompensas, Onis).
- Dice So Nice é dependência. O chat do Foundry é a superfície de resultado das rolagens.
- Idioma: português do Brasil.

## Capabilities and Constraints

- Somente ApplicationV2 e DialogV2; regras puras em `module/core/` testadas em Node (`npm test`), separadas do gate de runtime no Foundry.
- Fonte das regras: `plans/docs-sistema/` (markdown literal, sem texto inventado). O sistema é só homebrew: sem conteúdo vanilla.
- Armas, Formas de Respiração e Kekkijutsu são Itens; armas entram no personagem depois da criação.
- Na criação, a exceção de classe no nível 1 só vale para Companheiro Oni e Usuário de Duas Respirações; a regra base escolhe a classe no nível 4.
- Usar uma Forma exige rolagem de acerto antes do dano, salvo Forma passiva ou texto que diga o contrário.
- Sem commit, tag, release ou instalação no Foundry sem autorização do autor.
- Indefinido: tratamento de pagamento simultâneo por dois Mestres (sem trava atômica); Formas como Itens com 4 níveis (proposta em `docs/superpowers/specs/2026-12-24-formas-como-itens-design.md`).

## Brand Commitments

- Nome: **Night Assassins** / Night Assassin's. Capa oficial em `assets/nigh assassin's.png`.
- Os 8 mockups em `assets/references/` (personagem, combate, testes, estados, inventário, diário, configurações, ficha de Oni) são **referência solta**: inspiram, mas podem mudar se o resultado ficar melhor.
- Arte de terceiros (capa Demon Slayer) nunca entra no repositório nem no pacote.

## Evidence on Hand

- Regras completas em `plans/docs-sistema/` (Regras Base, Combate, Respirações, Marca, Armas e Pactos, Status, Progressão, Sistema Player, Onis e Kekkijutsu, Vida Civil).
- Catálogos em `module/catalogs/` (Respirações, armas, progressões).
- Releases públicas no GitHub `SoftMissT/night-assassins-system` (última: `v0.1.0`).
- Não há depoimentos, métricas de uso nem número de mesas: não fabricar.

## Product Principles

1. **A ficha é a mecânica; o texto mora no livro.** Ficha e chat mostram número, custo, ação e efeito em uma linha; a prosa completa fica no Diário J e nos compêndios.
2. **A regra do autor manda.** Toda mecânica e todo campo têm fonte em `plans/docs-sistema/`; sem fonte, não entra.
3. **Automatizar sem tirar a escolha.** O cálculo vem pronto, mas escolhas da regra (nível de Forma, bônus situacional) continuam com o jogador.
4. **Rápido na mesa.** Combate ao vivo vem antes de enfeite: menos cliques e menos leitura para resolver uma ação.
5. **Jogável por quem não é o autor.** Regras e compêndios dentro do sistema, para um Mestre de fora conseguir jogar.
