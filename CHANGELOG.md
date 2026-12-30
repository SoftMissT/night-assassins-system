# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [1.0.5] - 2026-12-30

### Adicionado

- **Diário J · Dossiês com dados ao vivo da ficha ligada:** dossiês vinculados a um Ator (`Slayer` ou `Oni`) preenchem automaticamente **Respiração / Kekkijutsu** (incluindo Secundária), **Patente / Rank**, **Origem / Classe / Dom** (como traços), **Retrato** e **Descrição** direto da ficha, sem sobrescrever campos editados manualmente e respeitando os olhinhos de visibilidade.
- **Diário J · Quadro de Conexões (Canvas e Nódulos) em Onis e NPCs:** quadro investigativo interativo (`module/core/dossier-graph.mjs` + `module/apps/dossier-canvas.mjs`) com pan/zoom, nódulos arrastáveis, curvas SVG Bézier com rótulos e 5 cores, organização automática e filtro estrito de privacidade para jogadores.

### Corrigido

- **Diário J · Livro do Sistema (`NABook`) no tema Laca Escarlate:** unificadas as fontes (`Cinzel` + `Signika` + `Yu Mincho`) e a paleta translúcida sobre o eclipse com o restante do sistema.
- **Diário J · preservação de rolagem nos olhinhos:** clicar em qualquer olhinho no Sumário do Livro (`.nab-toc`) ou nas listas/dossiês não faz mais a tela voltar para o topo.

## [1.0.4] - 2026-12-30

### Adicionado

- **Diário J · Livro do Sistema em livro aberto (`NABook`):** motor completo de duas folhas com sombra de lombada, cabeçalho corrente, numeração de páginas, paginação horizontal (`←`/`→` e teclado), ajuste de fonte (`A−`/`A+`), Sumário em colunas com busca e controles de visibilidade do Mestre, selos Kanji e cor por capítulo, além de composição editorial automática (Formas em losango, níveis em círculo + pílula de PDR, capitular, mote e quadros).

### Corrigido

- **Ficha de jogador · Formas:** a aba Combate separa as Formas por Respiração e ordena cada seção pelo numeral, com as variações junto da Forma correspondente.
- **Respiração do Metal · Forjado na Batalha:** acertos confirmados aplicam o estágio de FOR e FDV, com duração de oito turnos. A 8ª Forma consome as cargas e encerra o bônus. A ficha indica Magnetismo quando FOR ou VIT chega a 6.
- **Exaustão (níveis 1–8):** adicionada a trilha de Exaustão (0–8) com stepper e resumo dos efeitos cumulativos na ficha Slayer, sincronizada com o chip/ícone `Exaustão`, registro das fontes de penalidade em `DEX`, `Acerto` e `Dano Fixo` e correção de `applyExhaustion` para respeitar a exceção de Onis no nível 8 (não morrem).
- **Ficha Slayer · Atributos Temporários:** movidos para barra horizontal compacta na aba **Combate**, logo abaixo de *Ações do turno*.
- **Diário J · Livro do Sistema (14 capítulos canônicos e sem duplicatas):** separados `Classes` e `Dons do Sangue`, `Metais e Cores da Nichirin` alimentado pelo **Aetherion** canônico (`A Alma da Lâmina v3.1` + `Liga Universal de Convergência`, sem legado *Seis Metais* nem vanilla), excluído o compilado duplicado `Origens.md` na fonte (`livro-base` e `livro-sistema.json`) e removidos travessões (`—`) de títulos, placeholders e labels.

## [1.0.3] - 2026-12-29

### Adicionado

- **Diário J · Dossiê com olhinho individual por campo e Respiração/Kekkijutsu:** adicionado o campo `Respiração / Kekkijutsu` (`breathing`) com auto-preenchimento ao ligar Actor, e controle individual de visibilidade (`fieldVisibility` + ação GM `dossierFieldToggle`) para Nome, Alcunha, Respiração/Kekkijutsu, Patente/Rank, Situação, Ameaça, Último avistamento, Traços e Descrição — campos ocultos não são enviados no contexto dos jogadores.
- **Troca Civil ↔ Traje com atualização de tokens (`Slayer` e `Oni`):** schema `system.identity` com 4 slots (`suitImg`, `suitTokenImg`, `civilianImg`, `civilianTokenImg`), módulo puro `module/core/identity.mjs` (auto-seed dos slots vazios na primeira troca e agrupamento em lote por cena) e adaptador `module/apps/identity-toggle.mjs` com toggle direto sob o retrato e diálogo de 4 slots com `FilePicker`, atualizando `actor.img`, `prototypeToken.texture.src` e tokens colocados em cena.

### Corrigido

- **Diário J · enquadramento de retrato no Dossiê:** `.naj-dossier-portrait img` e `.naj-row-thumb` agora usam `object-position: top center` para não cortar o topo da cabeça dos personagens.

## [1.0.2] - 2026-12-29

### Adicionado

- **Todas as 43 Respirações no Livro do Sistema (Capítulo III · Respirações):** `tools/build-livro-sistema.mjs` agora inclui todas as 43 fichas de `plans/docs-sistema/03 - Respirações/*.md` filtradas para o jogador (`131` páginas públicas em `livro-sistema.json`), com numeração sequencial de páginas no índice e no rodapé (`Página X de Y`).
- **Anotações do Diário J com pastas, subpastas e exportação `.md`:** criação/remoção de pastas e subpastas sem perder anotações, seletor de pasta no editor e exportação individual ou completa em Markdown (`foundry.utils.saveDataToFile`).
- **Presets de moedas do mundo (`currencyPreset`):** 51 moedas reais pré-configuradas com nome e símbolo oficiais (Iene `¥`, Won `₩`, Real `R$`, Dólar `US$`, Euro `€`, Libra `£`, etc.) + opção `Personalizada`.
- **Bônus fixos nos atributos em `Correções do Mestre`:** `system.attributeFixedBonus` para os 7 atributos (`VIT`, `DEX`, `FOR`, `CAR`, `FDV`, `INT`, `SAB`), somado diretamente em `derived.attributes` e exibido nas fontes do atributo.
- **Importação e atualização automática de Macros e Armas no mundo (`world-bootstrap.mjs`):** na primeira abertura do mundo ou ao atualizar a versão do sistema, o GM ativo importa/atualiza automaticamente as 15 macros em `Night Assassins — Macros` e as 98 armas em `Night Assassins — Armas` com as 5 subpastas por tipo (`worldBootstrapVersion`).

