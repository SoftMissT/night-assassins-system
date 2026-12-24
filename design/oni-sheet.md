# Ficha de Oni

**Status:** ator jogável registrado como `oni` no sistema. A ficha funcional segue a mesma direção visual "Máscara de Osso" do conceito.

## Direção

- **Nome:** Máscara de Osso.
- **Irmandade:** mesma linguagem da ficha Slayer (laca escura, Cinzel, painéis com cantos), com identidade própria.
- **Paleta:** osso `#e8ddc9`, tinta `#070405`, sangue `#b40d19`, veneno `#79c98a`, ouro `#c9a86a`.
- **Assinatura:** máscara de Oni desenhada em SVG; kanji `鬼` como marca d'água; PDK em verde tóxico em vez do azul do PDR.
- **Tipografia:** Cinzel para títulos e números; Signika/system para corpo.
- **Densidade:** identidade com retrato grande; atributos em rail; Artes de Sangue em cards; Metamorfose e notas lado a lado.

## Implementação

| Arquivo | Papel |
| --- | --- |
| `module/core/oni.mjs` | Origens, ganhos 2–20, ranks de Especialização/Kekkijutsu, títulos e `oniMaxResources` |
| `module/data/oni.mjs` | DataModel do ator `oni` (PDV/PDK, atributos, rolagens 2–12, Kekkijutsu, Metamorfose) |
| `module/sheets/oni-sheet.mjs` | Contexto da ficha e edição da lista de Kekkijutsu |
| `module/core/kekkijutsu.mjs` | Custo de dano, limitações, CD e template |
| `module/apps/kekkijutsu-creator.mjs` | Criador de Kekkijutsu |
| `templates/apps/kekkijutsu-creator.hbs` | Formulário do criador |
| `templates/actor/oni-sheet.hbs` | Layout |
| `styles/oni-sheet.css` | Camada visual |
| `design/oni-sheet.html` | Conceito visual original (referência) |
| `assets/references/08-oni-ficha.png` | Captura do conceito |

## Regras cobertas

- 20 Origens Oni com PDV/PDK próprios; `Exterminador Corrompido` usa Nível de Queda e PDR Máximo Anterior.
- PDV rolado nos níveis 2–12; níveis 13–20 usam ganho fixo. O total pendente é exibido, nunca adivinhado.
- Ranks: Especialização C/B/A/S/SS em 3/7/12/16/19; Kekkijutsu C/B/A/S/SS em 5/9/12/15/18.
- Títulos de nível de "Oni Recém-Transformado" a "Rei dos Onis".
- Lista editável de Kekkijutsu e registro do Julgamento do Sangue (forma, sucessos, falhas, nota).
- Criador de Kekkijutsu com custo de dano, limitações, CD por escala e template do guia.

## Fora do escopo por enquanto

- Rolagem automática do PDV e botões de uso de Kekkijutsu.
- Efeitos mecânicos das Especializações e dos ranks.
- Automação de Metamorfose (testes, tabelas e consequências).
- Tokens e compêndios de Oni.
