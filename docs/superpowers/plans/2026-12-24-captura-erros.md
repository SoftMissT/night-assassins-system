# Captura de erros e Registro de Erros: plano de implementação

> **Para agentes:** sub-skill obrigatória: superpowers:subagent-driven-development (recomendada) ou superpowers:executing-plans, tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** todo erro do sistema `night-assassins`, no GM ou num jogador, vira uma entrada sem duplicata num Diário "Registro de Erros" visível só para o GM.

**Arquitetura:** a lógica pura (filtro, impressão digital, mesclagem, corte, fila) fica em `module/core/error-log-core.mjs`, testável no Node. A cola com o Foundry (escutadores, socket, gravação no Diário, API) fica em `module/apps/error-log.mjs` e é instalada no `init`. Hooks e ações de ficha do sistema passam por um wrapper que registra o erro e o relança.

**Stack:** Foundry v14 (ESM, ApplicationV2, JournalEntry/JournalEntryPage), `node --test`, `@foundryvtt/foundryvtt-cli@3.0.4` para o compêndio.

**Spec:** `docs/superpowers/specs/2026-12-24-captura-erros-design.md` (roteiro: `2026-12-24-roteiro-sistema-redondo.md`).

## Restrições globais

- ID do sistema: `night-assassins`. Canal do socket: `system.night-assassins`. `system.json` com `"socket": true`.
- Diário: nome `Registro de Erros`, uma página por dia (nome da página `AAAA-MM-DD`), visível só para o GM (`ownership.default = NONE`).
- Máximo de **500 entradas por página**; acima disso, descartar as mais antigas.
- Setting `errorLog.enabled` (world, Boolean, padrão `true`).
- Duplicata = mesma mensagem e mesma primeira linha da pilha.
- Falha dentro do registrador nunca gera outro registro e nunca lança exceção.
- **Não commitar.** Nelson decide quando versionar (regra do projeto). Os passos de "commit" do modelo são trocados por "rodar testes".
- Conferir no Context7 (`/websites/foundryvtt_wiki_en_development`) as APIs de JournalEntry, de settings e de `game.users.activeGM` antes de codar. O socket já foi conferido: `game.socket.emit('system.<id>', data)` não ecoa para quem emitiu e exige `"socket": true`.

## Foco de revisão

1. **Erro dentro do próprio registrador** (Diário apagado, permissão negada, falha ao gravar): nada de laço infinito. O erro vai uma vez para o `console.error` com o prefixo `[NA ErrorLog]`.
2. **Rajada do mesmo erro** (um hook que falha a cada render, 200 vezes): uma entrada, com `count` 200, e as gravações no Diário agrupadas em no máximo uma a cada 2 s.
3. **Jogador sem GM conectado:** os erros ficam numa fila em `localStorage` (no máximo 100) e são reenviados no `ready` e quando um GM se conecta (`userConnected`).
4. **Dois GMs conectados:** só o `game.users.activeGM` grava. O outro não duplica.
5. **Erro de outro módulo ou do core:** não entra no registro (o filtro de pilha exige `systems/night-assassins/`).

---

### Task 1 (Tarefa 1): núcleo puro (`error-log-core.mjs`)

**Arquivos:**
- Criar: `module/core/error-log-core.mjs`
- Teste: `tests/error-log.test.mjs`

**Interfaces (produz):**
- `isSystemError(stack: string, fromWrapper: boolean): boolean`: `true` se `fromWrapper`, ou se a pilha contém `systems/night-assassins/`.
- `fingerprint(message: string, stack: string): string`: `message + '|' + primeira linha "at ..." da pilha` (sem os números de linha e coluna do cache-busting `?v=`).
- `buildEntry({ error, context, user, versions, now }): Entry`, onde `Entry = { fp, message, stack, context, user, versions, first, last, count }`.
- `mergeEntry(entries: Entry[], entry: Entry, max = 500): Entry[]`: soma `count` e atualiza `last` se `fp` já existe; senão acrescenta; corta as mais antigas acima de `max`. É pura (não muta a lista recebida).
- `dayKey(date: Date): string`: `AAAA-MM-DD` no fuso local.
- `enqueue(queue: Entry[], entry: Entry, max = 100): Entry[]` e `drain(queue): { batch: Entry[], rest: [] }`.

