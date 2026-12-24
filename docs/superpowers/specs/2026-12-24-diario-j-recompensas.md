# Diário J — adendo: missão com imagem, links e recompensa paga

Data: 2026-12-24. Complementa `2026-12-24-diario-j-contrato.md` (o J já é overlay de tela cheia). Fonte das regras de pagamento: `plans/docs-sistema/08 - Progressão/Guia de Recompensas de Missão Salário da Corporação.md` (leia inteiro).

## Decisões do Nelson

1. Missão tem **imagem** (FilePicker) e **links de site** (um ou mais, abrem em nova aba) para a descrição completa.
2. Recompensa segue o Guia (Moedas de Honra, por Exterminador sobrevivente).
3. Quando o Mestre **declara a missão concluída**, o J abre o Fechamento e, ao confirmar, **paga direto na ficha** de cada sobrevivente.
4. O Mestre pode **acrescentar bônus de pagamento livres** (rótulo + valor) além das tabelas.
5. O Mestre pode dar **itens** como recompensa.

## Dados da missão (acrescenta ao registro de missão)

```
image: string,                       // caminho
links: [{ label, url }],             // só http(s); validar
officialClass: 'C'|'B'|'A'|'S'|'SS',
reward: {
  realClass: 'C'|...|'SS'|null,
  proof: 'none'|'partial'|'clear'|'clear-civis',  // reclassificação: 0, ½, diferença, diferença (+ bônus narrativo é texto)
  secondary: [{ label, size: 'minor'|'medium'|'major' }],   // máx. 2 (Guia §4)
  civilians: 'none'|'some'|'most'|'all'|'important',        // +0/+5/+10/+15/+20 (§5)
  kills: [{ kind: 'minion'|'oni'|'elite'|'subchefe'|'boss'|'lua-inferior'|'lua-superior', proof: boolean }], // §6; sem prova paga metade
  penalties: [{ kind: 'relatorio'|'prova'|'civis'|'fuga'|'morte-civil'|'custom', value }],          // §7
  extras: [{ label, value }],          // bônus livre do Mestre (decisão 4)
  nonMonetary: [{ kind: 'favor'|'ferreiro'|'glicinias'|'lua'|'contato'|'permissao'|'item-missao'|'treinamento', note }], // §10
  items: [{ uuid, name, img, qty }],   // decisão 5
  exception: 'none'|'desercao'|'traicao'|'crime',  // remove o piso de 50%
},
payout: null | { paidAt, perSurvivor, breakdown: [{ label, value }], survivors: [{ actorId, name, coins, items: [names] }], dead: [actorId] }
```

## Cálculo (puro, `module/core/mission-rewards.mjs`, testado com os exemplos do Guia §12–15)

- Salário Base = tabela da Classe Oficial (C30 B50 A80 S100 SS130).
- Reclassificação (Classe Real > Oficial): diferença × {none 0, partial ½ (arredonda para baixo), clear 1, clear-civis 1}.
- Bônus secundários: até 2, valores da tabela §4 pela Classe Oficial.
- Civis §5; Abate §6 (sem prova = metade, arredonda para baixo).
- Extras somam livre.
- Penalidades subtraem; o total nunca fica abaixo de 50% do Salário Base, salvo `exception` ≠ none (§7, §16).
- Missão **fracassada** com quem tentou: paga no mínimo 50% do Salário Base (§16).
- Resultado: `{ perSurvivor, breakdown[] }`. Os exemplos do Guia (35; 80→90; 70; 160) viram testes.

## Fluxo

- Mestre clica **Concluída** (ou **Fracassada**) → abre o **Fechamento** (DialogV2): sobreviventes (atores Caçador com dono jogador pré-marcados; Mestre desmarca os mortos), campos da recompensa, prévia do cálculo atualizando ao vivo.
- **Pagar**: soma `perSurvivor` em `system.honorCoins` de cada sobrevivente; cria cópias dos itens no inventário de cada sobrevivente (ou só no escolhido, se o Mestre marcar "entregar a um só"); grava `payout` na missão; posta um cartão no chat com o fechamento (modelo do Guia §18).
- Missão com `payout` não paga de novo; reabrir mostra o fechamento feito. Morto não recebe (§17); o Fechamento lista para onde vai a parte dele como texto.
- Itens entram na missão arrastando Item (mundo ou compêndio) para a área "Itens" da missão (Mestre).

## Ficha do Caçador

- Novo campo `system.honorCoins` (inteiro ≥ 0, inicial 0) no DataModel do Slayer.
- Mostrar e editar na aba **Inventário** (topo), com ícone de moeda e rótulo "Moedas de Honra".

## Arquivos e donos