### Alterado

- **Diário J — leitura, índice e dossiês:** removidos limites curtos de largura (`max-width: 78ch` / `70ch`), índice do Livro do Sistema alinhado à esquerda e compactado, scroll habilitado na aba `PERSONAGEM` e retrato proporcional em `ONIS E NPCS` sem cortar botões.
- **Ficha do Caçador — layout e Formas:** aba `Personagem` balanceada (`Persona` + `Origem e Dom` à esquerda; `Respiração` à direita), trackers de `TÉCNICAS` em badges inline compactos (`.nas-tracker-bar`) e botões `Usar` + lixeira lado a lado na tabela de Formas (`.nas-form-actions`).

### Corrigido

- **Criação e ficha sem rótulo legado `(Formas pela regra escrita)`:** Respirações no patch atual (todas as 43 com Formas tipadas no compêndio `formas`) não exibem mais o aviso antigo de catálogo ausente.

## [1.0.1] - 2026-12-29

### Adicionado

- **Compêndio de Armas organizado em pastas (`armas-cacador`):** todas as 98 armas (49 originais + 49 de treino) agora ficam separadas em 5 pastas por tipo (`Corpo a Corpo (Nichirin)`, `À Distância (Nichirin)`, `Híbridas (Nichirin)`, `Armas Especiais` e `Armas de Treino`); seletor "Adicionar arma do catálogo" também agrupado por tipo e categoria.
- **Botão de Teste de Morte na ficha do Caçador:** ação `deathTest` exposta diretamente no painel `Vida e morte`.
- **Passiva da Respiração das Chamas automatizada:** `Brasas Ardentes` / `Fogo Fátuo` automatizados em `combat-actions.mjs`, `status-ticks.mjs` e `passives.mjs`.
- **Ícones próprios nas macros do sistema (`macros-sistema`):** todas as 15 macros do Mestre agora usam as artes em `assets/icons/macros/*.webp`.

### Alterado

- **Diário J — Livro do Sistema e alinhamento:** `Referência do sistema` (Classes de missão, Moedas de Honra, Trocas, Patentes, Ranks de Oni) e `Atalhos` integrados como capítulo **Referência da Mesa** dentro do próprio Livro do Sistema; botão de `Registro de Erros` (GM) movido para o rodapé do índice; leitor `.naj-split` / `.naj-sheet` centralizado em telas largas; capítulos e visual do Livro do Sistema refinados.
- **Ficha de Item de Forma:** exibição estruturada em 4 níveis no template `item-sheet.hbs`.

### Corrigido

- **Rolagem da ficha ao editar/clicar:** `PARTS.body.scrollable` ampliado para `.nas-identity`, `.nas-inv-list`, `.nas-inv-detail` e `.nas-forms-wrap`, com restauração síncrona e via `requestAnimationFrame` em `SlayerSheet` e `OniSheet`.
- **Modal de subida de nível (`level-up.mjs`):** corrigidas tags HTML e interpolações quebradas no `<select>` de Classe / Especialização (Rank C).
- **Exclusão permanente de Formas:** Formas removidas manualmente pelo usuário são registradas em `flags.night-assassins.removedForms` / `removedCatalogForms`, impedindo que sejam recriadas pela sincronização ou reexibidas como linhas de catálogo sem botão de exclusão (arrastar novamente do compêndio limpa o bloqueio).
- **Inventário e diálogos:** removidos traços `—` repetidos em linhas vazias do inventário e ajustada largura mínima dos diálogos para o seletor de Visibilidade.

## [1.0.0] - 2026-12-29

### Adicionado

- **43 Respirações no patch (`PATCH_BREATHINGS`) e Itens tipados:** todas as 43 Respirações do catálogo (`530` Itens em `src-packs/formas/`: `394` Formas, `122` passivas, `14` combos; `42` builders tipados em `tools/lib/tipadas/` + `magma` legado).
- **Custos, recuperações e recursos especiais:** `BREATHING_RESOURCE_DEFS` expandido para os novos recursos do praticante (com teto por rodada/ciclo, limpeza no fim do combate e `almas-ceifadas` permanente), roteamento de recuperações de PDR/PDV para o pool do ator, hook de início de turno (Nostalgia / Tinta 7ª) e manutenção (`cost.upkeep`, Névoa Espectral), `Vício do Relógio` (`flags.night-assassins.maniaRelogio`) e `trovao-hachiren.mjs`.
- **Pergaminhos (Lua, Sol, Sombras, Tempo):** 3 Fragmentos por Forma, estudo (INT/SAB), domínio (FOR/DEX/VIT), bloqueio na ficha com selo `"Pergaminho x/3"`, penalidades das Formas Humanas e Proibidas da Lua, e macro GM `"Pergaminhos: conceder Fragmento (Mestre)"`.
- **Respirações de Suporte:** Recuperação, Última Chance, Concentração Total (Estágios 2 e 3), Ofegante e macro `"Treino da Mansão Borboleta (Mestre)"`.
- **Kekkijutsus (44 Itens no compêndio):** 4 canônicos da fonte (`origem: 'fonte'`) + 40 criados pelo Guia (`origem: 'sistema'`, 4 por escala de Minion a Rei Oni).
- **Armas de treino e Rito de Batalha de Patente:** 98 armas no compêndio (`49` originais + `49` `<Nome> (Treino)` sem dano), placar `0..3` (`Marca Técnica` / `Zerar Rito (Mestre)` sem alterar PDV/PDR) e regras puras do Rito (`module/core/rito-regras.mjs`: §5.1–§5.8, Desarmar/Derrubar/Fintar/Guarda, Brecha, crítico extra e limites/juiz).
- **Diário J como Livro com visibilidade do Mestre:** aba `SISTEMA` convertida em livro navegável (`8` capítulos do Livro Base + grupo `Mestre` com `livro-mestre` e `"Segredos e Notas do Mestre"`), incluindo Metais e Cores da Nichirin, Rito da Patente e Regras do Sistema; controle por página/capítulo via `systemBookState` (`Visível aos jogadores` / `Oculto` / `Só Mestre`); privacidade do `livro-base` filtrada por `visibilidade.mjs` (Cerimônia de Vínculo, Qualidade do Batismo e d12 da Cor movidos para o `livro-mestre`); aba `PERSONAGEM` exibindo Nichirin privada e Marcos concedidos (`flags.night-assassins.marcos`).
- **Oni:** janela de Criação com descrição da passiva da Origem, prévia de PDV/PDK iniciais, botão Cancelar, seletor opcional de Kekkijutsu inicial, modo Minion (níveis 1–6, 6 pacotes) e Exterminador Corrompido; subida de nível mantém o dano recebido no PDV (`oni-pdv-auto.mjs` + ficha), respeita o teto e a curva do Minion e reaproveita a janela de Criação aberta.
- **Moeda, trocas e relay:** moeda do mundo configurável (`worldCurrency()`), registro de trocas e relay/registro do Mestre (`damage-relay.mjs`) para dano/cura sem permissão direta.
- **Macros do Mestre (15 macros no compêndio):** adicionadas `"Abrir Diário J (Mestre)"` (`abrirDiarioJ(aba, { personagemId })`), `"Conceder Marco (Mestre)"` e `"PDV/PDK em lote (Mestre)"`.