- [ ] **Passo 1: escrever os testes que falham**, cada um com as asserções abaixo.
  - `isSystemError`: pilha com `.../systems/night-assassins/module/x.mjs:3:9` → true; pilha só com `modules/outro/` → false; `fromWrapper=true` → true.
  - `fingerprint`: duas pilhas iguais com `?v=1` e `?v=2` → mesmo valor; mensagens diferentes → valores diferentes.
  - `mergeEntry`: duas entradas iguais → `length 1`, `count 2`, `last` igual à segunda; 501 entradas distintas → `length 500` e a primeira descartada; a lista original fica intacta.
  - `dayKey(new Date(2026, 11, 24, 23, 59))` → `'2026-12-24'`.
  - `enqueue` com 101 itens → 100; `drain` devolve tudo e `rest` vazio.
- [ ] **Passo 2:** `node --test tests/error-log.test.mjs`. Esperado: FAIL (módulo não existe).
- [ ] **Passo 3:** implementar as funções acima em `module/core/error-log-core.mjs`, sem nenhuma referência a `game`, `foundry` ou `window`.
- [ ] **Passo 4:** `node --test tests/error-log.test.mjs`. Esperado: PASS.

### Task 2 (Tarefa 2): cola com o Foundry (captura, socket, Diário, setting)

**Arquivos:**
- Criar: `module/apps/error-log.mjs`
- Modificar: `module/night-assassins.mjs` (importar e chamar `installErrorLog()` no topo do `Hooks.once('init')`), `system.json` (`"socket": true`), `lang/pt-BR.json` (rótulos do setting)
- Teste: `tests/error-log.test.mjs` (estáticos) e `tests/smoke.test.mjs`

**Interfaces:**
- Consome: tudo da Tarefa 1.
- Produz:
  - `installErrorLog(): void`. Registra o setting, os escutadores `error` e `unhandledrejection` do `window`, e o socket no `ready`. É idempotente (uma segunda chamada não faz nada).
  - `reportError(error: unknown, context?: { actor?: string, action?: string, app?: string }, { fromWrapper = false } = {}): void`. É a única porta de entrada do registro e nunca lança.
  - `game.nightAssassins.errorLog = { open(), exportJson(): string, clear(): Promise<void>, report: reportError }`.
- Fluxo: `reportError` → filtro → `buildEntry`. Se o usuário é o `activeGM`, a entrada vai a um buffer gravado com debounce de 2 s no Diário (cria o Diário e a página do dia se faltarem, e faz `mergeEntry` nas entradas guardadas em `flags.night-assassins.entries` da página, renderizadas como tabela HTML no `text.content`). Senão, `game.socket.emit('system.night-assassins', { type: 'error-log', entries })`, ou `enqueue` em `localStorage['na-error-queue']` se não houver `activeGM`.
- Guarda contra recursão: uma flag `#writing`. Erro dentro do registrador → `console.error('[NA ErrorLog]', e)` uma vez, sem chamar `reportError`.

- [ ] **Passo 1: escrever os testes estáticos que falham** (leitura de arquivo, no estilo do `smoke.test.mjs`):
  - `system.json` tem `socket === true`;
  - `night-assassins.mjs` importa `installErrorLog` e o chama dentro do `init`;
  - `error-log.mjs` contém `'system.night-assassins'`, `activeGM`, `unhandledrejection` e `localStorage`;
  - `node --check module/apps/error-log.mjs` sai com código 0.
- [ ] **Passo 2:** `npm test`. Esperado: os novos testes FAIL; os antigos continuam passando.
- [ ] **Passo 3:** implementar `module/apps/error-log.mjs` e as mudanças em `night-assassins.mjs`, `system.json` e `pt-BR.json` (`NA.ErrorLog.Enabled.Name` = "Registro de Erros", `.Hint` = "Grava os erros do sistema num Diário visível só para o GM.").
- [ ] **Passo 4:** `npm test`. Esperado: PASS completo.

### Task 3 (Tarefa 3): wrapper em hooks e ações de ficha

