# Diário J — contrato entre visual (POWER) e lógica (TANG-ROU)

Data: 2026-12-24. Pedido do Nelson: um diário aberto com a tecla J, no conceito do HUD J do projeto Aincrad (abas, missões, mapa com pins, crônica), com identidade Night Assassins (Era Taishō, Corpo de Exterminadores, noite, vermelho e ouro da ficha), sem nada do tema SAO. Missões e anotações do jogador saem da ficha e vêm para cá; cada usuário tem a própria HUD (as anotações são dele).

## Abas (ordem fixa)

| id | rótulo | quem edita | onde mora |
|---|---|---|---|
| `missions` | MISSÕES | Mestre | setting do mundo `journal.missions` |
| `map` | MAPA | Mestre (pins); todos veem | settings `journal.mapImage`, `journal.pins` |
| `chronicle` | CRÔNICA | Mestre | setting `journal.chronicle` |
| `lore` | LORE | Mestre | setting `journal.lore` |
| `bestiary` | ONIS E NPCs | Mestre | setting `journal.bestiary` |
| `notes` | ANOTAÇÕES | cada usuário, só as próprias | flag do usuário `flags.night-assassins.journalNotes` |
| `system` | SISTEMA | — | atalhos; para o Mestre, botão do Registro de Erros |

Settings: `scope: 'world'`, `config: false`, namespace `night-assassins`. Jogador nunca escreve setting: só a própria flag de usuário.

## Registros (dados puros, em `module/core/journal-data.mjs`)

- Missão: `{ id, title, giver, objective, reward, status: 'active'|'done'|'failed', progress: 0–100, notes, visible: boolean }`. Jogador só vê `visible: true`.
- Pin: `{ id, x: 0–1, y: 0–1, kind: 'local'|'exploration'|'pin', label, note, visible }`.
- Crônica, Lore e Onis/NPCs: `{ id, title, subtitle, text, image, visible }`.
- Anotação: `{ id, title, text, updated }` (ISO).

## Contexto que o template recebe

```
{
  isGM, userName,
  tabs: [{ id, label, icon, active }],
  activeTab,
  missions: { active: [...], done: [...], failed: [...], selected },
  map: { image, pins: [{ ...pin, left: '%', top: '%' }], filter: 'all'|'local'|'exploration'|'pin', selectedPin },
  chronicle:  { entries, selected },
  lore:       { entries, selected },
  bestiary:   { entries, selected },
  notes:      { entries, selected },
  system:     { shortcuts: [{ key, label }], showErrorLog }
}
```

`selected` é o registro aberto no painel de leitura (ou `null`). Texto multilinha chega já como `paragraphs: string[]`.

## Ações (`data-action` no template, tratadas em `module/apps/journal-hud.mjs`)

- Navegação: `tab` (`data-tab`), `select` (`data-kind`, `data-id`), `close`.
- Mapa: `mapFilter` (`data-filter`), `selectPin` (`data-id`). Mestre: `addPin` (clique no mapa com Alt), `editPin`, `deletePin`, `setMapImage`.
- Mestre, em Missões/Crônica/Lore/Onis: `create` (`data-kind`), `edit`, `delete`, `toggleVisible`, `setStatus` (`data-status`).
- Anotações (todos): `noteCreate`, `noteEdit`, `noteDelete`.
- Sistema: `openErrorLog` (só Mestre; chama `game.nightAssassins.errorLog.open()`).

Edição abre um DialogV2 com formulário; nada de edição inline.

## Arquivos e donos

| Arquivo | Dono |
|---|---|
| `templates/apps/journal-hud/journal-hud.hbs` (e parciais na mesma pasta) | POWER |
| `styles/journal-hud.css` (prefixo de classe `naj-`) | POWER |
| `docs/superpowers/mockups/diario-j.html` (prévia estática para o Nelson) | POWER |
| `module/core/journal-data.mjs`, `module/apps/journal-hud.mjs` | TANG-ROU |
| linha de import e `registerJournalHud()` em `module/night-assassins.mjs`; `styles/journal-hud.css` em `system.json` | TANG-ROU |
| `tests/journal-hud.test.mjs` | TANG-ROU |

A janela: ApplicationV2 + HandlebarsApplicationMixin, sem moldura padrão do Foundry (`window.frame: false`), centralizada, ~1200×760, fecha com Esc e com J. Tecla J registrada com `game.keybindings.register` ("Abrir diário"). Atualização ao vivo: tipo `journal-refresh` no socket já existente `system.night-assassins` (convive com o do Registro de Erros, não substitui o listener).

## Fora deste contrato

Ficha (outro agente mexe em `slayer-sheet`), Formas, `lang/pt-BR.json` (textos ficam no template e em `journal-data.mjs`).