### Alterado

- **Combate e Formas:** Ação Completa consome Movimento + Ataque juntos; testes de VIT por tipo de dano; correções de `maneuver` em `nivel()`, dano condicional por `active` e estacas da Madeira.
- **Ferramentas:** `tools/check-packs.mjs` com retry automático (até 2×) para falhas transitórias do `npx` e diretório temporário isolado por execução (`mkdtempSync`).

### Limites conhecidos

- **Privacidade no cliente:** registros ocultos de Crônica são filtrados para jogadores na construção do contexto, mas um jogador técnico ainda pode inspecionar `game.settings` no console; catálogos estáticos do Mestre ficam acessíveis por URL direta (apenas o pack `livro-mestre` possui `ownership` `NONE` para jogadores).
- **Motor de Formas:** campos `condition` em `requires` permanecem não avaliados automaticamente; `choice`, `remove` e `immunity` são copiados no plano sem aplicação automática; 5 recursos no alvo (`Doses de Contaminação`, `Acúmulos de Centelha`, `Acúmulos de Mumificação`, `Marcas do Dragão`, `Anéis de Cerco`) seguem para controle manual na cena.
- **Validação ao vivo:** parte das entregas recentes foi validada em suíte Node com stubs; a recompilação dos packs LevelDB (`pack:livros`, `build:macro-pack`, `pack:formas`, `build:weapon-pack`, `build:kekkijutsu-pack`) e o QA final ao vivo na instância `30001` ficam para o fechamento da release.

## [0.2.5] - 2026-12-26

### Adicionado

- **Formas como Itens, mecânica tipada (fase 3):** Vento, Chamas, Neve, Nevasca, Pedra, Metal, Sangue, Névoa e Trovão têm cada nível montado em campos (custo em componentes, tipo de acerto, dano por componente e tipo, teste do alvo com CD, status, bônus, recursos, limites, área e movimento), em vez de texto copiado. Modos e variações são Itens próprios ligados por `groupKey`; passivas e combos (Corrente do Vendaval, Esquentar, Congelar, Cristais, Fluxos da Nevasca, Energia do Trovão etc.) são tipados. Trechos que o texto não permite tipar ficam em `unresolved` com arquivo e linha. Esquema em `module/core/forms-item.mjs`; executor puro em `module/core/forms-exec.mjs`; transcrições em `tools/lib/tipadas/`.
- **Regra de nível de Respiração nos Itens:** Nível N libera os níveis 1 a N da Forma; "Não é possível utilizar" é nível bloqueado; a Forma abre no primeiro nível com texto (`levelAvailability`). Teste de contrato 4×4 nas 43 Respirações.
- **Diário J:** trava do Mestre para a Ascensão Nefilim (Lore), fechada por padrão; o jogador não recebe nem o título.
- **Ferramentas:** sincronização e relatório de PDR entre catálogo e Itens (`tools/sync-catalogo-pdr.mjs`); relatório de diferenças catálogo x Itens.

### Alterado

- **Modais, cartões de chat e boxes da ficha:** visual "Placa esmaltada" só em CSS (fundo chapado, cantos retos, linha de 1px, sem degradê nem listra lateral). Algumas janelas de confirmação ainda usam o tema padrão do Foundry.
- **Livros:** Marca do Caçador v8.1 como referência (v6 fora); arquivos PESQUISA fora do Livro Base; Minions Onis no Livro do Mestre.
- **Itens corrigidos:** Raposa 7ª e 8ª e Areia 5ª e 8ª passam a abrir no nível certo.

### Nota

- A ficha ainda lê o catálogo `breathings.json`; o executor e os Itens tipados não estão ligados ao jogo. 34 Respirações seguem em texto. Nada deste lote foi testado no Foundry.

## [0.2.0] - 2026-12-25

### Adicionado

- **Compêndios:** `livro-base` (9 capítulos, 96 páginas), `livro-respiracoes` (43 Respirações, 522 páginas) e `livro-mestre` (5 páginas, invisível para jogadores) gerados a partir das regras do sistema; `armas-cacador` com as 49 armas do catálogo. Fontes em `src-packs/`, build em `tools/`, verificação em `npm run check:packs`; CI e release compilam e copiam todos os packs.
- **Formas como Itens (fase 1):** tipos de Item `form`, `breathing-passive` e `form-combo` com 4 níveis tipados por Forma, e pack `formas` com Vento, Chamas, Neve, Nevasca, Pedra, Metal, Sangue e Névoa (68 Formas, 23 passivas, 7 combos). Lacunas de nível do documento ficam marcadas como intencionais; 6 casos incertos listados em `tools/build-formas-sources.mjs`. A ficha ainda usa o catálogo: os Itens são só leitura por enquanto. Auditoria em `docs/superpowers/specs/2026-12-25-formas-fase0-auditoria.md`.
- **Proficiência por Item de arma:** campo `proficient` (três estados) editável na ficha e no Item; arma nova num Slayer nasce não proficiente; personagens antigos não mudam.
- **Diário J:** editor de anotações na própria página (salva ao sair do campo, rascunho protegido); facções ganham "Pôr personagem", arrastar Actor e "Tirar da facção" (só o Mestre grava).