| Arquivo | Dono |
|---|---|
| `module/core/mission-rewards.mjs` (cálculo), `module/core/journal-data.mjs`, `module/apps/journal-hud.mjs` (Fechamento, pagamento, drop de itens, validação de link), `module/data/slayer.mjs` (honorCoins), `templates/actor/slayer-sheet.hbs` + `module/sheets/slayer-sheet.mjs` (Moedas no Inventário), testes | TANG-ROU |
| `templates/apps/journal-hud/journal-hud.hbs`, `styles/journal-hud.css` (imagem no topo do relatório, links, bloco Recompensa com tabela do cálculo, itens com ícone, selo "Paga" quando houver payout, área de drop de itens para o Mestre) | POWER |

Contexto novo que o template recebe em `missions.selected`: `image`, `links[]`, `officialClass`, `reward` (como acima), `rewardPreview: { perSurvivor, breakdown[] }`, `payout`, `items[]`, `nonMonetary[]` com rótulos legíveis. Ações novas: `closeMission` (`data-status`), `addLink`, `removeLink` (`data-index`), `removeRewardItem` (`data-index`), `openLink` (opcional; ou `<a target="_blank" rel="noopener">`).

## Pedidos extras do Nelson (2026-12-24, mesma rodada)

6. **Animação de carimbo:** ao declarar Concluída (済) ou Fracassada (敗), e ao pagar, o hanko "cai" sobre o relatório (escala grande → 1 com leve rotação, sombra, tremor curto). Respeitar `prefers-reduced-motion` (sem animação). Só anima na transição, não a cada render.
7. **Onis e NPCs como dossiê por facção:** registro do bestiário ganha `faction` (texto livre; sugestões: Corpo de Exterminadores, Onis, Luas Inferiores, Luas Superiores, Civis, Outros) e campos de dossiê (`alias`, `rank`, `status`: vivo/morto/desaparecido/desconhecido, `threat`, `lastSeen`, `traits[]`). Lista agrupada por facção com cabeçalho e contagem; leitura em formato de ficha de dossiê (retrato à esquerda, campos tipados, carimbo de status: 死 morto, 不明 desconhecido). Opcional: vincular a um Actor por UUID (arrastar Actor) para abrir a ficha.
8. **Aba Sistema com conteúdo do sistema:** além de atalhos e Registro de Erros, uma referência rápida do próprio jogo, lida de dados já existentes no código quando houver (não inventar regra): tabela de Classes de Missão e Salário Base (do Guia), Moedas de Honra do grupo (soma e por Caçador, só leitura), Patentes/ranks e rank de Oni (D1-4 … SS20, de module/core/oni.mjs), versão do sistema. O que não tiver fonte no código fica fora.

## Mudança de requisito: facções criadas pelo Mestre (2026-12-24)

O item 7 mudou. A lista fixa de facções sai. A facção é um registro do Mestre, guardado no setting de mundo `journal.factions` (tipo `factions`), com nome, kanji, cor (hex validado), descrição, imagem, ordem e visibilidade.

- Só o Mestre cria, edita, reordena (subir/descer) e apaga facções. Cor e imagem são validadas; texto é escapado (sem XSS).
- O dossiê guarda `factionId`, não o nome. Renomear a facção não quebra o vínculo.
- Semeadura: na primeira abertura, se não existir nenhuma facção, o Mestre recebe cinco padrões (Corpo de Exterminadores, Onis, Luas Inferiores, Luas Superiores, Civis), todos editáveis e apagáveis.
- "Sem facção" é virtual: não some, não é apagável e recebe os dossiês órfãos (facção apagada ou id desconhecido).
- Apagar facção mostra "N dossiês vão para Sem facção". Dossiês nunca são apagados: primeiro a facção sai, depois os dossiês voltam para `factionId: ""`. Id desconhecido cai em Sem facção, então uma gravação interrompida não faz dossiê sumir.
- Facção oculta: o jogador não vê o grupo, nem os dossiês dele, nem a contagem. O Mestre vê tudo.
- Formulário do dossiê: seletor de facção com a opção "+ Nova facção…", que cria a facção e volta ao dossiê.
- Testes: semeadura idempotente, apagar reatribui, oculta não vaza, renomear preserva o vínculo, id desconhecido cai em Sem facção (`tests/journal-rewards.test.mjs`, `tests/journal-hud.test.mjs`).

## Decisões tomadas onde o adendo estava aberto