**Arquivos:**
- Modificar: `module/apps/error-log.mjs` (exportar os wrappers); os 6 `Hooks.on/once` do sistema (`grep -rn "Hooks\.\(on\|once\)(" module`, exceto o `init` que instala o registro); os mapas `actions: {}` de `module/sheets/oni-sheet.mjs`, `module/sheets/slayer-sheet.mjs`, `module/apps/breathing-creator.mjs`, `module/apps/kekkijutsu-creator.mjs`, `module/apps/oni-creation.mjs` e `module/apps/slayer-creation.mjs`
- Teste: `tests/error-log.test.mjs`

**Interfaces:**
- Produz:
  - `guard(fn, context): fn`. Devolve uma função que chama `fn` com o mesmo `this` e os mesmos argumentos; num erro síncrono ou numa promessa rejeitada, chama `reportError(e, context, { fromWrapper: true })` e **relança**.
  - `guardActions(actions: Record<string, Function>, app: string): Record<string, Function>`. Aplica `guard` em cada ação com `{ app, action: nome }`.
- Rodar a análise de impacto do GitNexus (`impact` upstream) em cada classe de ficha e de app antes de editar, e relatar o risco.

- [ ] **Passo 1: escrever os testes que falham.** `guard` com uma função síncrona que lança: relança o mesmo erro e chama um `report` falso injetado (exportar `guard` aceitando `report` opcional, para teste) com `fromWrapper: true`. `guard` com uma função async rejeitada: idem. `guard` preserva `this` e o retorno. `guardActions` mantém as mesmas chaves.
- [ ] **Passo 2:** `node --test tests/error-log.test.mjs`. Esperado: FAIL.
- [ ] **Passo 3:** implementar e aplicar: `actions: guardActions({...}, 'SlayerSheet')` (idem para cada classe), e `Hooks.on('x', guard(fn, { app: 'hook:x' }))`.
- [ ] **Passo 4:** `npm test`. Esperado: PASS completo (as fichas e os testes de ação existentes continuam verdes).

### Task 4 (Tarefa 4): macro "Registro de Erros" no compêndio

**Arquivos:**
- Criar: `build/compendium/macros-sistema/registro-de-erros.json` (Macro do tipo script; o comando abre um `DialogV2` com Abrir, Exportar e Limpar, chamando `game.nightAssassins.errorLog`; Limpar pede confirmação), `tools/build-macro-pack.mjs` só se o pack precisar de fonte gerada (senão, a fonte é estática)
- Modificar: `system.json` (pack `macros-sistema`, label "Macros do Sistema", type `Macro`, ownership `PLAYER: NONE, ASSISTANT: OWNER`), `package.json` (script `build:macro-pack` no padrão de `build:weapon-pack`)
- Teste: `tests/smoke.test.mjs`

- [ ] **Passo 1: teste estático que falha.** O manifesto tem o pack `macros-sistema` do tipo `Macro`; a fonte JSON tem `type: 'script'` e um `command` que contém `game.nightAssassins.errorLog`.
- [ ] **Passo 2:** `npm test`. Esperado: FAIL.
- [ ] **Passo 3:** criar a fonte, o script e a entrada no manifesto; rodar `npm run build:macro-pack`.
- [ ] **Passo 4:** `npm test` (esperado: PASS) e conferir que `packs/macros-sistema/` foi gerado.

### Task 5 (Tarefa 5): gate runtime (Foundry 14.367, porta 30001, mundo `qa-night-assassins`)

- [ ] **Passo 1:** sincronizar o sistema com `D:\FoundryData-Test` e relançar o mundo (o socket do manifesto só vale depois de reiniciar).
- [ ] **Passo 2 (GM):** no console, `game.nightAssassins.errorLog.report(new Error('teste GM'), { app: 'qa' })`, 3 vezes. Esperado: o Diário "Registro de Erros" existe, há uma página do dia e uma entrada com `count` 3.
- [ ] **Passo 3 (jogador, outra aba):** provocar um erro numa ação de ficha que lança, ou `report` pelo console. Esperado: a entrada aparece no Diário do GM, e o jogador não vê o Diário.
- [ ] **Passo 4 (sem GM):** com o GM desconectado, provocar um erro no jogador, depois reconectar o GM. Esperado: a entrada chega.
- [ ] **Passo 5:** abrir a macro do compêndio, Exportar (o JSON vem no diálogo ou é baixado) e Limpar (pede confirmação e esvazia).
- [ ] **Passo 6:** registrar o resultado em `docs/qa/` e no CHANGELOG (seção "Não publicado").