### Alterado

- **Criação:** sem "Arma proficiente" (armas são Itens depois da criação); classe no nível 1 só Companheiro de Oni ou Usuário de Duas Respirações, ou escolher no nível 4.
- **Ficha e chat:** marcos de nível em resumo curto (texto completo no Diário J); subida de nível vira uma linha no chat.
- **Formas em combate:** usar uma Forma rola o acerto antes do dano (1d20 + melhor de FOR/DEX + Acerto), com cartão compacto e botão "Dano da Forma"; sem crítico da Forma. Formas passivas e as que fazem o alvo testar contra CD ou causam dano automático não rolam acerto (classificação pelo texto de cada Forma; relatório em `node tools/form-hit-report.mjs`).

### Corrigido

- Ficha vazia ao minimizar e restaurar (altura restaurada na maximização).
- Nome do ator sem escape no cartão de subida de nível.

## [0.1.0] - 2026-12-24

### Adicionado

- **Diário J — recompensas de missão:** Fechamento ao declarar Concluída ou Fracassada; pagamento por Caçador em Moedas de Honra (Guia de Recompensas), piso de 50% do Salário Base, bônus livre e itens; cada missão paga uma vez.
- **Diário J — imagem e links:** imagem da missão pelo seletor de arquivos; links só http/https, abrem em nova aba com `rel="noopener noreferrer"`.
- **Diário J — dossiês por facção:** Onis e NPCs agrupados por facção criada pelo Mestre (cor, kanji, ordem, visibilidade); carimbos 死/不明/生/行方不明; ficha de Actor ligada por arraste ou por "Escolher ficha".
- **Diário J — carimbo:** o hanko (令/済/敗) cai só quando a situação da missão muda, também nos outros clientes; `prefers-reduced-motion` desliga.
- **Diário J — Fechamento sem sobreviventes:** pede confirmação e registra a situação sem pagar; sem Caçador cadastrado, só a situação muda; missão paga reaberta corrige só a situação; a parte de quem morreu lista os destinos do Guia (§17).
- **Diário J — itens:** "Escolher item" na missão, além de arrastar; falha ao creditar diz o que faltou.
- **Diário J — Sistema:** referência somente leitura (Classes e Salário Base do Guia §1, Moedas de Honra do grupo, patentes e ranks de Oni, versão do sistema).
- **Ficha Slayer:** Moedas de Honra (`system.honorCoins`) no topo do Inventário.
- **Diário J (lógica):** overlay de tela cheia; tecla J abre e fecha, Esc fecha; mapa com zoom na roda e arraste; missões, mapa com pins, crônica, lore, Onis/NPCs (Mestre, via DialogV2) e anotações por usuário em flag própria; jogador não recebe registros ocultos na tela; atualização por `journal-refresh` no socket do sistema. Dados puros em `module/core/journal-data.mjs`, app em `module/apps/journal-hud.mjs`, testes em `tests/journal-hud.test.mjs`; template e CSS em frente paralela; nada validado no Foundry.
- **Vida e Morte / Descanso / Ferida:** Exaustão × PDV passa por `exhaustionStep`/`wakeFromZero` (cura em 0, 1 natural e Determinação Final), Exaustão 8 no retorno mata; Estabilizar só em um alvo À Beira, sem gastar a Ação Única sem alvo e com cartão para o Mestre sem permissão; `downedBlock`/`blockedByDeath` bloqueiam ataque, técnica, Esquiva, Bloqueio e item À Beira; Descanso de Campo para em máximo − Necrótico; Ferida pura reduz só o PDV máximo e Ferida que zera o máximo mata. O bloqueio À Beira agora cobre também rolagem de dano com PDR, Corte Antecipado, habilidades de rerrolagem, Forma Absoluta, Campo Marcial, Congelar, Veneno (Espinhos, Bomba de Gás, Estocada) e as Ações da ficha, inclusive a Épica. `morto` recusa cura, Determinação Final, Teste de Morte, Estabilizar e Descanso; acordar (cura, Teste de Morte, Determinação Final ou Descanso) remove `estabilizado`. **Dano misto:** o cartão leva componentes `{amount, types}` (`data-components`) e só a parte indicada reduz o PDV máximo; cartões antigos, com tipos planos, continuam aplicáveis, e Ferida junto de outro tipo num valor só entra como dano comum, com aviso. Campo `wound` no catálogo: Pedra 1 N4 (`2d4`), Magma 3 (`FOR`) e 4 (`FDV`), Sol 5 e 7 (metade, arredondada para cima); Insetos 5 perdeu a marca de Ferida, que era da passiva e não do ataque. Esses valores seguem o texto que o catálogo já mostrava no cartão; Pedra 1, Magma 3 e 4 e Sol 5 e 7 divergem das fichas em `plans/docs-sistema/03 - Respirações/`, e o operador ainda decide qual fonte vale. Testes em `tests/death-rest.test.mjs`, `tests/death-guards.test.mjs` e `tests/wound-components.test.mjs`; nada validado no Foundry.
- **Progressão do Caçador 1–20 (CÂNONE EVOLUTIVO v0.4):** teto 20, estágios Grande Mestre/Santo Marcial/Transcendente, `+1` de atributo em 3/7/15/19, limite natural 7, snapshots 1/3/7/13/15/19, capstones 14/20, bônus fixos 16/18 e deslocamento do Corpo Temperado. Catálogo `slayer-progression.json` com os marcos 1–20, incluindo Marca no 12, Lâmina Carmesim no 10, Mundo Transparente, Recuperação, Runa e reforjas SS 16/20; o antigo "Poder superior da Marca" do 14 foi removido. Regras puras em `module/core/progression.mjs`, level-up/ficha atualizados e testes em `tests/core.test.mjs` e `tests/abilities.test.mjs`.
- **Design da ficha:** camada "Laca Escarlate" na ficha Slayer (rank chip, ornamentos de canto, tipografia, atributos, tabelas, navegação e resumo de combate na visão geral). Ficha de Oni jogável registrada como ator `oni`: Origens, PDV/PDK, rolagens 2–12, ranks, títulos, Kekkijutsu e Julgamento do Sangue; conceito visual em `design/oni-sheet.html` e `assets/references/08-oni-ficha.png`.
- **Criador de Kekkijutsu:** diálogo na ficha de Oni que monta a arte pelo template do guia do Mestre. Calcula custo de dano pela tabela (primeiro dado + `+1` por dado extra), aplica limitações com piso de `1 PDK`, calcula `CD = 10 + característica + bônus de escala`, pré-visualiza custo/CD/dano e grava nome, rank, custo, ação, dano e o template completo no efeito. Regras puras em `module/core/kekkijutsu.mjs`, app em `module/apps/kekkijutsu-creator.mjs`, template em `templates/apps/kekkijutsu-creator.hbs`; testes em `tests/kekkijutsu.test.mjs`.
- **Criador de Respiração (homebrew):** diálogo na ficha do Slayer com nome, descrição, Formas (nome, nome japonês, nível mínimo, ação, dano base, descrição/requisito) e níveis 1–4 (PDR, dano, efeito, status). Salva em `system.customBreathing`, ativa em `system.breathing` e entra na aba Combate pelo mesmo pipeline de Formas. Regras de validação/normalização em `module/core/breathing.mjs` (`normalizeCustomBreathing`, `resolveBreathing`, `formsFor`), app em `module/apps/breathing-creator.mjs`, template em `templates/apps/breathing-creator.hbs`; testes em `tests/breathing-creator.test.mjs`.
- **QA e credenciais locais:** `.env.example` versionado e `.env` local ignorado pelo Git; seção de credenciais em `SECURITY.md` e tabela de testes `docs/qa/2026-12-02-progressao-1-20.md` com o roteiro 1–20. Nenhum segredo é versionado; `tests/smoke.test.mjs` falha se o `.env` for rastreado ou se o exemplo ganhar senha.
- **Habilidades de estágio 15–20 (extensão experimental):** Intenção Marcial (3 PDR, 1×/combate, rerrolagem de FDV), Iluminação Marcial (Forma + Precisão/Economia/Fluidez; Economia reduz 2 PDR), Campo Marcial (6 PDR, aura de 3 m), Unidade de Corpo e Alma (4 PDR, falha por 1–3) e Forma Absoluta (8 PDR; Ruptura/Bastião/Convergência). Regras puras em `module/core/abilities.mjs`; cartões de chat, botões de ficha e reset em `combatStart`/`deleteCombat`. Os perfis 15–20 continuam marcados como avaliação mecânica, não homologados em combate completo.
- **Teste de Morte e Descansos** (`plans/spec-morte-descanso.md`; fontes: Mecânica de Vida e Morte §3–§11, Mecanica de Descanso): no início do turno em combate, quem está À Beira da Morte (sem Estabilizado/Morto) rola `1d20` puro antes do reset de ações/ticks — **1 natural** desperta com `1d4 + VIT` PDV, +1 Exaustão e Marcas zeradas; **2–10** nada; **11–19** +1 Marca; **20 natural** (ou 3ª Marca) = morte iminente com **Determinação Final** (diálogo: Motivo Forte, CD 15/18/20/Mestre, Ajuda de Vínculo +2; `1d20 + FDV`; sucesso = 1 PDV +2 Exaustão + Desorientado, 20 natural = `1d4 + VIT` e +1, 1 natural = morte; 1× por combate via `death.determinationUsed`). Dano em quem já está À Beira soma +1 Marca (crítico/Ferida = morte iminente); cura que acorda de 0 PDV cobra +1 Exaustão, Desequilibrado e Reação bloqueada até o próximo turno (`death.wakePenalty`). **Estabilizar** (ação de aliado, `1d20 + INT/SAB` CD 12): status novo `estabilizado` pausa os Testes de Morte e some no fim do combate; 20 natural também −1 Marca, 1 natural +1 Marca.
- **Painel "Descanso"** na aba Estados: **Campo (2h)** = `1d4 × VIT` PDV, metade do PDR, Fôlego cheio (Exaustão e Necrótico intocados); **Completo (8h)** = PDV/PDR/Fôlego no máx, Exaustão −2, Necrótico zera, status leves removidos, Sangue Especial consolidado (Vento); **Recuperação Profunda (24h+)** = tudo do Completo + Exaustão zera (ou −4 no desgaste de arco) e tratamento de Fratura (`1d20 + VIT/SAB` CD 14). Anti-abuso: 1 benefício por cena (`rest.done`; `combatStart` e botão do GM "Liberar" resetam); interrupção do Completo → Campo, da Profunda → Completo. Regras puras em `module/core/rest.mjs` + `deathTestResult`/`finalStandResult` em `module/core/combat.mjs`, testes em `tests/death-rest.test.mjs`.
- **Texto das habilidades de Origem e das Habilidades Especiais na ficha Slayer:** o painel "Marcos do nível" mostra o texto completo das 12 Origens (níveis 1 e 6, com subtítulo quando o título tem um: Jūken-Ryū, Iaidō) e uma lista nova "Habilidade Especial" com os níveis 1, 6 e 12 do Dom do Sangue (Sem Habilidade: uma descrição única de nível 1; Marca do Destino 12 inclui "Custo A Marca é Visível"). Mesmo padrão da lista de Origem: todos os níveis aparecem, os não alcançados ficam esmaecidos com cadeado. Texto transportado das fontes em `plans/docs-sistema` para `module/core/origin-texts.mjs` (só marcação normalizada: marcadores de lista viram "• " e crases de código saem), renderizado com `effectHtml` (escapa antes). Só exibição: nenhum número, schema ou automação mudou; ids fora do catálogo ficam sem texto. Testes em `tests/origin-texts.test.mjs`, com comparação integral contra o markdown quando `plans/docs-sistema` existe (pasta ignorada pelo git; o teste é pulado sem ela).