1. **Missão Fracassada** segue a linha 42 do adendo: quem tentou recebe no mínimo 50% do Salário Base (§16), com o mesmo cálculo de Concluída. Não é decisão em aberto.
2. **Semeadura** roda sempre que a lista de facções estiver vazia (leitura literal de "só se não existir nenhuma"). Se o Mestre apagar todas, a abertura seguinte recria os padrões.
3. **Cores e kanji** das cinco facções semeadas são sugestões minhas.
4. **Carimbos 生 (vivo) e 行方不明 (desaparecido)** foram acrescentados aos 死 (morto) e 不明 (desconhecido) pedidos.
5. **`honorCoins`** é editável pelo dono da ficha, no topo do Inventário. O total e o valor por Caçador no Sistema são só leitura.
6. **Itens** vão para cada sobrevivente como cópia. "Entregar a um só" limita ao escolhido.
7. **Pagamento** grava o `payout` na missão antes de creditar. Clique duplo e pagamento feito por outro Mestre enquanto o diálogo estava aberto não pagam de novo. Limite conhecido: dois Mestres confirmando no mesmo instante, em clientes diferentes, ainda podem pagar os dois, porque o setting de mundo é lido e gravado em sequência, sem trava atômica. O código não barra esse caso. Falha em um Caçador é reportada ao Mestre e não é refeita sozinha.
8. **Status** saiu do formulário de edição da missão. Concluída e Fracassada passam pelo Fechamento; Em andamento é o único botão direto.
9. **Itens só entram até a missão ser paga.** Depois do payout, soltar um Item, escolher um Item ou remover item é recusado.
10. **Fechamento sem sobreviventes** (TPK, por exemplo) pede confirmação ("fechar sem pagar?"). Sim grava a situação com payout zero e não credita ninguém. Cancelar não grava nada, e o formulário preenchido se perde. **Sem Caçador cadastrado** nenhum, só a situação muda (concluída ou fracassada), sem payout e com a recompensa intacta, para a missão seguir pagável quando houver Caçadores.
11. **Desvio da linha 50 do adendo.** O diário ocupa a tela inteira, então o Mestre não consegue arrastar um Item da barra lateral para a missão. O arraste continua aceito como caminho para uma janela que esteja por cima. Como alternativa, há botões "Escolher item" (missão) e "Escolher ficha" (dossiê), que usam o mesmo caminho gravado pelo arraste. Popout do diretório não foi feito: a API não foi verificada.
17. **Parte de quem morreu (§17).** O Fechamento e o cartão listam os destinos do Guia: família, dependente, Casa de Glicínias, funeral, fundo do grupo ou vontade registrada, decididos pelo personagem ou pelo Mestre. O app não credita a parte deles.
12. **Recompensa em texto volta a ser visível a todos**, como antes da rodada. A estrutura do cálculo (classes, abates, penalidades) continua só com o Mestre até o pagamento. Depois do payout, o cartão do Fechamento mostra o resumo a todos.
13. **Carimbo nos outros clientes.** O aviso do socket leva `stamp: <id da missão>` quando há carimbo. Os outros clientes marcam esse id antes de redesenhar. Avisos sem carimbo levam o payload de sempre.
14. **Missão já paga, reaberta e declarada de novo**: concluir ou fracassar só corrige a situação e carimba. Nenhum crédito é feito de novo.
15. **Falha ao creditar**: se só as moedas falharem depois dos itens terem entrado, o aviso diz isso. Se um item sumiu do mundo, o Caçador não recebe nada (nem moedas), e o aviso diz qual item faltou.
16. **Helpers do template.** `ifThen`, `eq`, `or` e `timeSince` são helpers do próprio Foundry (`client/applications/handlebars.mjs`, lidos na instalação local, sem alterar nada). Nenhum helper novo foi registrado pelo módulo.

## Verificação feita

- Testes: `npm test`, 589 passam, 0 falham (suíte completa).
- `node --check` nos arquivos alterados. Não há script de typecheck nem de lint no repositório.
- Template: compilado e renderizado com o Handlebars que vem na instalação local do Foundry (`resources/app/node_modules/handlebars/dist/handlebars.js`), com o `buildContext` real, para Mestre e jogador nas sete abas, com missão ativa, paga, encerrada sem pagamento e dossiês. Os helpers `eq`, `or`, `ifThen` e `timeSince` foram substituídos por equivalentes da mesma semântica (o `timeSince` é um stub). 196 renderizações, sem erro e com as checagens de cada caso.

## Não validado no runtime do Foundry

Os testes são Node com fakes de `foundry`, `game`, `DialogV2`, `fromUuid` e `ChatMessage`. Não foram validados no Foundry real, rodando:

- preview ao vivo do Fechamento (callback `render` do DialogV2, ordem dos argumentos);
- arraste de Item e Actor (listeners nativos no elemento raiz);
- FilePicker;
- cartão do chat;
- carimbo com a animação de sombra e tremor, visto na tela;
- aparência do campo de Moedas de Honra na ficha (só a estrutura foi testada).