### Alterado

- **Redesign das fichas Slayer e Oni:** as duas usam o mesmo sistema visual (tokens `--nas-*`, uma única camada em `styles/night-assassins.css`). PDV, PDR/PDK e Fôlego ganham barras de 22px no cabeçalho, com ícone, rótulo, valor atual/máximo em números tabulares e animação ao mudar. Os atributos ficam em uma única faixa fixa no cabeçalho (`templates/actor/parts/attribute-strip.hbs`), igual em todas as abas; no Slayer, o clique faz o teste.
- **Modo de rolagem da ficha Slayer:** o painel da aba Testes vira um indicador no cabeçalho, com o modo ativo e a origem (ficha ou status); o clique troca o modo. O modo escolhido e os status continuam valendo nas rolagens.
- **Abas da ficha Slayer:** saem o cartão que repetia o nome da aba e as faixas de atributos duplicadas; a aba Personagem mostra de onde vêm os atributos. O formulário de Lembretes de bônus tem rótulos visíveis e quebra em colunas conforme a largura.
- **Movimento e leitura:** troca de aba com entrada curta, foco visível, alvos de toque de pelo menos 24px nas fichas Slayer e Oni, `prefers-reduced-motion` respeitado e nenhum corte horizontal em 800×600.

### Removido

- **Origens e Habilidades Especiais vanilla:** o sistema volta a ser só homebrew. A criação rola a Origem em `1d12` (12 Origens `origem_*`, 2 chances) e a Habilidade Especial pela tabela `d100` de Habilidades Especiais.md (01–25 Sem Habilidade … 92–98 Marechi, 99 Ōketsu, 100 Marca do Destino). Saem a escolha da face 98, a Origem vanilla que não está entre as 12 Origens e o `+1` de atributo do nível 13 ligado a ela, e os sufixos "(autoral)/(vanilla)". `catalogVersion` passa a 3; a ficha mostra `d22` só para quem foi criado na versão 2. Fichas com id vanilla gravado não quebram: PDV/PDR ficam sem cálculo (Origem) ou sem bônus (Habilidade), o level-up pede correção, e o id aparece marcado "fora do catálogo" em Correções do Mestre até o Mestre reescolher. Um `gain13` já gravado continua valendo.
- **Ligação com o módulo CSB legado:** `tools/port-legacy-catalogs.mjs` foi apagado. Os catálogos já portados (`breathings.json`, `weapons.json`, `slayer-progression.json`) seguem como dados nativos mantidos à mão; o campo `source` e os comentários de `levels.mjs`, `weapons.mjs` e `breathing.mjs` deixam de apontar para o módulo ou para a ferramenta. Os três testes que liam o checkout do módulo (`NAS_LEGACY`) saíram; as contagens (Formas, 36 Respirações com Formas, 43 nomes de Respiração, 43 armas, patente e nível de Respiração 1–20) são conferidas só sobre os dados nativos. `tools/build-weapon-pack-sources.mjs` não dependia do módulo. A entrada do `.gitignore` que barra a cópia embutida continua.
- **Restos da Origem vanilla removida nos catálogos:** saem de `slayer-progression.json` os marcos `breathing:variation` (nível 5), `breathing:variation-2` (nível 7) e `breathing:exclusive-technique` (nível 9); os níveis 5 e 9 ficam sem marcos próprios. Nesses níveis o painel "Marcos do nível" da ficha continua mostrando os subtítulos "Nível N · patente" e "Próximo nível · patente" (só a lista some), e o diálogo de level-up e o cartão de chat não geram lista ou parágrafo vazios (`tests/milestones-display.test.mjs`). Em `breathings.json` saem as Formas `amor_03` e `corvo_03` ("Passiva Dom Natural", que só tratavam dessa Origem; o catálogo passa de 300 para 298 Formas, com ids e ordem das demais mantidos), a cláusula de exceção em `trovao_01` (Hekireki Issen Variação Padrão) e, em `trovao_07`, o requisito de acesso e as exceções de inconsciência na tabela de Recuo do Próprio Ataque. Novo teste garante que o nome não volta aos dois catálogos.

### Corrigido

- **Assistente de criação:** a etapa Habilidade Especial lia `gift.effect`, campo que não existe mais, e não mostrava texto. Agora mostra o texto de nível 1 da Habilidade Especial e, na etapa Origem, o texto da habilidade de nível 1 (com subtítulo quando houver), ambos de `module/core/origin-texts.mjs` e escapados por `effectHtml` como na ficha (`creationLevelOneTexts`, coberto em `tests/origin-texts.test.mjs`).
- **Forma Absoluta:** o contexto da ficha sobrescrevia a flag booleana `formaAbsoluta` com o perfil salvo, escondendo o botão da habilidade. O perfil agora é exposto como `formaAbsolutaProfile`; a flag voltou a renderizar o botão no nível 20.
- **Catálogo da Respiração do Veneno** (`module/catalogs/breathings.json`), conforme `plans/spec-usuario-veneno.md` §1 e a fonte canônica (Respiração do Veneno.md): `veneno_02` Nuvem Tóxica — ação **Especial** (`["especial"]`), custos 1/2/3/4 PDR; `veneno_03` Espinhos Entrelaçados — ação **Única** (`["unica"]`), custo fixo 3 PDR mantido; `veneno_04` Bomba de Gás — ação **Ataque** (`["ataque"]`), custos 2/2/3/3, danos `2d6 + @dex` / `3d6 + @dex` / `3d10 + @dex` / `4d10 + @dex`; `veneno_05` Infecção — ação **Especial** (`["especial"]`), custo fixo 4 PDR mantido; `veneno_06` Estocada Venenosa — ação **Completa** (`["completa"]`), `requiredBreathingLevel` 2, `damage` removido (lixo do port `1d20 + @sab`; o dano vem do fluxo por nº de acertos).

## [0.0.4] - 2026-11-17

### Adicionado

- **Compêndio Armas do Caçador:** 26 armas básicas e 17 especiais como Items nativos, com ícones, perfis de combate e dados por Rank do catálogo. As novas cópias de Item do compêndio e do seletor de inventário não carregam Dupla Alma.
- **Origens e Habilidades Especiais vanilla:** criação usa Origens no `d22` e uma tabela combinada de Habilidades Especiais no `d100`. A face 98 permite escolher entre Marechi e Transformação Demoníaca vanilla. Mestre de Uma Coisa Só tem PDV/PDR próprios e marcos de Origem na ficha. Os IDs já gravados continuam com suas regras.

## [0.0.3] - 2026-11-13

### Adicionado

- **Lembretes de bônus:** lista no ator (aba Estados) com nome, escopo (Acerto, Defesa, Testes, Iniciativa, Dano, Toda rolagem), Vantagem/Desvantagem, bônus e usos; aparecem marcados no diálogo da rolagem certa e somem quando gastos. O diálogo também nomeia os status que causam Vantagem/Desvantagem (`statusRollFlags` devolve as fontes).
- **Acerto em sequência (legado hit-dialog):** 1–20 tentativas, cada resultado confirmado (Acertou/Errou/Encerrar), Acertou abre o dano; Ataque gasto uma vez; acerto sem arma usa o mesmo fluxo (crítico 20). CD opcional e visibilidade (`messageMode`, v14) em testes, ataques e dano.
- **Diálogo de dano (legado damage-dialog):** entradas com fórmula livre (dados, kh/kl, `@atributo`, sob whitelist), fixo, atributos e tipos de dano; "Dano da arma"; presets salvos no ator; PDR a gastar; crítico; prévia ao vivo. Botão "Rolar dano" no Combate.
- **Passivas das Respirações:** as 23 passivas do catálogo saem da tabela de Técnicas (nunca "Usar") e ficam numa seção Passivas com texto e estado. Automatizadas: Chamas · Esquentar (Fogo Fátuo na arma), Metal · Martelo do Julgamento, Vento · Sangue Especial (Cicatrizes/Resistência Vital no descanso longo), Neve · Congelar, Pedra · Quebra. As outras 19 continuam manuais (lista em `plans/plano-automacao-pendente.md`).
- **Armas e inventário:** tipos de Item `weapon` (43 armas do legado: 26 Nichirin e 17 especiais com dado evolutivo por Rank, via `tools/port-legacy-catalogs.mjs` → `module/catalogs/weapons.json`) e `gear` (consumível, equipamento, material, missão), com ficha própria (`module/sheets/item-sheet.mjs`).
- **Aba Inventário (mockup 05):** busca, filtros Todos/Armas/Equipamentos/Consumíveis/Materiais/Missão e seleção sem re-render, peso total, tabela com ações, painel de detalhes (Equipar, Atacar, Usar, Editar, Descartar com confirmação), "Arma do catálogo" e "Novo item"; uma arma equipada por vez.
- **Ataque com arma e crítico:** diálogo com atributo da arma (FOR/DEX), bônus manual e modo; proficiência pelo nome; gasta Ataque; crítico pela margem da arma (teto 20; Fadiga Corporal bloqueia); cartão "Acertou: rolar dano" com dano ×2 e +1 Fôlego no crítico; 2º golpe do Nitoryu (−2, sem atributo, dano fixo). Painel "Arma equipada" no Combate com troca de perfil.
- **Consumíveis:** "Usar" gasta 1 unidade, rola a cura nos alvos (ou em quem usa) e manda o efeito ao chat.
- **Passiva da Pedra (Quebra):** +1 por ação com dano de Concussão da arma, até FOR; cada Quebra baixa 1 na margem de crítico; zera no fim do combate.
- **Automação de combate** (`module/apps/combat-actions.mjs`): iniciativa (proposta 1d20 + DEX + bônus), Fôlego cheio no início/fim do combate e +1 no início do turno, ações zeradas no turno, Acerto gasta Ataque, crítico dá +1 Fôlego, cartão de dano com Aplicar/Metade/Curar, 0 PDV → À Beira da Morte com Queda Repetida. Só o cliente do Mestre ativo escreve nos ganchos.
- **Níveis da Forma à escolha:** o nível de Respiração N libera os níveis 1..N que a Forma define (Formas que pulam nível listam só os definidos); ao usar, um diálogo mostra custo/dano de cada nível e o jogador escolhe. Nível e PDR são revalidados no `useForm`. Tabela mostra faixa de níveis e de PDR.
- **Bônus manual em toda rolagem:** testes de atributo, perícias, Acerto/Bloqueio/Esquiva, iniciativa e dano de Forma abrem um diálogo com bônus automáticos e suas fontes, campo de bônus manual (`+2`, `-1`, `1d4`; só dados e números passam) e modo; Shift-clique rola direto.
- **Respirações:** 300 Formas portadas do legado (`tools/port-legacy-catalogs.mjs` → `module/catalogs/`), liberadas pelo nível de Respiração, gastando PDR e ação e rolando dano; 43 Respirações na escolha.
- **Bônus do legado:** 10 canais (Dom, Metal/Cor, bônus fixos) em `module/core/bonuses.mjs`; atributos totais com origem de cada parcela.
- **Patente, nível de Respiração e marcos por nível** do catálogo do legado (`module/core/levels.mjs`).
- **40 status** do sistema em `CONFIG.statusEffects`; Vantagem/Desvantagem e Fadiga Mental ajustam a rolagem.
- Criação: Origem com 2 chances, pergunta "o Mestre deixou escolher?" no fluxo (aviso no chat), Respiração em lista, atributo da Marca do Destino.

- Capa neutra (placeholder tipográfico) nos tipos `setup` (16:9) e `cover` (2:1) do manifesto.
- Fonte Cinzel empacotada (`assets/fonts/cinzel-latin.woff2`, SIL OFL 1.1 em `Cinzel-OFL.txt`), com Georgia de fallback.
- Bloco próprio da Ação Épica (1 por arco) na aba Estados, com custo, efeito e consequência da regra.
- Testes: mídia do manifesto existe no pacote; fonte e licença empacotadas.

- **Mecânica (fatia 1):** `module/core/progression.mjs` (Origens d12, Dons d100, snapshots 1/3/7, PDV/PDR máximos, Fôlego = 2 + FDV, Rank da Classe) e `prepareDerivedData` no `SlayerData`; teste dourado Ninja níveis 1–14.
- **Rolagens:** `module/core/checks.mjs`; testes de atributo e perícia `1d20 + atributo`, Bloqueio (FOR), Esquiva (DEX) e Acerto (FOR ou DEX por diálogo), com Normal/Vantagem/Desvantagem, no chat com Dice So Nice.
- **Ficha:** painel Progressão (+1 nos níveis 3 e 7, escolha do nível 14, Dom do Sangue), contadores de ação com "Novo turno", Marcas de Morte (0–3) e quedas, Ação Épica marcável, Ajuste do Mestre nos máximos.

- **Criação nível 0 → 1** (assistente `module/apps/slayer-creation.mjs`): atributos por valores padrão, 7d4 (até 3 tentativas, a 3ª obrigatória) ou Discord, com distribuição que usa cada valor uma vez; Origem por 1d12; Dom do Sangue por 2d100 (3d100 para Descendente Perdido ou sangue antigo), fica o maior; Respiração Primária e arma proficiente; resumo com PDV/PDR/Fôlego do nível 1. Toda rolagem vai ao chat e espera o Dice So Nice.
- **Subir de nível** (`module/apps/level-up.mjs`): prévia do ganho de PDV/PDR, +1 obrigatório nos níveis 3 e 7, Classe no nível 4 (Rank C), escolha do nível 14; o PDV/PDR atual sobe junto com o ganho; resumo no chat.
- **Permissões do Mestre** (configurações do mundo): jogadores escolherem Origem, escolherem Dom, exceção de Classe no nível 1. O Mestre sempre pode escolher e marcar "sangue antigo".
- `module/core/creation.mjs` (tabelas d12/d100, tentativas de 7d4, contador do Discord, distribuição) e `module/core/oni.mjs` (PDV/PDK do Oni por nível, 20 Origens Oni), com testes.

### Corrigido

- Ícones do cabeçalho da janela (menu, ficha, fechar) apareciam como quadrados: o reset de fonte da ficha pegava os botões da moldura; agora vale só em `.window-content`.
- Item ativo do trilho com dois círculos (outline e sombra do `button.active` do core).
- Passivas (Esquentar, Sangue Especial...) apareciam como Formas com "Usar".
- Títulos de painel quebravam em duas linhas ("Combate rápido"); botões desabilitados pareciam ativos.
- PDV/PDR/Fôlego atuais nunca passam do máximo (`clampToMax` no `prepareDerivedData` e no `_preUpdate`); a ficha mostrava PDR 39/35.
- Tipos de dano das armas especiais vinham como texto, não lista.

### Alterado

- Barras de PDV/PDR/Fôlego no padrão dos mockups: barra grossa com brilho, "atual / máximo" em texto, valor atual editável sem caixa. Emblema da seção em hexágono; título de Técnicas não quebra mais.
- Abas pelo `changeTab` nativo (sem re-render); atributos não são mais digitados (correção só pelo Mestre); painel Progressão trocado por Marcos do nível; Classe só aparece no nível 4 (ou exceção); token do Caçador nasce vinculado.
- Nível começa em 0 (não criado); nível, Origem, Dom e ganhos de progressão só o Mestre edita à mão.
- `attributes` passa a guardar o valor de criação; o atual é derivado. Máximos de PDV/PDR/Fôlego deixam de ser digitados.
- Ação Épica saiu do bloco de ações do turno.
- Capa com arte de terceiros fica só local (`.gitignore`), fora do commit e do zip.

### Validação

- Foundry 14.367 isolado, rodada 2 (2026-11-13):
  - cabeçalho com ícones Font Awesome e trilho com um círculo só;
  - SAB com Fadiga Mental mostra "Desvantagem: Fadiga Mental (status)" e rola `2d20kl + 1 + 1` com a Bênção, mais o cartão de CD;
  - sequência de 2 acertos: Vantagem do lembrete, dano com "+2", Ataque gasto uma vez, lembretes de uso único consumidos e cartões sem o botão de dano duplicado;
  - diálogo de dano: `(2d6 + 4 + 2 + 5) * 2`, PDR 35 → 33, preset salvo;
  - Chamas: calor 28 → 30, técnica `2d4 + 1d6`, acerto "Fogo Fátuo +2", queima de 2 PDV por turno com calor 60, zerando no fim do combate;
  - Metal: Martelo `ceil((5) / 2)` sem gastar Ataque;
  - Vento: "Aplicar dano" com tipo Cortante soma 7, descanso longo dá Cicatriz +1 e o CAR soma;
  - Neve: Congelar só no "Acertou", e com 5 acúmulos aplica Restrição de Movimentos no alvo e gasta a Ação Única;
  - dano de Forma consome o lembrete "+3".
- Foundry 14.367 isolado (2026-11-13), mundo relançado com os tipos de Item novos:
  - inventário: filtro, busca e seleção sem re-render; uma arma equipada por vez; drop de Item;
  - ataque com Shift no maior atributo (DEX 7 > FOR 4);
  - 2º golpe Nitoryu `1d20 - 2`; crítico pelo botão do chat `(5) * 2` com Fôlego 2 → 3;
  - Quebra da Pedra 19 → 18 → 17, zerando no fim do combate;
  - Bandagens 5 → 4 com cura; PDV 999 limitado a 122;
  - 0 erros do sistema no console.
- Foundry 14.367 isolado: Ninja nível 7 dá PDV 117 / PDR 35 / Fôlego 5 na ficha; rolagens, contadores, Marcas e Ajuste do Mestre conferidos; antes disso, 7 abas, persistência de 15 campos ao fechar/reabrir, FilePicker do retrato, jogador dono edita; 0 erros de console.

## [0.0.2] - 2026-11-12

### Adicionado

- Casca visual das 7 abas da ficha Slayer (Personagem, Combate, Testes, Estados, Inventário, Diário, Configurações) a partir dos mockups aprovados em `assets/references/`.
- Paleta amostrada dos mockups, trilho lateral com ícones, selo da aba ativa e janela estreita com trilho só de ícones.
- Ícone da Respiração a partir de `assets/icons/breathing/` quando o nome bate.
- Ações Completa e Épica e o teto de 3 Marcas de Morte, conforme as regras do sistema.
- `plans/ficha-slayer-escopo-visual.md`: campos pendentes por aba e a fonte de regra de cada um.

### Corrigido

- Retrato: `data-action="editImage"` com `data-edit="img"` (o template anterior usava `data-field`, que o handler do core não lê).

### Observações

- Sem mecânica: valores sem fórmula aparecem como "—" e nenhum dado de exemplo dos mockups foi usado.
- Validação visual feita em harness local; runtime no Foundry pendente.

## [0.1.0] - 2026-09-29

### Adicionado

- Bootstrap do repositório como Sistema do Foundry VTT v14 (`system.json`).
- Módulo mínimo (`module/night-assassins.mjs`) com hook `init` e log de versão.
- Internacionalização pt-BR (`lang/pt-BR.json`).
- Folha de estilo base vazia (`styles/night-assassins.css`).
- Mocks do Foundry e teste de fumaça (`tests/`).
- Workflows de CI e de release por tag `v*` (`.github/workflows/`).
- ADR-0004 sobre declaração de tipos de documento via `documentTypes`.
