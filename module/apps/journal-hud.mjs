// Diário J: janela sem moldura, settings de mundo, Fechamento e pagamento de missão, facções, teclas J/Esc e
// refresh por socket.
import { loadMestre, mestreCarregado } from './journal-mestre.mjs';
import { NABook } from './livro-book.mjs';
import { DossierCanvas } from './dossier-canvas.mjs';
import {
    EDGE_COLORS,
    addGraphEdge,
    addGraphNode,
    autoLayoutGraph,
    graphView,
    moveGraphNode,
    normalizeGraph,
    removeGraphEdge,
    removeGraphNode,
    updateGraphEdge,
} from '../core/dossier-graph.mjs';
import { computeReward } from '../core/mission-rewards.mjs';
import {
    ENTRY_KINDS,
    SEM_FACCAO,
    TABS,
    addActorToFaction,
    breakdownHtml,
    buildContext,
    buildPayout,
    clampPan,
    closingCardHtml,
    closingFormHtml,
    closingPlan,
    deleteFactionPlan,
    enrichDossierFromActor,
    entryData,
    entryFormHtml,
    escapeHtml,
    exportAllNotesMarkdown,
    exportNoteMarkdown,
    formHtml,
    formRecord,
    isSafeUrl,
    moveFaction,
    newRecord,
    normalizeList,
    normalizeNefilim,
    normalizeNoteFolder,
    normalizeNoteFolders,
    removeFromFaction,
    removeRecord,
    seedFactions,
    sortFactions,
    thumbHtml,
    toggleDossierField,
    upsertRecord,
    visibilityLabel,
    withNoteDraft,
    zoomView,
} from '../core/journal-data.mjs';
import { richHtml, setRichConverter } from '../core/journal-rich.mjs';
import { oniPersonagemView, personagemView, pickPersonagemId } from '../core/character-journal.mjs';
import { MARCOS_FLAG_KEY, MARCOS_FLAG_SCOPE } from '../core/marcos.mjs';
import { effectHtml } from '../core/effect-text.mjs';
import {
    ONI_CATALOG,
    milestoneRows,
    originAbilityCost,
    originEntry,
    specializationGrades,
} from '../core/oni-catalog.mjs';
import { specializationGain, specializationMilestone } from '../core/oni.mjs';
import { breathingLevelsOf } from '../core/forms-items-sync.mjs';
import { catalogRowsOf, groupTechniques, techniqueRows } from '../core/forms-rows.mjs';
import { guard, guardActions, reportError } from './error-log.mjs';
import { SYSTEM_ID, nasDialog, nasConfirm } from './rolls.mjs';
import { readTradeLog, worldCurrency } from '../settings.mjs';
import { itemAmountText, moneyAmountText, displayTradeLog } from '../core/trade.mjs';
import { flushPendingTrades, ownPendingTrades } from './trade.mjs';
import {
    MESTRE_GRUPO,
    SYSTEM_BOOK_LAST_READ,
    SYSTEM_BOOK_SETTING,
    casaBusca,
    chaveCapitulo,
    definirCapitulo,
    definirPagina,
    desrevelarPaginas,
    normalizarEstado,
    partesDoRevelado,
    revelarPaginas,
} from '../core/livro-sistema.mjs';
const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;
const CHANNEL = 'system.night-assassins';
const REFRESH = 'journal-refresh';
const NOTES_FLAG = 'journalNotes';
const RECORD_KINDS = ['missions', 'chronicle', 'lore', 'bestiary'];
const SETTINGS = {
    missions: Array,
    pins: Array,
    chronicle: Array,
    lore: Array,
    bestiary: Array,
    factions: Array,
    connections: Object,
    mapImage: String,
};
const FACTION_COLOR = '#d9a25a';
/** Trava da Ascensão Nefilim: configuração de mundo, só o Mestre muda. */
const NEFILIM_KEY = 'nefilim.released';
const NEFILIM_PATH = `systems/${SYSTEM_ID}/module/catalogs/ascensao-nefilim.json`;
/** Catálogo da Ascensão Nefilim, lido uma vez. Arquivo ausente ou inválido: null (a entrada não aparece). */
let nefilimCatalog;
async function loadNefilim() {
    if (nefilimCatalog !== undefined) return nefilimCatalog;
    try {
        const response = await fetch(foundry.utils.getRoute?.(NEFILIM_PATH) ?? NEFILIM_PATH);
        const raw = response.ok ? await response.json() : null;
        const data = normalizeNefilim(raw);
        // Defesa extra: o html já vem limpo do gerador, mas passa pelo filtro do core antes de ir ao template.
        nefilimCatalog = data
            ? {
                  ...data,
                  html: foundry.utils.cleanHTML?.(data.html) ?? data.html,
              }
            : null;
    } catch (error) {
        reportError(error, {
            app: 'JournalHud',
            action: 'loadNefilim',
        });
        nefilimCatalog = null;
    }
    return nefilimCatalog;
}
/** Catálogo público do Livro do Sistema (módulo servido pelo sistema), lido uma vez. Ausente ou inválido: null. */
const LIVRO_PATH = `systems/${SYSTEM_ID}/module/catalogs/livro-sistema.json`;
let livroCatalogo;
async function loadLivroSistema() {
    if (livroCatalogo !== undefined) return livroCatalogo;
    try {
        const response = await fetch(foundry.utils.getRoute?.(LIVRO_PATH) ?? LIVRO_PATH);
        const raw = response.ok ? await response.json() : null;
        livroCatalogo = raw && Array.isArray(raw.capitulos) ? raw : null;
    } catch (error) {
        reportError(error, {
            app: 'JournalHud',
            action: 'loadLivroSistema',
        });
        livroCatalogo = null;
    }
    return livroCatalogo;
}
/** Estado do Livro do Sistema no mundo (ocultos e reveladas), sempre normalizado. */
const readBookState = () => normalizarEstado(game.settings.get(SYSTEM_ID, SYSTEM_BOOK_SETTING));
/** Grava o estado do Livro do Sistema. Só o Mestre grava; o Foundry também nega a escrita de quem não é GM. */
async function gravarLivro(estado) {
    if (!game.user.isGM) return;
    await game.settings.set(SYSTEM_ID, SYSTEM_BOOK_SETTING, normalizarEstado(estado));
}
/** Revela (visivel) ou desrevela páginas do Mestre. Sem o pack, avisa em vez de gravar. */
async function livroRevelar(ids, visivel) {
    const mestre = mestreCarregado();
    if (!mestre) {
        ui.notifications?.warn('O Livro do Mestre não está disponível neste mundo (pack livro-mestre).');
        return;
    }
    const atual = readBookState();
    const ordem = mestre.paginas.map((p) => p.id);
    const estado = visivel
        ? revelarPaginas(atual, {
              paginas: mestre.paginas.filter((p) => ids.includes(p.id)),
              ordem,
          })
        : desrevelarPaginas(atual, ids);
    await gravarLivro(estado);
}
/** Capítulo do Livro Base que contém a página (null para página do Mestre). */
const capituloDaPagina = (id) =>
    livroCatalogo?.capitulos.find((c) => c.paginas.some((p) => p.id === id)) ?? null;
/** Último estado visto em cada cliente: a notificação "O Mestre liberou" sai só para as páginas novas. */
let livroVisto = null;
function livroAlterado() {
    const atual = readBookState();
    if (livroVisto && !game.user.isGM) {
        for (const [chave, html] of Object.entries(atual.revealed)) {
            if (livroVisto.revealed[chave] === undefined)
                ui.notifications?.info(`O Mestre liberou: ${partesDoRevelado(html).titulo}`);
        }
    }
    livroVisto = atual;
    refresh();
}
const NEW_FACTION = '__new__';
let hud = null;
export const getJournalHud = () => hud;
/** Missões com pagamento em andamento, por id: a segunda chamada no mesmo cliente não paga de novo. */
const settling = new Set();
const NOTES_FOLDERS_FLAG = 'journalNoteFolders';
const read = (key) => game.settings.get(SYSTEM_ID, `journal.${key}`);
const readNotes = () => game.user.getFlag(SYSTEM_ID, NOTES_FLAG) ?? [];
const readNoteFolders = () =>
    normalizeNoteFolders(game.user.getFlag(SYSTEM_ID, NOTES_FOLDERS_FLAG) ?? []);
const writeNoteFolders = async (folders, { render = true } = {}) => {
    await game.user.setFlag(SYSTEM_ID, NOTES_FOLDERS_FLAG, normalizeNoteFolders(folders));
    if (render) await refresh();
};
const refresh = () => (hud?.rendered ? hud.render() : undefined);
/**
 * World data: GM only. The socket does not echo to the sender, so render locally too.
 * `extra` vai no aviso do socket: `{ stamp: missionId }` faz o carimbo aparecer nos outros clientes.
 * Sem extra, o payload é o de sempre.
 */
async function write(key, value, extra = {}) {
    if (!game.user.isGM) return;
    await game.settings.set(SYSTEM_ID, `journal.${key}`, value);
    game.socket.emit(CHANNEL, {
        type: REFRESH,
        ...extra,
    });
    await refresh();
}
/** Re-reads at write time, so another GM's changes made while a dialog was open survive. */
const change = (kind, edit, extra) => write(kind, edit(normalizeList(kind, read(kind))), extra);
/**
 * Anotações: flag do próprio User (o jogador pode gravar no seu User). `render: false` grava sem redesenhar,
 * para o salvamento ao sair do campo não trocar o botão que o usuário está clicando.
 */
const changeNotes = async (edit, { render = true } = {}) => {
    await game.user.setFlag(SYSTEM_ID, NOTES_FLAG, edit(normalizeList('notes', readNotes())));
    if (render) await refresh();
};
/** Patches one record, by id, on the freshest copy. */
async function patchById(kind, id, patch) {
    if (!game.user.isGM) return;
    await change(kind, (list) => {
        const current = list.find((item) => item.id === id);
        return current
            ? upsertRecord(
                  list,
                  newRecord(kind, id, {
                      ...current,
                      ...patch(current),
                  })
              )
            : list;
    });
}
/** Runs a dialog while keeping J and Esc away from the journal underneath. */
async function whileEditing(app, task) {
    if (app.editing) {
        // DialogV2 não é modal, então só cabe uma janela por vez. Bloqueio sem aviso parecia botão quebrado.
        ui.notifications?.warn('Feche a janela aberta antes de continuar.');
        return null;
    }
    app.editing = true;
    try {
        return await task();
    } finally {
        app.editing = false;
    }
}
const factionsNow = () => normalizeList('factions', read('factions'));
/** Missão já paga (payout gravado), lida do mundo agora: vale para o Mestre que clica depois de outro. */
const paidMission = (id) =>
    Boolean(normalizeList('missions', read('missions')).find((m) => m.id === id)?.payout);
/** Opções do select de facção no dossiê: Sem facção, cada facção do Mestre e o atalho de criar uma. */
const factionChoices = () =>
    Object.fromEntries([
        ['', SEM_FACCAO],
        ...sortFactions(factionsNow()).map((f) => [f.id, f.name]),
        [NEW_FACTION, '+ Nova facção…'],
    ]);
/** Cria uma facção pelo mesmo formulário das outras e devolve o registro gravado (ou null se cancelado). */
async function createFaction(app) {
    const data = await ask(
        app,
        'factions',
        {
            visible: true,
            color: FACTION_COLOR,
        },
        'Nova facção'
    );
    if (!data) return null;
    let created = null;
    await change('factions', (list) => {
        const order = Math.max(-1, ...list.map((f) => f.order)) + 1;
        created = newRecord('factions', foundry.utils.randomID(), {
            ...data,
            order,
        });
        return upsertRecord(list, created);
    });
    return created;
}
/** HTML seguro para exibir ou pré-visualizar: o sanitizador do módulo, e por cima o cleanHTML do Foundry. */
function safeRich(source) {
    const html = richHtml(source);
    return foundry.utils.cleanHTML?.(html) ?? html;
}
/** Conversor do Markdown: o showdown que já vem no Foundry, em instância própria (a global não muda). */
function useFoundryMarkdown() {
    if (typeof showdown === 'undefined' || typeof showdown.Converter !== 'function') return;
    const converter = new showdown.Converter({
        ...(globalThis.CONST?.SHOWDOWN_OPTIONS ?? {}),
        simpleLineBreaks: true,
    });
    setRichConverter((markdown) => converter.makeHtml(markdown));
}
/** Valores do formulário de Crônica e Lore. O checkbox lê `.checked`: FormData daria 'on' ou nada. */
const readEntryForm = (form) => ({
    title: form.elements.title?.value ?? '',
    subtitle: form.elements.subtitle?.value ?? '',
    text: form.elements.text?.value ?? '',
    image: form.elements.image?.value ?? '',
    visible: form.elements.visible?.checked === true,
});
/**
 * Liga a prévia, a aba Escrever/Prévia, o seletor de imagem e o toggle. Fica dentro do diálogo: quem abre o
 * FilePicker é o próprio diálogo, e o HUD só guarda o picker em `app.picker` (Esc não fecha o diário com ele aberto).
 */
function bindEntryForm(args, app) {
    const root = args
        .map((a) => (a instanceof HTMLElement ? a : a?.element))
        .find((el) => el instanceof HTMLElement);
    if (!root) return;
    const text = root.querySelector('[name="text"]');
    const preview = root.querySelector('[data-naj-pane="preview"]');
    const path = root.querySelector('[name="image"]');
    const thumb = root.querySelector('[data-naj-thumb]');
    const visible = root.querySelector('[name="visible"]');
    const visibleText = root.querySelector('[data-naj-visible-text]');
    const showPane = (mode) => {
        for (const pane of root.querySelectorAll('[data-naj-pane]'))
            pane.hidden = pane.dataset.najPane !== mode;
    };
    for (const tab of root.querySelectorAll('[data-naj-tab]')) {
        tab.addEventListener('click', (event) => {
            event.preventDefault();
            for (const other of root.querySelectorAll('[data-naj-tab]'))
                other.setAttribute('aria-pressed', String(other === tab));
            if (tab.dataset.najTab === 'preview') {
                preview.innerHTML =
                    safeRich(text.value) || '<p class="naj-ink-muted">Ainda sem texto.</p>';
            }
            showPane(tab.dataset.najTab);
        });
    }
    const setImage = (value) => {
        path.value = value;
        thumb.innerHTML = thumbHtml(value);
    };
    root.querySelector('[data-naj-pick-image]')?.addEventListener(
        'click',
        guard(
            async (event) => {
                event.preventDefault();
                app.picker = new foundry.applications.apps.FilePicker.implementation({
                    type: 'image',
                    current: path.value,
                    callback: (chosen) => setImage(chosen),
                });
                await app.picker.browse();
            },
            {
                app: 'JournalHud',
                action: 'pickEntryImage',
            }
        )
    );
    root.querySelector('[data-naj-clear-image]')?.addEventListener('click', (event) => {
        event.preventDefault();
        setImage('');
    });
    path?.addEventListener('change', () => {
        thumb.innerHTML = thumbHtml(path.value);
    });
    visible?.addEventListener('change', () => {
        visibleText.innerHTML = visibilityLabel(visible.checked);
    });
}
/**
 * Formulário de Crônica e Lore (DialogV2.wait, com Salvar e Cancelar). Cancelar, o X e qualquer resultado que não
 * seja objeto devolvem null: nada é gravado. `'cancel'` é truthy, por isso a checagem é por tipo.
 */
async function askEntry(app, record, title) {
    const result = await whileEditing(app, () =>
        DialogV2.wait(
            nasDialog({
                window: {
                    title,
                },
                classes: ['naj-dialog', 'naj-entry-dialog'],
                position: {
                    width: 720,
                },
                rejectClose: false,
                content: entryFormHtml(record),
                render: (...args) => bindEntryForm(args, app),
                buttons: [
                    {
                        action: 'save',
                        label: 'Salvar',
                        icon: 'fa-solid fa-floppy-disk',
                        default: true,
                        callback: (event, button) => readEntryForm(button.form),
                    },
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                    },
                ],
            })
        )
    );
    return result && typeof result === 'object' ? entryData(result) : null;
}
/** Formulário de registro. No dossiê, "Nova facção" cria a facção antes de voltar ao dossiê. */
async function ask(app, kind, record, title) {
    if (ENTRY_KINDS.includes(kind)) return askEntry(app, record, title);
    const data = await whileEditing(app, () =>
        DialogV2.input(
            nasDialog({
                window: {
                    title,
                },
                position: {
                    width: 480,
                },
                content: formHtml(
                    kind,
                    formRecord(kind, record),
                    kind === 'bestiary'
                        ? {
                              factionId: factionChoices(),
                          }
                        : {}
                ),
                ok: {
                    label: 'Salvar',
                    icon: 'fa-solid fa-floppy-disk',
                },
            })
        )
    );
    if (data && kind === 'bestiary' && data.factionId === NEW_FACTION) {
        const created = await createFaction(app);
        data.factionId = created?.id ?? record.factionId ?? '';
    }
    return data;
}
const confirmDelete = (app, name) =>
    whileEditing(app, () =>
        nasConfirm({
            window: {
                title: 'Excluir',
            },
            content: `<p>Excluir <strong>${escapeHtml(name)}</strong>? Não há como desfazer.</p>`,
        })
    );
/** Kind, id and current record an action refers to: the button's data, else what is open. */
function targetOf(app, target, kind) {
    const list = normalizeList(kind, read(kind));
    const context = app.contextFor();
    const open = kind === 'pins' ? context.map.selectedPin : context[kind]?.selected;
    const id = target.dataset.id ?? open?.id;
    return {
        id,
        record: list.find((item) => item.id === id),
    };
}
const kindOf = (app, target) => {
    const kind = target.dataset.kind ?? app.tab;
    return RECORD_KINDS.includes(kind) ? kind : null;
};
async function editRecord(app, kind, target, title) {
    const { id, record } = targetOf(app, target, kind);
    if (!record) return;
    const data = await ask(app, kind, record, title);
    if (!data) return;
    await change(kind, (list) => {
        const current = list.find((item) => item.id === id);
        return current
            ? upsertRecord(
                  list,
                  newRecord(kind, id, {
                      ...current,
                      ...data,
                  })
              )
            : list;
    });
}
async function deleteRecord(app, kind, target) {
    const { id, record } = targetOf(app, target, kind);
    if (!record || !(await confirmDelete(app, record.title ?? record.label))) return;
    await change(kind, (list) => removeRecord(list, id));
}
/** Patches one record without a dialog (visibility, status). */
async function patchRecord(app, target, patch) {
    const kind = kindOf(app, target);
    if (!game.user.isGM || !kind) return;
    const { id } = targetOf(app, target, kind);
    await patchById(kind, id, patch);
}
const noteRecord = (id, data) =>
    newRecord('notes', id, {
        ...data,
        updated: new Date().toISOString(),
    });
/** Campos do editor de anotação na própria página (sem diálogo). */
const NOTE_FIELDS = {
    noteTitle: 'title',
    noteText: 'text',
    noteFolder: 'folder',
};
/** Lê o editor da anotação aberta: { id, title, text, folder }, ou null se a aba não está nas anotações. */
function readNoteEditor(root) {
    const editor = root?.querySelector?.('[data-note-id]');
    if (!editor) return null;
    return {
        id: editor.dataset.noteId,
        title: editor.querySelector('[name="noteTitle"]')?.value ?? '',
        text: editor.querySelector('[name="noteText"]')?.value ?? '',
        folder: normalizeNoteFolder(editor.querySelector('[name="noteFolder"]')?.value ?? ''),
    };
}
/**
 * Grava o rascunho da anotação, se houver e se mudou. O rascunho só sai da memória depois de gravado, e só se
 * ninguém digitou mais nada enquanto isso: o render seguinte mostra o texto certo nos dois casos.
 */
async function saveNoteDraft(app, { render = false } = {}) {
    const draft = app.noteDraft;
    if (!draft) return false;
    const record = normalizeList('notes', readNotes()).find((note) => note.id === draft.id);
    let saved = false;
    if (
        record &&
        (record.title !== draft.title ||
            record.text !== draft.text ||
            normalizeNoteFolder(record.folder) !== normalizeNoteFolder(draft.folder))
    ) {
        await changeNotes((list) => upsertRecord(list, noteRecord(draft.id, draft)), {
            render,
        });
        saved = true;
    }
    if (app.noteDraft === draft) app.noteDraft = null;
    return saved;
}
/** Facção existente (ou '' = Sem facção). */
const factionExists = (id) => id === '' || factionsNow().some((f) => f.id === id);
/** Ator na facção: o mesmo caminho para o arraste e para o seletor. Só o Mestre grava. */
async function addActorToFactionNow(app, factionId, doc) {
    if (!game.user.isGM || doc?.documentName !== 'Actor') return false;
    if (!factionExists(factionId ?? '')) {
        ui.notifications.warn('Facção não encontrada.');
        return false;
    }
    let placed = null;
    await change('bestiary', (list) => {
        const result = addActorToFaction(list, factionId ?? '', doc, foundry.utils.randomID());
        placed = result.id;
        if (placed) app.selected.bestiary = placed;
        return result.bestiary;
    });
    return Boolean(placed);
}
/** Atores Caçador para o Fechamento. Dono jogador vem marcado (e vira morto se o Mestre desmarcar). */
const slayerCandidates = () =>
    game.actors
        .filter((actor) => actor.type === 'slayer')
        .map((actor) => ({
            id: actor.id,
            name: actor.name,
            owned: Boolean(actor.hasPlayerOwner),
        }));
/** Moedas de Honra: total e por Caçador visível ao usuário. Só leitura. */
function honorOf() {
    const currency = worldCurrency();
    const byActor = game.actors
        .filter(
            (actor) =>
                actor.type === 'slayer' &&
                (game.user.isGM || actor.testUserPermission(game.user, 'OBSERVER'))
        )
        .map((actor) => ({
            name: actor.name,
            coins: Number(actor.system?.honorCoins) || 0,
            // Dinheiro da mesa, na moeda do mundo (só leitura, mesma visibilidade das Moedas de Honra).
            money: Number(actor.system?.money) || 0,
            symbol: currency.symbol,
        }));
    return {
        total: byActor.reduce((sum, actor) => sum + actor.coins, 0),
        byActor,
        currency,
        moneyTotal: byActor.reduce((sum, actor) => sum + actor.money, 0),
        trades: tradesOf(currency),
    };
}
/**
 * Registro de trocas (só leitura). O Mestre vê as últimas 20 do grupo; o jogador vê só as trocas em que enviou
 * ou em que uma das fichas dele participou (core/trade.mjs decide a visibilidade). O jogador também vê as próprias
 * trocas ainda pendentes de registro (flag do usuário), marcadas como aguardando o Mestre.
 */
function tradesOf(currency) {
    const ownedActorIds = game.actors
        .filter((actor) => actor.testUserPermission?.(game.user, 'OWNER'))
        .map((actor) => actor.id);
    const pending = game.user.isGM ? [] : ownPendingTrades();
    return displayTradeLog(readTradeLog(), pending, {
        isGM: game.user.isGM,
        userId: game.user.id,
        ownedActorIds,
    })
        .slice(0, 20)
        .map((entry) => {
            const amount =
                entry.kind === 'money'
                    ? moneyAmountText({
                          currency: entry.currency,
                          amount: entry.amount,
                          symbol: currency.symbol,
                          currencyName: currency.name,
                      })
                    : itemAmountText(entry.quantity, entry.label);
            const waiting = entry.pending ? ' (aguardando registro do Mestre)' : '';
            return {
                when: new Date(entry.ts).toLocaleString('pt-BR', {
                    day: '2-digit',
                    month: '2-digit',
                    hour: '2-digit',
                    minute: '2-digit',
                }),
                text: `${amount} · ${entry.from.name} → ${entry.to.name}${waiting}`,
            };
        });
}
/**
 * Credita um Caçador. Itens primeiro, e só se todas as fontes existirem: se algum item sumiu, o Caçador
 * não recebe nada (nem moedas), então o Mestre não precisa descontar a metade à mão.
 */
async function creditActor(actor, coins, items) {
    const docs = [];
    for (const item of items) {
        const source = await fromUuid(item.uuid);
        if (!source)
            throw new Error(
                `o item "${item.name}" não existe mais; nada foi creditado a este Caçador`
            );
        const data = source.toObject();
        for (const key of ['_id', 'folder', 'sort', 'ownership', '_stats']) delete data[key];
        if (data.system && 'quantity' in data.system) data.system.quantity = item.qty;
        docs.push(data);
    }
    if (docs.length) await actor.createEmbeddedDocuments('Item', docs);
    if (!coins) return;
    try {
        await actor.update({
            'system.honorCoins': (Number(actor.system.honorCoins) || 0) + coins,
        });
    } catch (error) {
        // Os itens já entraram: o Mestre precisa saber que só as moedas falharam, para não pagar duas vezes.
        const delivered = docs.length ? 'os itens já foram entregues' : 'nenhum item foi entregue';
        throw new Error(`as moedas não foram creditadas (${delivered}): ${error.message}`);
    }
}
/** Itens do mundo e dos compêndios para o seletor do Mestre (arrastar continua valendo). Limite para não travar. */
async function itemChoices() {
    const out = [];
    for (const item of game.items ?? [])
        out.push({
            uuid: item.uuid,
            label: `${item.name} (mundo)`,
        });
    for (const pack of game.packs?.filter((p) => p.documentName === 'Item') ?? []) {
        const index = await pack.getIndex();
        for (const entry of index)
            out.push({
                uuid: entry.uuid,
                label: `${entry.name} (${pack.metadata?.label ?? pack.collection})`,
            });
    }
    return out;
}
/** Atores do mundo para ligar a um dossiê (Oni ou NPC), ordenados pelo rótulo. */
const actorChoices = () =>
    game.actors
        .map((actor) => ({
            uuid: actor.uuid,
            label: `${actor.name} (${actor.type})`,
        }))
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));
/**
 * Seletor simples de documento, para quem não consegue arrastar (o diário ocupa a tela).
 * Devolve o documento escolhido, ou null se cancelado.
 */
async function pickDocument(app, { title, options, ok }) {
    // Dois botões (ok e Cancelar): o input de uma só ação deixava só o X para sair. Cancelar devolve false.
    const data = await whileEditing(app, () =>
        DialogV2.wait(
            nasDialog({
                window: {
                    title,
                },
                position: {
                    width: 520,
                },
                content:
                    '<div class="form-group"><label>Escolha</label><div class="form-fields"><select name="uuid">' +
                    options
                        .map(
                            (o) =>
                                `<option value="${escapeHtml(o.uuid)}">${escapeHtml(o.label)}</option>`
                        )
                        .join('') +
                    '</select></div></div>',
                buttons: [
                    {
                        action: 'ok',
                        label: ok?.label ?? 'Escolher',
                        icon: ok?.icon,
                        default: true,
                        callback: (event, button) => ({
                            uuid: button.form.elements.uuid.value,
                        }),
                    },
                    {
                        action: 'cancel',
                        label: 'Cancelar',
                        callback: () => false,
                    },
                ],
                rejectClose: false,
            })
        )
    );
    return data?.uuid ? fromUuid(data.uuid) : null;
}
/** Item como recompensa da missão: o mesmo caminho para o arraste e para o seletor. Missão paga não recebe. */
async function addRewardItemTo(missionId, doc) {
    if (paidMission(missionId)) {
        ui.notifications.warn('Esta missão já foi paga; não dá para acrescentar itens.');
        return false;
    }
    await patchById('missions', missionId, (m) => ({
        reward: {
            ...m.reward,
            items: [
                ...m.reward.items,
                {
                    uuid: doc.uuid,
                    name: doc.name,
                    img: doc.img,
                    qty: 1,
                },
            ],
        },
    }));
    return true;
}
/** Ficha ligada ao dossiê: o mesmo caminho para o arraste e para o seletor. */
const linkDossierActor = (dossierId, doc) =>
    patchById('bestiary', dossierId, () => ({
        actorUuid: doc.uuid,
    }));
/**
 * Pagamento do Fechamento. O payout é gravado na missão antes de creditar: se o Mestre clicar duas vezes,
 * ou outro Mestre pagar ao mesmo tempo, a segunda leitura vê o payout e não paga de novo.
 */
async function settleMission(app, missionId, status, values, candidates) {
    if (!game.user.isGM || settling.has(missionId)) return false;
    settling.add(missionId);
    try {
        const current = normalizeList('missions', read('missions')).find((m) => m.id === missionId);
        if (!current) return false;
        if (current.payout) {
            ui.notifications.warn('Esta missão já foi paga.');
            return false;
        }
        const plan = closingPlan(values, current, candidates, status);
        // Missão sem Caçador sobrevivente (TPK, por exemplo) também fecha: grava a situação com zero.
        if (!plan.survivors.length) {
            const sure = await whileEditing(app, () =>
                nasConfirm({
                    window: {
                        title: 'Sem sobreviventes',
                    },
                    content:
                        '<p>Nenhum Caçador foi marcado como sobrevivente. Fechar a missão <strong>sem pagar</strong>? ' +
                        'A situação fica gravada e nada é creditado. Se cancelar, o Fechamento preenchido se perde.</p>',
                })
            );
            if (!sure) return false;
        }
        const result = plan.survivors.length
            ? computeReward(plan.reward, plan.officialClass)
            : {
                  perSurvivor: 0,
                  breakdown: [],
              };
        const payout = buildPayout({
            plan,
            result,
            paidAt: new Date().toISOString(),
        });
        const closed = newRecord('missions', missionId, {
            ...current,
            status,
            officialClass: plan.officialClass,
            reward: plan.reward,
            payout,
        });
        app.stampId = missionId;
        let paid = false;
        await change(
            'missions',
            (list) => {
                const fresh = list.find((m) => m.id === missionId);
                if (!fresh || fresh.payout) return list;
                paid = true;
                return upsertRecord(list, closed);
            },
            {
                stamp: missionId,
            }
        );
        if (!paid) {
            app.stampId = null;
            ui.notifications.warn('Esta missão já foi paga.');
            return false;
        }
        const failed = [];
        for (const survivor of plan.survivors) {
            const actor = game.actors.get(survivor.actorId);
            const items =
                !plan.recipient || plan.recipient === survivor.actorId ? plan.reward.items : [];
            try {
                if (!actor) throw new Error(`Ator ${survivor.actorId} não encontrado`);
                await creditActor(actor, payout.perSurvivor, items);
            } catch (error) {
                failed.push(`${survivor.name}: ${error.message}`);
                reportError(error, {
                    app: 'JournalHud',
                    action: 'payMission',
                });
            }
        }
        await ChatMessage.create({
            speaker: {
                alias: 'Corpo de Exterminadores',
            },
            content: closingCardHtml({
                mission: closed,
                payout,
            }),
        });
        if (failed.length) {
            ui.notifications.error(
                `Pagamento incompleto para: ${failed.join(', ')}. O fechamento já está gravado; ajuste as moedas e os itens à mão.`
            );
        }
        return true;
    } finally {
        settling.delete(missionId);
    }
}
/** Preview ao vivo do Fechamento: relê o formulário a cada mudança e troca só o bloco de totais. */
function bindClosingPreview(args, mission, candidates, status) {
    const root = args
        .map((a) => (a instanceof HTMLElement ? a : a?.element))
        .find((el) => el instanceof HTMLElement);
    const form = root?.querySelector('form');
    const preview = root?.querySelector('.naj-close-preview');
    if (!form || !preview) return;
    const update = () => {
        const plan = closingPlan(
            Object.fromEntries(new FormData(form)),
            mission,
            candidates,
            status
        );
        preview.innerHTML = breakdownHtml(computeReward(plan.reward, plan.officialClass));
    };
    form.addEventListener('input', update);
    form.addEventListener('change', update);
    update();
}
const ACTIONS = {
    async select(event, target) {
        await saveNoteDraft(this); // rascunho de outra anotação não se perde ao trocar
        const { kind, id } = target.dataset;
        this.selected[kind ?? this.tab] = id;
        await this.render();
    },
    async selectLivroPage(event, target) {
        const key = target.dataset.key;
        if (!key) return;
        this.livroSelecionada = key;
        this.livroReset = true;
        // Lembrança da última página lida por usuário: flag do próprio User, sem bloquear a tela.
        game.user
            .setFlag(SYSTEM_ID, SYSTEM_BOOK_LAST_READ, key)
            .catch((error) => reportError(error, { app: 'JournalHud', action: 'livroUltimaLida' }));
        await this.render();
    },
    /** Abre ou fecha um capítulo sem redesenhar: o índice inteiro já está no DOM e a busca usa o mesmo atributo. */
    toggleLivroCapitulo(event, target) {
        const cap = target.closest('[data-livro-cap]');
        if (!cap) return;
        const aberto = cap.dataset.aberto !== 'true';
        cap.dataset.aberto = String(aberto);
        target.setAttribute('aria-expanded', String(aberto));
        const lista = cap.querySelector('[data-livro-lista]');
        if (lista) lista.hidden = !aberto;
        this.livroAbertos = [...this.element.querySelectorAll('[data-livro-cap][data-aberto="true"]')].map(
            (el) => el.dataset.key
        );
    },
    /** GM: mostra ou oculta um capítulo do Livro Base; no grupo Mestre, revela ou desrevela todas as páginas. */
    async livroCapitulo(event, target) {
        if (!game.user.isGM) return;
        const key = target.dataset.key ?? '';
        const visivel = target.dataset.to === 'visivel';
        if (key === MESTRE_GRUPO) {
            const ids = mestreCarregado()?.paginas.map((p) => p.id) ?? [];
            return livroRevelar(ids, visivel);
        }
        const cap = livroCatalogo?.capitulos.find((c) => chaveCapitulo(c.id) === key);
        if (!cap) return;
        return gravarLivro(
            definirCapitulo(readBookState(), {
                capituloId: cap.id,
                paginasIds: cap.paginas.map((p) => p.id),
                visivel,
            })
        );
    },
    /** GM: mostra ou oculta uma página do Livro Base, ou revela ou desrevela uma página do Mestre. */
    async livroPagina(event, target) {
        if (!game.user.isGM) return;
        const key = target.dataset.key ?? '';
        const visivel = target.dataset.to === 'visivel';
        const id = key.slice(4);
        const cap = capituloDaPagina(id);
        if (cap)
            return gravarLivro(
                definirPagina(readBookState(), {
                    capituloId: cap.id,
                    paginaId: id,
                    irmasIds: cap.paginas.map((p) => p.id),
                    visivel,
                })
            );
        return livroRevelar([id], visivel);
    },
    async mapFilter(event, target) {
        this.filter = target.dataset.filter;
        await this.render();
    },
    async selectPin(event, target) {
        this.selected.map = target.dataset.id;
        await this.render();
    },
    async addPin(event, target) {
        if (!game.user.isGM || !event.altKey) return;
        const box = target.getBoundingClientRect();
        if (!box.width || !box.height) return;
        const position = {
            x: (event.clientX - box.left) / box.width,
            y: (event.clientY - box.top) / box.height,
        };
        const data = await ask(
            this,
            'pins',
            {
                kind: 'pin',
            },
            'Novo ponto no mapa'
        );
        if (!data) return;
        const pin = newRecord('pins', foundry.utils.randomID(), {
            ...data,
            ...position,
        });
        this.selected.map = pin.id;
        await change('pins', (list) => upsertRecord(list, pin));
    },
    async editPin(event, target) {
        if (game.user.isGM) await editRecord(this, 'pins', target, 'Editar ponto');
    },
    async deletePin(event, target) {
        if (game.user.isGM) await deleteRecord(this, 'pins', target);
    },
    async setMapImage() {
        if (!game.user.isGM) return;
        this.picker = new foundry.applications.apps.FilePicker.implementation({
            type: 'image',
            current: read('mapImage'),
            callback: guard((path) => write('mapImage', path), {
                app: 'JournalHud',
                action: 'setMapImage',
            }),
        });
        await this.picker.browse();
    },
    async create(event, target) {
        const kind = kindOf(this, target);
        if (!game.user.isGM || !kind) return;
        const defaults =
            kind === 'bestiary'
                ? {
                      status: 'desconhecido',
                      factionId: '',
                  }
                : {
                      status: 'active',
                  };
        const data = await ask(this, kind, defaults, 'Novo registro');
        if (!data) return;
        const record = newRecord(kind, foundry.utils.randomID(), data);
        this.selected[kind] = record.id;
        await change(kind, (list) => upsertRecord(list, record));
    },
    async edit(event, target) {
        const kind = kindOf(this, target);
        if (game.user.isGM && kind) await editRecord(this, kind, target, 'Editar registro');
    },
    async delete(event, target) {
        const kind = kindOf(this, target);
        if (game.user.isGM && kind) await deleteRecord(this, kind, target);
    },
    async toggleVisible(event, target) {
        await patchRecord(this, target, (current) => ({
            visible: !current.visible,
        }));
    },
    /** Em andamento (reabrir). Concluída e Fracassada passam por closeMission, que abre o Fechamento. */
    async setStatus(event, target) {
        const { status } = target.dataset;
        if (status === 'active')
            await patchRecord(this, target, () => ({
                status,
            }));
    },
    /** Declara Concluída (done) ou Fracassada (failed). Missão já paga só reabre o Fechamento, sem pagar de novo. */
    async closeMission(event, target) {
        const status = target.dataset.status;
        if (!game.user.isGM || !['done', 'failed'].includes(status)) return;
        const { id, record: mission } = targetOf(this, target, 'missions');
        if (!mission) return;
        if (mission.payout) {
            // Já paga: só corrige a situação (ex.: reaberta e agora concluída de novo). Nunca credita de novo.
            if (mission.status !== status) {
                this.stampId = id;
                await change(
                    'missions',
                    (list) =>
                        list.map((m) =>
                            m.id === id
                                ? {
                                      ...m,
                                      status,
                                  }
                                : m
                        ),
                    {
                        stamp: id,
                    }
                );
            }
            await whileEditing(this, () =>
                DialogV2.wait(
                    nasDialog({
                        window: {
                            title: 'Fechamento da missão',
                        },
                        classes: ['naj-dialog'],
                        position: {
                            width: 720,
                        },
                        rejectClose: false,
                        content: closingCardHtml({
                            mission,
                            payout: mission.payout,
                        }),
                        buttons: [
                            {
                                action: 'ok',
                                label: 'Fechar',
                                default: true,
                            },
                        ],
                    })
                )
            );
            return;
        }
        const candidates = slayerCandidates();
        if (!candidates.length) {
            // Sem Caçador cadastrado: só a situação muda. Nada de payout, para a missão continuar pagável depois.
            const sure = await whileEditing(this, () =>
                nasConfirm({
                    window: {
                        title: 'Sem Caçadores',
                    },
                    content:
                        '<p>Nenhum Caçador está cadastrado para receber a recompensa. Marcar a missão como ' +
                        `<strong>${status === 'done' ? 'concluída' : 'fracassada'}</strong> sem pagar? ` +
                        'Nada é creditado, e a missão continua pagável depois.</p>',
                })
            );
            if (!sure) return;
            this.stampId = id;
            await change(
                'missions',
                (list) =>
                    list.map((m) =>
                        m.id === id
                            ? {
                                  ...m,
                                  status,
                              }
                            : m
                    ),
                {
                    stamp: id,
                }
            );
            return;
        }
        const result = await whileEditing(this, () =>
            DialogV2.wait(
                nasDialog({
                    window: {
                        title:
                            status === 'done' ? 'Concluir missão' : 'Registrar missão fracassada',
                    },
                    classes: ['naj-dialog'],
                    position: {
                        width: 760,
                    },
                    rejectClose: false,
                    content: closingFormHtml({
                        mission,
                        candidates,
                        status,
                    }),
                    render: (...args) => bindClosingPreview(args, mission, candidates, status),
                    buttons: [
                        {
                            action: 'pay',
                            label: status === 'done' ? 'Concluir e pagar' : 'Registrar e pagar',
                            icon: 'fa-solid fa-stamp',
                            default: true,
                            callback: (event, button) =>
                                Object.fromEntries(new FormData(button.form)),
                        },
                        {
                            action: 'cancel',
                            label: 'Cancelar',
                        },
                    ],
                })
            )
        );
        if (result && typeof result === 'object')
            await settleMission(this, id, status, result, candidates);
    },
    async setMissionImage(event, target) {
        const { id, record } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !record) return;
        this.picker = new foundry.applications.apps.FilePicker.implementation({
            type: 'image',
            current: record.image,
            callback: guard(
                (path) =>
                    patchById('missions', id, () => ({
                        image: path,
                    })),
                {
                    app: 'JournalHud',
                    action: 'setMissionImage',
                }
            ),
        });
        await this.picker.browse();
    },
    async addLink(event, target) {
        const { id, record } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !record) return;
        const data = await whileEditing(this, () =>
            DialogV2.input(
                nasDialog({
                    window: {
                        title: 'Adicionar link',
                    },
                    position: {
                        width: 460,
                    },
                    content:
                        '<div class="form-group"><label>Rótulo</label><div class="form-fields"><input type="text" name="label"></div></div>' +
                        '<div class="form-group"><label>Endereço (http ou https)</label><div class="form-fields"><input type="url" name="url" placeholder="https://"></div></div>',
                    ok: {
                        label: 'Adicionar',
                        icon: 'fa-solid fa-link',
                    },
                })
            )
        );
        if (!data) return;
        if (!isSafeUrl(data.url)) {
            ui.notifications.warn('Use um endereço que começa com http:// ou https://.');
            return;
        }
        await patchById('missions', id, (m) => ({
            links: [
                ...m.links,
                {
                    label: data.label,
                    url: data.url,
                },
            ],
        }));
    },
    async removeLink(event, target) {
        const { id } = targetOf(this, target, 'missions');
        const index = Number(target.dataset.index);
        await patchById('missions', id, (m) => ({
            links: m.links.filter((_, i) => i !== index),
        }));
    },
    async removeRewardItem(event, target) {
        const { id } = targetOf(this, target, 'missions');
        if (!game.user.isGM || paidMission(id)) return;
        const index = Number(target.dataset.index);
        await patchById('missions', id, (m) => ({
            reward: {
                ...m.reward,
                items: m.reward.items.filter((_, i) => i !== index),
            },
        }));
    },
    /** Alternativa ao arraste: o diário ocupa a tela, então o Mestre escolhe o Item numa lista. */
    async addRewardItem(event, target) {
        const { id } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !id || paidMission(id)) return;
        const options = await itemChoices();
        if (!options.length)
            return ui.notifications.warn('Nenhum Item no mundo nem nos compêndios.');
        const doc = await pickDocument(this, {
            title: 'Adicionar item à recompensa',
            options,
            ok: {
                label: 'Adicionar',
                icon: 'fa-solid fa-box-open',
            },
        });
        if (!doc) return;
        if (doc.documentName !== 'Item') return ui.notifications.warn('Item não encontrado.');
        await addRewardItemTo(id, doc);
    },
    /** Alternativa ao arraste de ficha: o Mestre escolhe o Ator da lista. */
    async linkActor(event, target) {
        const { id } = targetOf(this, target, 'bestiary');
        if (!game.user.isGM || !id) return;
        const options = actorChoices();
        if (!options.length) return ui.notifications.warn('Nenhum Ator no mundo para ligar.');
        const doc = await pickDocument(this, {
            title: 'Ligar ficha',
            options,
            ok: {
                label: 'Ligar',
                icon: 'fa-solid fa-link',
            },
        });
        if (!doc) return;
        if (doc.documentName !== 'Actor') return ui.notifications.warn('Ficha não encontrada.');
        await linkDossierActor(id, doc);
    },
    /** A ficha abre por cima do diário: o diário fecha antes (o estado do Mestre fica guardado). */
    async openActor(event, target) {
        const { record } = targetOf(this, target, 'bestiary');
        if (!record?.actorUuid) return;
        const doc = await fromUuid(record.actorUuid);
        if (!doc) return ui.notifications.warn('A ficha ligada não existe mais.');
        if (!game.user.isGM && !doc.testUserPermission(game.user, 'OBSERVER')) {
            return ui.notifications.warn('Você não tem acesso a esta ficha.');
        }
        await this.close();
        doc.sheet?.render({
            force: true,
        });
    },
    async unlinkActor(event, target) {
        const { id } = targetOf(this, target, 'bestiary');
        await patchById('bestiary', id, () => ({
            actorUuid: '',
        }));
    },
    /** Alterna a visibilidade individual de um campo do dossiê (Nome, Respiração, Patente, etc.) para jogadores. */
    async dossierFieldToggle(event, target) {
        if (!game.user.isGM) return;
        const id = target.dataset.id ?? this.selected.bestiary;
        const field = target.dataset.field;
        if (!id || !field) return;
        await change('bestiary', (list) => toggleDossierField(list, id, field));
    },
    /** Liberar ou trancar a Ascensão Nefilim para os jogadores. Avisa os clientes pelo journal-refresh. */
    async nefilimToggle() {
        if (!game.user.isGM) return;
        await write(NEFILIM_KEY, read(NEFILIM_KEY) !== true);
    },
    async factionCreate() {
        if (game.user.isGM) await createFaction(this);
    },
    /** Põe um personagem (Actor) na facção: seletor, porque o diário cobre o diretório. */
    async factionAddActor(event, target) {
        if (!game.user.isGM) return;
        const factionId = target.dataset.id ?? '';
        const options = actorChoices();
        if (!options.length)
            return ui.notifications.warn('Nenhum Ator no mundo para pôr na facção.');
        const doc = await pickDocument(this, {
            title: 'Pôr personagem na facção',
            options,
            ok: {
                label: 'Pôr na facção',
                icon: 'fa-solid fa-user-plus',
            },
        });
        if (!doc) return;
        if (doc.documentName !== 'Actor') return ui.notifications.warn('Ator não encontrado.');
        await addActorToFactionNow(this, factionId, doc);
    },
    /** Tira o dossiê da facção (vai para Sem facção). Não apaga o dossiê nem desliga a ficha. */
    async factionRemoveActor(event, target) {
        if (!game.user.isGM) return;
        const { id } = targetOf(this, target, 'bestiary');
        if (!id) return;
        await change('bestiary', (list) => removeFromFaction(list, id));
    },
    /** Lista de Atores em janela própria, por cima do diário: dá para arrastar um Ator até a facção. */
    async openActorDirectory() {
        if (!game.user.isGM) return;
        const popout = await ui.actors?.renderPopout?.();
        // Já aberto e "na frente" para o core, bringToFront não sobe o z-index e o diário reaberto fica por cima.
        // Tirar o activeWindow força o core a dar um z-index novo (e guardado na posição da janela).
        if (!popout?.bringToFront) return;
        if (ui.activeWindow === popout) ui.activeWindow = null;
        popout.bringToFront();
    },
    async factionEdit(event, target) {
        if (!game.user.isGM) return;
        const id = target.dataset.id;
        const current = factionsNow().find((f) => f.id === id);
        if (!current) return;
        const data = await ask(this, 'factions', current, 'Editar facção');
        if (!data) return;
        await change('factions', (list) => {
            const fresh = list.find((f) => f.id === id);
            return fresh
                ? upsertRecord(
                      list,
                      newRecord('factions', id, {
                          ...fresh,
                          ...data,
                          order: fresh.order,
                      })
                  )
                : list;
        });
    },
    async factionMove(event, target) {
        if (!game.user.isGM) return;
        await write('factions', moveFaction(factionsNow(), target.dataset.id, target.dataset.dir));
    },
    async factionToggle(event, target) {
        if (!game.user.isGM) return;
        const id = target.dataset.id;
        await change('factions', (list) =>
            list.map((f) =>
                f.id === id
                    ? {
                          ...f,
                          visible: !f.visible,
                      }
                    : f
            )
        );
    },
    /**
     * Apagar: a facção sai primeiro, depois os dossiês são religados a Sem facção. Dossiê nunca é apagado.
     * Se a segunda gravação falhar, o dossiê ainda guarda o id da facção sumida, e id desconhecido cai em
     * Sem facção: ele continua visível e nenhum dossiê some ou vaza.
     */
    async factionDelete(event, target) {
        if (!game.user.isGM) return;
        const id = target.dataset.id;
        const factions = factionsNow();
        const faction = factions.find((f) => f.id === id);
        if (!faction) return;
        const bestiary = normalizeList('bestiary', read('bestiary'));
        const plan = deleteFactionPlan(factions, bestiary, id);
        const text = plan.moved === 1 ? '1 dossiê vai' : `${plan.moved} dossiês vão`;
        const sure = await whileEditing(this, () =>
            nasConfirm({
                window: {
                    title: 'Apagar facção',
                },
                content:
                    `<p>Apagar <strong>${escapeHtml(faction.name)}</strong>? ${text} para <em>${SEM_FACCAO}</em>. ` +
                    'Os dossiês não são apagados.</p>',
            })
        );
        if (!sure) return;
        // Relê depois da confirmação: outro Mestre pode ter mexido em dossiês enquanto o aviso estava aberto.
        const latest = deleteFactionPlan(
            factionsNow(),
            normalizeList('bestiary', read('bestiary')),
            id
        );
        await write('factions', latest.factions);
        if (latest.moved) await write('bestiary', latest.bestiary);
    },
    /** Nova anotação: nasce vazia (na pasta clicada ou na raiz), abre no editor da página e foca o título. */
    async noteCreate(event, target) {
        await saveNoteDraft(this);
        const folder = normalizeNoteFolder(target?.dataset?.folder ?? '');
        const note = noteRecord(foundry.utils.randomID(), {
            title: '',
            text: '',
            folder,
        });
        this.selected.notes = note.id;
        this.focusNote = 'noteTitle';
        await changeNotes((list) => upsertRecord(list, note));
    },
    /** Nova pasta ou subpasta nas anotações pessoais. */
    async noteFolderCreate(event, target) {
        await saveNoteDraft(this);
        const parent = normalizeNoteFolder(target?.dataset?.parent ?? '');
        const title = parent ? `Nova subpasta em ${parent}` : 'Nova pasta de anotações';
        const name = await openDialog(this, () =>
            DialogV2.wait(
                nasDialog({
                    window: { title },
                    content: `<div class="nas-dialog"><label class="nas-dialog-field">Nome da pasta${parent ? ` (dentro de ${escapeHtml(parent)})` : ''}
                      <input type="text" name="folderName" placeholder="Ex.: Sessão 1 ou Pistas/Daejeon" maxlength="80" autofocus>
                    </label></div>`,
                    buttons: [
                        {
                            action: 'create',
                            label: 'Criar pasta',
                            default: true,
                            callback: (ev, btn) => btn.form.elements.folderName.value,
                        },
                        { action: 'cancel', label: 'Cancelar', callback: () => false },
                    ],
                    rejectClose: false,
                })
            )
        );
        if (!name || typeof name !== 'string') return;
        const clean = normalizeNoteFolder(parent ? `${parent}/${name}` : name);
        if (!clean) return;
        await writeNoteFolders([...readNoteFolders(), clean]);
    },
    /** Apaga uma pasta (e subpastas), movendo as anotações dela para a pasta pai ou raiz. */
    async noteFolderDelete(event, target) {
        await saveNoteDraft(this);
        const path = normalizeNoteFolder(target?.dataset?.folder ?? '');
        if (!path) return;
        const ok = await confirmDelete(this, `pasta "${path}" (as anotações serão mantidas)`);
        if (!ok) return;
        const parent = path.split('/').slice(0, -1).join('/');
        const prefix = `${path}/`;
        await changeNotes(
            (list) =>
                list.map((note) => {
                    const f = normalizeNoteFolder(note.folder);
                    if (f === path || f.startsWith(prefix)) {
                        return { ...note, folder: parent };
                    }
                    return note;
                }),
            { render: false }
        );
        const remaining = readNoteFolders().filter((f) => f !== path && !f.startsWith(prefix));
        await writeNoteFolders(remaining);
    },
    /** Exporta a anotação aberta como arquivo Markdown (.md). */
    async noteExport(event, target) {
        const editor = readNoteEditor(this.element);
        if (editor) this.noteDraft = editor;
        await saveNoteDraft(this);
        const id = target?.dataset?.id ?? this.contextFor().notes.selected?.id;
        const note = normalizeList('notes', readNotes()).find((n) => n.id === id);
        if (!note) return ui.notifications.warn('Nenhuma anotação selecionada para exportar.');
        const { filename, content } = exportNoteMarkdown(note);
        foundry.utils.saveDataToFile(content, 'text/markdown', filename);
    },
    /** Exporta todas as anotações pessoais agrupadas por pasta/subpasta em Markdown (.md). */
    async noteExportAll() {
        const editor = readNoteEditor(this.element);
        if (editor) this.noteDraft = editor;
        await saveNoteDraft(this);
        const notes = normalizeList('notes', readNotes());
        if (!notes.length) return ui.notifications.warn('Nenhuma anotação para exportar.');
        const { filename, content } = exportAllNotesMarkdown(notes, readNoteFolders());
        foundry.utils.saveDataToFile(content, 'text/markdown', filename);
    },
    /** Salvar explícito (o texto também salva ao sair do campo e ao fechar o diário). */
    async noteSave() {
        const editor = readNoteEditor(this.element);
        if (editor) this.noteDraft = editor;
        await saveNoteDraft(this);
        await this.render();
    },
    async noteDelete(event, target) {
        const id = target.dataset.id ?? this.contextFor().notes.selected?.id;
        const record = normalizeList('notes', readNotes()).find((note) => note.id === id);
        if (!record || !(await confirmDelete(this, record.title || 'Sem título'))) return;
        if (this.noteDraft?.id === id) this.noteDraft = null;
        await changeNotes((list) => removeRecord(list, id));
    },
    async bestiaryMode(event, target) {
        const mode = target?.dataset?.mode === 'graph' ? 'graph' : 'list';
        this.bestiaryGraphMode = mode === 'graph';
        await this.render();
    },
    async openErrorLog() {
        if (!game.user.isGM) return;
        await this.close(); // the sheet would open behind the journal
        game.nightAssassins?.errorLog?.open();
    },
};
/** Personagens do mundo (Actors do tipo slayer e oni): base do seletor do GM e do personagem atribuído ao jogador. */
const characterActors = () =>
    game.actors.filter((actor) => actor.type === 'slayer' || actor.type === 'oni');
/**
 * Entrada de personagemView lida do ator (só leitura). As Formas usam as mesmas linhas da ficha (Itens e catálogo),
 * então o texto completo aparece igual nos dois lugares.
 */
function personagemInputOf(actor) {
    const data = actor.system ?? {};
    const d = data.derived ?? {};
    const pdr = Number(data.resources?.pdr?.value) || 0;
    const formRows = groupTechniques(
        techniqueRows({
            items: actor.items?.contents ?? [],
            levels: breathingLevelsOf(d),
            catalogRows: catalogRowsOf(d, pdr, {
                sistema: data,
                rodada: game.combat?.started ? game.combat.round : 0,
            }),
            primaryKey: d.breathing?.key ?? '',
        })
    ).flatMap((group) => group.rows);
    return {
        name: actor.name,
        isOwner: actor.isOwner === true,
        isGM: game.user.isGM === true,
        level: data.level,
        patente: d.patente,
        stage: d.stage,
        originId: data.originId,
        giftId: data.gift,
        classId: data.classId,
        classRank: d.classRank,
        breathing: d.breathing
            ? {
                  name: d.breathing.name,
                  description: d.breathing.description ?? '',
              }
            : null,
        breathingLevel: d.breathingLevel,
        formRows,
        nichirin: data.nichirin ?? {
            metal: '',
            cor: '',
        },
        attributes: {
            int: d.attributes?.int,
            sab: d.attributes?.sab,
            fdv: d.attributes?.fdv,
            pdr,
        },
        marcosConcedidos:
            actor.getFlag?.(MARCOS_FLAG_SCOPE, MARCOS_FLAG_KEY) ??
            actor.flags?.[MARCOS_FLAG_SCOPE]?.[MARCOS_FLAG_KEY] ??
            [],
    };
}
/**
 * Entrada de oniPersonagemView lida do Oni (só leitura): marcos com o texto das funções (mesma regra da ficha antiga),
 * Origem (passiva e Habilidade 1), Especialização com os graus, Kekkijutsu (Itens) e o texto da Metamorfose.
 */
function oniInputOf(actor) {
    const data = actor.system ?? {};
    const level = Number(data.level) || 0;
    const entry = originEntry(data.originId);
    const origin = entry
        ? {
              name: entry.name,
              passiveName: entry.passive?.name ?? '',
              passiveHtml: effectHtml(entry.passive?.text ?? ''),
              abilityName: entry.ability?.name ?? '',
              abilityHtml: effectHtml(entry.ability?.text ?? ''),
              abilityAction: entry.ability?.action ?? '',
              abilityCost: originAbilityCost(entry),
          }
        : null;
    const grade = specializationGrades(data.specializationId, level);
    const specialization = grade
        ? {
              name: grade.name,
              function: grade.function,
              attributes: grade.attributes,
              grades: grade.grades.map((g) => ({
                  ...g,
                  html: effectHtml(g.text),
              })),
          }
        : null;
    const milestones = milestoneRows(level).map((m) => ({
        ...m,
        gains: m.gains.map((g) => specializationGain(g, m.level)),
        features: m.features.map((f) => {
            const shown = specializationMilestone(f, m.level);
            return {
                ...shown,
                html: effectHtml(shown.text),
            };
        }),
    }));
    const kekkijutsu = (actor.items?.contents ?? [])
        .filter((item) => item.type === 'kekkijutsu')
        .map((item) => ({
            name: item.name,
            html: effectHtml(
                item.system?.detail || item.system?.effect || item.system?.description || ''
            ),
        }));
    return {
        name: actor.name,
        level,
        origin,
        specialization,
        milestones,
        kekkijutsu,
        metamorphosisSections: ONI_CATALOG.metamorphosis.map((s) => ({
            ...s,
            html: effectHtml(s.text),
        })),
        marcosConcedidos:
            actor.getFlag?.(MARCOS_FLAG_SCOPE, MARCOS_FLAG_KEY) ??
            actor.flags?.[MARCOS_FLAG_SCOPE]?.[MARCOS_FLAG_KEY] ??
            [],
    };
}
/**
 * Contexto da aba Personagem. Jogador: só o Caçador atribuído ao próprio usuário (game.user.character); o seletor
 * do GM não existe para ele. GM: o Caçador escolhido, ou o próprio, ou o primeiro do mundo.
 */
function personagemContext(selectedId) {
    const actors = characterActors();
    const ownId = game.user.character?.id ?? '';
    const pickedId = pickPersonagemId({
        isGM: game.user.isGM,
        ownId,
        selectedId,
        slayerIds: actors.map((a) => a.id),
    });
    const actor = pickedId ? game.actors.get(pickedId) : null;
    const choices = game.user.isGM
        ? actors
              .map((a) => ({
                  id: a.id,
                  name: a.name,
                  selected: a.id === pickedId,
              }))
              .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
        : [];
    return {
        view: actor
            ? actor.type === 'oni'
                ? oniPersonagemView(oniInputOf(actor))
                : personagemView(personagemInputOf(actor))
            : {
                  created: false,
              },
        actors: choices,
        selectedId: pickedId ?? '',
    };
}
export class JournalHud extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: 'night-assassins-journal',
        classes: ['naj-window'], // .naj-app is the template root
        window: {
            frame: false,
            positioned: false,
        }, // full-screen overlay, sized in _onFirstRender
        actions: guardActions(ACTIONS, 'JournalHud'),
    };
    static PARTS = {
        journal: {
            template: `systems/${SYSTEM_ID}/templates/apps/journal-hud/journal-hud.hbs`,
            scrollable: [
                '.naj-body',
                '.naj-list',
                '.naj-groups',
                '.naj-rows',
                '.naj-map-side',
                '.naj-close',
                '.naj-personagem',
                '.naj-livro-nav',
                '.naj-livro-leitura',
            ],
        },
    };
    tab = TABS[0].id;
    /** Livro do Sistema (aba SISTEMA): página aberta, capítulos expandidos, busca e rolagem; só na instância. */
    livroSelecionada = '';
    livroAbertos = null;
    livroBusca = '';
    livroReset = false;
    livroScroll = null;
    selected = {};
    filter = 'all';
    editing = false;
    picker = null;
    stampId = null;
    /** Caçador escolhido pelo GM na aba Personagem (só na instância; nada é gravado). */
    personagemId = '';
    mapView = {
        z: 1,
        x: 0,
        y: 0,
        image: '',
    };
    /** Anotação sendo digitada e ainda não gravada: { id, title, text }. */
    noteDraft = null;
    /** Campo do editor que recebe o cursor no próximo render (nova anotação). */
    focusNote = null;
    /** Cursor do editor antes de um re-render (o core devolve o foco, não a posição). */
    noteCaret = null;
    scrollSnapshot = null;
    livroBook = null;
    dossierCanvas = null;
    bestiaryGraphMode = false;
    graphPan = { x: 0, y: 0, z: 1 };
    livroUi = { tocOpen: false, tocScroll: 0, spread: 0, fontSize: 15, searchQuery: '', openAtLastSpread: false };
    /** A frameless element has no core transition: waiting for one would stall the close. Grava o rascunho antes. */
    async close(options = {}) {
        this.livroBook?.destroy();
        this.livroBook = null;
        this.dossierCanvas?.destroy();
        this.dossierCanvas = null;
        this.stampId = null;
        // O rascunho já está em memória: grava em paralelo, sem segurar o fechamento.
        const saving = saveNoteDraft(this).catch((error) =>
            reportError(error, {
                app: 'JournalHud',
                action: 'saveNoteOnClose',
            })
        );
        const closed = super.close({
            animate: false,
            ...options,
        });
        await saving;
        return closed;
    }
    /**
     * Frameless apps get no z-index from core. The current window maximum puts the journal above what
     * is already open and below every dialog or picker opened afterwards.
     */
    async _onFirstRender(context, options) {
        await super._onFirstRender(context, options);
        Object.assign(this.element.style, {
            position: 'fixed',
            inset: '0',
            width: '100vw',
            height: '100vh',
            zIndex: String(ApplicationV2._maxZ ?? 100),
        });
        // Soltar: listeners nativos no elemento raiz, ligados uma vez. O ApplicationV2 base não liga dragDrop
        // sozinho, e religar a cada render duplicaria o drop (item de recompensa duplicado).
        this.element.addEventListener('dragover', (event) => {
            if (game.user.isGM && event.target.closest?.('[data-drop-zone]'))
                event.preventDefault();
        });
        this.element.addEventListener(
            'drop',
            guard((event) => this.#onDrop(event), {
                app: 'JournalHud',
                action: 'drop',
            })
        );
        // Busca do Livro do Sistema: filtra o índice no DOM, sem redesenhar a aba a cada tecla.
        this.element.addEventListener('input', (event) => {
            if (!event.target?.hasAttribute?.('data-livro-busca')) return;
            this.livroBusca = event.target.value;
            this.#aplicarBusca();
        });
        // Editor de anotação: delegação no elemento raiz, ligada uma vez (o conteúdo troca a cada render).
        this.element.addEventListener('input', (event) => {
            if (!NOTE_FIELDS[event.target?.name]) return;
            this.noteDraft = readNoteEditor(this.element); // objeto novo a cada tecla: saveNoteDraft compara por identidade
        });
        // Um único listener de change: o seletor de Caçador (aba Personagem, só o GM) ou a gravação de anotação.
        this.element.addEventListener(
            'change',
            guard((event) => this.#onChange(event), {
                app: 'JournalHud',
                action: 'noteSave',
            })
        );
    }
    /** Despacha o change: seletor de Caçador da aba Personagem troca o personagem exibido; o resto é anotação. */
    #onChange(event) {
        if (event.target?.name === 'personagemActor') {
            this.personagemId = event.target.value;
            return this.render();
        }
        return this.#onNoteChange(event);
    }
    /** Sair do campo grava sem redesenhar; trocar a pasta redesenha para mover na árvore. */
    async #onNoteChange(event) {
        if (!NOTE_FIELDS[event.target?.name]) return;
        const editor = readNoteEditor(this.element);
        if (!editor) return;
        this.noteDraft = editor;
        const movedFolder = event.target?.name === 'noteFolder';
        await saveNoteDraft(this, { render: movedFolder });
        if (movedFolder) return;
        const rows =
            this.element?.querySelectorAll?.('[data-action="select"][data-kind="notes"]') ?? [];
        const row = [...rows]
            .find((el) => el.dataset.id === editor.id)
            ?.querySelector('.naj-row-title');
        if (row) row.textContent = editor.title.trim() || 'Sem título';
    }
    /** Guarda o cursor do editor: um refresh pelo socket no meio da digitação não o manda para o começo. */
    async _preRender(context, options) {
        await super._preRender?.(context, options);
        if (this.element) {
            this.scrollSnapshot = {};
            for (const sel of ['.naj-list', '.naj-reader', '.naj-personagem', '.naj-map-side']) {
                const el = this.element.querySelector?.(sel);
                if (el && el.scrollTop > 0) this.scrollSnapshot[sel] = el.scrollTop;
            }
            const toc = this.element.querySelector?.('.nab-toc');
            if (toc) this.livroUi.tocScroll = toc.scrollTop;
        }
        const active = this.element?.ownerDocument?.activeElement;
        this.noteCaret =
            active && NOTE_FIELDS[active.name] && this.element.contains(active)
                ? {
                      name: active.name,
                      start: active.selectionStart,
                      end: active.selectionEnd,
                  }
                : null;
    }
    async _onRender(context, options) {
        await super._onRender(context, options);
        this.#bindMap();
        this.#renderLivroBody(context);
        this.#renderDossierCanvas(context);
        this.#renderNichirinPersonagem(context);
        if (this.element && this.scrollSnapshot) {
            for (const [sel, top] of Object.entries(this.scrollSnapshot)) {
                const el = this.element.querySelector?.(sel);
                if (el) el.scrollTop = top;
            }
            this.scrollSnapshot = null;
        }
        this.#restoreNoteFocus();
        this.stampId = null; // o carimbo vale só para o render que segue a transição
    }
    /** Livro do Sistema: monta o leitor de livro aberto (duas folhas + Sumário) com controles de visibilidade do GM. */
    #renderLivroBody(context) {
        this.livroBook?.destroy();
        this.livroBook = null;
        if (this.tab !== 'system') return;
        const mount = this.element?.querySelector?.('[data-livro-mount]');
        if (!mount) return;
        this.livroBook = new NABook(mount, context?.system?.livro, {
            isGM: Boolean(context?.isGM),
            showErrorLog: Boolean(context?.system?.showErrorLog),
            tocOpen: this.livroUi.tocOpen,
            tocScroll: this.livroUi.tocScroll,
            spread: this.livroUi.spread,
            openAtLastSpread: this.livroUi.openAtLastSpread,
            fontSize: this.livroUi.fontSize,
            searchQuery: this.livroUi.searchQuery,
            onStateChange: (st) => {
                this.livroUi = { ...this.livroUi, ...st, openAtLastSpread: false };
            },
            onSelectPage: async (key, { last = false } = {}) => {
                this.livroSelecionada = key;
                this.livroUi = { ...this.livroUi, tocOpen: false, spread: 0, openAtLastSpread: Boolean(last) };
                game.user
                    .setFlag(SYSTEM_ID, SYSTEM_BOOK_LAST_READ, key)
                    .catch((error) => reportError(error, { app: 'JournalHud', action: 'livroUltimaLida' }));
                await this.render();
            },
        });
        this.livroUi.openAtLastSpread = false;
    }
    /** Quadro de Conexões (Canvas e Nódulos) da aba ONIS E NPCS. */
    #renderDossierCanvas(context) {
        this.dossierCanvas?.destroy();
        this.dossierCanvas = null;
        if (this.tab !== 'bestiary' || !this.bestiaryGraphMode) return;
        const mount = this.element?.querySelector?.('[data-dossier-canvas]');
        if (!mount) return;
        const allDossiers = (context?.bestiary?.groups ?? []).flatMap((g) => g.items ?? []);
        const rawGraph = read('connections');
        const view = graphView(rawGraph, allDossiers, {
            isGM: Boolean(context?.isGM),
            factions: factionsNow(),
        });
        const saveGraph = async (next) => {
            await write('connections', next);
        };
        this.dossierCanvas = new DossierCanvas(mount, view, {
            isGM: Boolean(context?.isGM),
            pan: this.graphPan,
            onPanChange: (pan) => {
                this.graphPan = pan;
            },
            onOpenDossier: async (dossierId) => {
                this.selected.bestiary = dossierId;
                this.bestiaryGraphMode = false;
                await this.render();
            },
            onMoveNode: async (nodeId, x, y) => {
                if (!game.user.isGM) return;
                await saveGraph(moveGraphNode(read('connections'), nodeId, x, y));
            },
            onRemoveNode: async (nodeId) => {
                if (!game.user.isGM) return;
                await saveGraph(removeGraphNode(read('connections'), nodeId));
            },
            onAutoLayout: async () => {
                if (!game.user.isGM) return;
                await saveGraph(autoLayoutGraph(read('connections'), allDossiers));
            },
            onAddNode: async () => {
                if (!game.user.isGM || !view.unplaced.length) return;
                const opts = view.unplaced
                    .map((d) => `<option value="${escapeHtml(d.id)}">${escapeHtml(d.title)}</option>`)
                    .join('');
                const picked = await whileEditing(this, () =>
                    nasDialog({
                        window: { title: 'Adicionar dossiê ao quadro' },
                        content: `<form class="nas-dialog-form"><label>Dossiê<select name="dossierId">${opts}</select></label></form>`,
                        buttons: [
                            {
                                action: 'add',
                                label: 'Adicionar',
                                default: true,
                                callback: (_ev, _btn, dlg) => dlg.element.querySelector('[name="dossierId"]')?.value,
                            },
                            { action: 'cancel', label: 'Cancelar' },
                        ],
                    })
                );
                if (!picked || picked === 'cancel') return;
                await saveGraph(addGraphNode(read('connections'), picked, { id: `n_${foundry.utils.randomID()}` }));
            },
            onCreateEdge: async (from, to) => {
                if (!game.user.isGM) return;
                const colorOpts = EDGE_COLORS.map(
                    (c) => `<option value="${c.id}">${escapeHtml(c.label)}</option>`
                ).join('');
                const res = await whileEditing(this, () =>
                    nasDialog({
                        window: { title: 'Nova conexão entre nódulos' },
                        content:
                            `<form class="nas-dialog-form">` +
                            `<label>Relação / Rótulo<input type="text" name="label" placeholder="Ex.: Mestre, Rival, Aliado, Traiu..." maxlength="60"></label>` +
                            `<label>Cor da linha<select name="color">${colorOpts}</select></label>` +
                            `<label class="nas-check"><input type="checkbox" name="visible" checked> Visível para jogadores</label>` +
                            `</form>`,
                        buttons: [
                            {
                                action: 'save',
                                label: 'Conectar',
                                default: true,
                                callback: (_ev, _btn, dlg) => ({
                                    label: dlg.element.querySelector('[name="label"]')?.value ?? '',
                                    color: dlg.element.querySelector('[name="color"]')?.value ?? EDGE_COLORS[1].id,
                                    visible: Boolean(dlg.element.querySelector('[name="visible"]')?.checked),
                                }),
                            },
                            { action: 'cancel', label: 'Cancelar' },
                        ],
                    })
                );
                if (!res || res === 'cancel') return;
                await saveGraph(
                    addGraphEdge(read('connections'), {
                        id: `e_${foundry.utils.randomID()}`,
                        from,
                        to,
                        ...res,
                    })
                );
            },
            onEditEdge: async (edgeId) => {
                if (!game.user.isGM) return;
                const edge = normalizeGraph(read('connections')).edges.find((e) => e.id === edgeId);
                if (!edge) return;
                const colorOpts = EDGE_COLORS.map(
                    (c) =>
                        `<option value="${c.id}" ${c.id === edge.color ? 'selected' : ''}>${escapeHtml(c.label)}</option>`
                ).join('');
                const res = await whileEditing(this, () =>
                    nasDialog({
                        window: { title: 'Editar conexão' },
                        content:
                            `<form class="nas-dialog-form">` +
                            `<label>Relação / Rótulo<input type="text" name="label" value="${escapeHtml(edge.label)}" maxlength="60"></label>` +
                            `<label>Cor da linha<select name="color">${colorOpts}</select></label>` +
                            `<label class="nas-check"><input type="checkbox" name="visible" ${edge.visible ? 'checked' : ''}> Visível para jogadores</label>` +
                            `</form>`,
                        buttons: [
                            {
                                action: 'save',
                                label: 'Salvar',
                                default: true,
                                callback: (_ev, _btn, dlg) => ({
                                    op: 'save',
                                    label: dlg.element.querySelector('[name="label"]')?.value ?? '',
                                    color: dlg.element.querySelector('[name="color"]')?.value ?? edge.color,
                                    visible: Boolean(dlg.element.querySelector('[name="visible"]')?.checked),
                                }),
                            },
                            {
                                action: 'delete',
                                label: 'Apagar',
                                callback: () => ({ op: 'delete' }),
                            },
                            { action: 'cancel', label: 'Cancelar' },
                        ],
                    })
                );
                if (!res || res === 'cancel') return;
                if (res.op === 'delete') await saveGraph(removeGraphEdge(read('connections'), edgeId));
                else await saveGraph(updateGraphEdge(read('connections'), edgeId, res));
            },
        });
    }
    /** Busca no índice sem redesenhar: esconde páginas que não casam e abre os capítulos com resultado. */
    #aplicarBusca() {
        const termo = this.livroBusca ?? '';
        for (const cap of this.element?.querySelectorAll?.('[data-livro-cap]') ?? []) {
            let casou = 0;
            for (const linha of cap.querySelectorAll('[data-livro-page]')) {
                const ok = casaBusca(linha.dataset.title ?? '', termo);
                linha.hidden = !ok;
                if (ok) casou += 1;
            }
            const lista = cap.querySelector('[data-livro-lista]');
            if (lista) lista.hidden = termo ? casou === 0 : cap.dataset.aberto !== 'true';
            cap.hidden = Boolean(termo) && casou === 0;
        }
    }
    /** Estado que o contexto da aba SISTEMA recebe (catálogo, Mestre, ocultos, página e capítulos abertos). */
    #livroContexto() {
        return {
            catalogo: livroCatalogo ?? null,
            mestre: mestreCarregado(),
            state: readBookState(),
            selecionada: this.livroSelecionada ?? '',
            ultimaLida: game.user.getFlag(SYSTEM_ID, SYSTEM_BOOK_LAST_READ) ?? '',
            abertos: this.livroAbertos ?? null,
        };
    }
    /** Exibe na aba PERSONAGEM o metal e a cor da Nichirin do próprio Caçador (ou aviso se ainda não forjada). */
    #renderNichirinPersonagem(context) {
        if (this.tab !== 'personagem') return;
        const container = this.element?.querySelector?.('.naj-personagem');
        const view = context?.personagem?.view;
        if (!container || !view?.created || view.isOni) return;
        container.querySelector('.naj-personagem-nichirin')?.remove();
        const block = this.element.ownerDocument.createElement('section');
        block.className = 'naj-personagem-sec naj-personagem-nichirin';
        const n = view.nichirin;
        if (!n?.forjada) {
            block.innerHTML =
                `<h4>Nichirin</h4>` +
                `<p class="naj-muted">${escapeHtml(n?.vazio ?? 'Nichirin ainda não forjada')}</p>`;
        } else {
            const parts = ['<h4>Nichirin</h4>'];
            if (n.metal) {
                const html = foundry.utils.cleanHTML?.(n.metal.html) ?? n.metal.html;
                parts.push(
                    `<article class="naj-personagem-item"><strong>Metal · ${escapeHtml(n.metal.nome)}</strong><div class="naj-personagem-text">${html}</div></article>`
                );
            }
            if (n.cor) {
                const html = foundry.utils.cleanHTML?.(n.cor.html) ?? n.cor.html;
                parts.push(
                    `<article class="naj-personagem-item"><strong>Cor · ${escapeHtml(n.cor.nome)}</strong><div class="naj-personagem-text">${html}</div></article>`
                );
            }
            block.innerHTML = parts.join('');
        }
        const foot = container.querySelector('.naj-personagem-foot');
        if (foot) container.insertBefore(block, foot);
        else container.appendChild(block);
    }
    #restoreNoteFocus() {
        const { focusNote, noteCaret } = this;
        this.focusNote = null;
        this.noteCaret = null;
        const name = focusNote ?? noteCaret?.name;
        const field = name
            ? this.element?.querySelector?.(`[data-note-id] [name="${name}"]`)
            : null;
        if (!field) return;
        if (focusNote) {
            field.focus();
            const end = field.value.length;
            field.setSelectionRange?.(end, end);
        } else if (noteCaret.start != null) {
            if (field.ownerDocument?.activeElement !== field) field.focus();
            field.setSelectionRange?.(noteCaret.start, noteCaret.end ?? noteCaret.start);
        }
    }
    /**
     * Mestre solta um Item na missão (vira item da recompensa) ou um Actor no dossiê (vira ficha ligada).
     * Missão já paga não recebe item: o pagamento já foi gravado e creditado.
     */
    async #onDrop(event) {
        if (!game.user.isGM) return;
        const zone = event.target.closest?.('[data-drop-zone]');
        if (!zone) return;
        event.preventDefault();
        const data = foundry.applications.ux.TextEditor.getDragEventData(event);
        const id = zone.dataset.id;
        if (zone.dataset.dropZone === 'items' && data?.type === 'Item') {
            const doc = await fromUuid(data.uuid);
            if (doc?.documentName === 'Item') await addRewardItemTo(id, doc);
        } else if (zone.dataset.dropZone === 'actor' && data?.type === 'Actor') {
            const doc = await fromUuid(data.uuid);
            if (doc?.documentName === 'Actor') await linkDossierActor(id, doc);
        } else if (zone.dataset.dropZone === 'faction' && data?.type === 'Actor') {
            // Grupo virtual Sem facção tem id vazio: vale soltar nele também.
            const doc = await fromUuid(data.uuid);
            if (doc?.documentName === 'Actor') await addActorToFactionNow(this, id ?? '', doc);
        }
    }
    /** Wheel zoom and drag, rebound on every render because the part is replaced. */
    #bindMap() {
        const surface = this.element.querySelector('.naj-map-surface');
        const view = surface?.parentElement; // whatever the template calls the clipping wrapper
        const image = surface?.querySelector('.naj-map-img');
        if (!image) return;
        const src = image.getAttribute('src');
        if (this.mapView.image !== src)
            this.mapView = {
                z: 1,
                x: 0,
                y: 0,
                image: src,
            };
        Object.assign(view.style, {
            overflow: 'hidden',
            touchAction: 'none',
        });
        surface.style.transformOrigin = '0 0';
        // Measures what is on screen, so the transform is written before clamping.
        const move = (next) => {
            const state = Object.assign(this.mapView, next);
            const write_ = () => {
                surface.style.transform = `translate(${state.x}px, ${state.y}px) scale(${state.z})`;
            };
            write_();
            const outer = view.getBoundingClientRect();
            const inner = surface.getBoundingClientRect();
            if (inner.width && inner.height) {
                state.x = clampPan(
                    state.x,
                    inner.width,
                    outer.width,
                    inner.left - outer.left - state.x
                );
                state.y = clampPan(
                    state.y,
                    inner.height,
                    outer.height,
                    inner.top - outer.top - state.y
                );
            }
            write_();
        };
        view.addEventListener(
            'wheel',
            (event) => {
                event.preventDefault();
                const inner = surface.getBoundingClientRect();
                const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
                move(
                    zoomView(
                        this.mapView,
                        factor,
                        event.clientX - inner.left,
                        event.clientY - inner.top
                    )
                );
            },
            {
                passive: false,
            }
        );
        let drag = null;
        let dragged = false;
        view.addEventListener('pointerdown', (event) => {
            dragged = false;
            if (event.button !== 0) return;
            drag = {
                id: event.pointerId,
                x: event.clientX,
                y: event.clientY,
                from: {
                    ...this.mapView,
                },
            };
        });
        view.addEventListener('pointermove', (event) => {
            if (!drag || event.pointerId !== drag.id) return;
            if (!(event.buttons & 1)) return void (drag = null);
            const dx = event.clientX - drag.x;
            const dy = event.clientY - drag.y;
            if (!dragged) {
                if (Math.abs(dx) + Math.abs(dy) <= 3) return;
                dragged = true;
                view.setPointerCapture(event.pointerId); // only now: capturing on press would steal pin clicks
            }
            move({
                z: this.mapView.z,
                x: drag.from.x + dx,
                y: drag.from.y + dy,
            });
        });
        const end = () => {
            drag = null;
        };
        view.addEventListener('pointerup', end);
        view.addEventListener('pointercancel', end);
        // The click that ends a drag must not reach the pin or addPin actions.
        view.addEventListener(
            'click',
            (event) => {
                if (!dragged) return;
                dragged = false;
                event.stopPropagation();
                event.preventDefault();
            },
            {
                capture: true,
            }
        );
        const first = () => move({});
        if (image.complete) first();
        else
            image.addEventListener('load', first, {
                once: true,
            });
    }
    contextFor() {
        const data = Object.fromEntries(Object.keys(SETTINGS).map((key) => [key, read(key)]));
        // Enriquece dossiês ligados a fichas com dados ao vivo (Respiração/Kekkijutsu, Patente/Rank, Origem/Classe, retrato e notas).
        if (Array.isArray(data.bestiary)) {
            data.bestiary = data.bestiary.map((entry) => {
                if (!entry?.actorUuid) return entry;
                const actor =
                    (typeof fromUuidSync === 'function' ? fromUuidSync(entry.actorUuid) : null) ??
                    game.actors?.get?.(String(entry.actorUuid).split('.').pop());
                return actor?.documentName === 'Actor' || actor?.system
                    ? enrichDossierFromActor(entry, actor)
                    : entry;
            });
        }
        data.notes = withNoteDraft(readNotes(), this.noteDraft);
        data.noteFolders = readNoteFolders();
        const context = buildContext(data, this, {
            isGM: game.user.isGM,
            userName: game.user.name,
            honor: honorOf(),
            version: game.system?.version ?? '',
            nefilim: {
                catalog: nefilimCatalog ?? null,
                released: read(NEFILIM_KEY) === true,
            },
            personagem: personagemContext(this.personagemId),
            livro: this.#livroContexto(),
        });
        context.bestiaryGraphMode = Boolean(this.bestiaryGraphMode);
        // Segunda camada: o HTML do registro aberto (Crônica/Lore) passa também pelo cleanHTML do Foundry.
        for (const key of ENTRY_KINDS) {
            const selected = context[key].selected;
            if (selected?.html) {
                context[key] = {
                    ...context[key],
                    selected: {
                        ...selected,
                        html: foundry.utils.cleanHTML?.(selected.html) ?? selected.html,
                    },
                };
            }
        }
        return context;
    }
    async _prepareContext() {
        await Promise.all([loadNefilim(), loadMestre(), loadLivroSistema()]);
        return this.contextFor();
    }
    /** `tab` is a core action: ApplicationV2 routes it here instead of `actions`. */
    _onClickTab(event) {
        if (event.button !== 0) return;
        saveNoteDraft(this).catch((error) =>
            reportError(error, {
                app: 'JournalHud',
                action: 'saveNoteOnTab',
            })
        );
        const tab = event.target.closest('[data-tab]')?.dataset.tab;
        if (!TABS.some((entry) => entry.id === tab)) return;
        this.tab = tab;
        this.render();
    }
}
/** Semeia as facções padrão só quando a lista está vazia (idempotente). O guard já registra falhas. */
const seedFactionsIfEmpty = guard(() => change('factions', (list) => seedFactions(list)), {
    app: 'JournalHud',
    action: 'seedFactions',
});
/**
 * Abre o Diário J na aba pedida (ex.: 'notes' = Anotações). A ficha usa isto: as anotações do jogador vivem no Diário J,
 * não em um caderno da ficha. Não fecha o diário aberto (o botão só abre).
 * Para o Mestre, `personagemId` seleciona o ator exibido na aba Personagem antes de renderizar; jogadores ignoram esse parâmetro.
 */
export function abrirDiarioJ(aba = '', options = {}) {
    if (hud?.editing) return false;
    if (!hud) hud = new JournalHud();
    if (TABS.some((entry) => entry.id === aba)) hud.tab = aba;
    const { personagemId } = options ?? {};
    if (personagemId && game.user?.isGM) hud.personagemId = personagemId;
    if (hud.rendered) {
        hud.render();
        return true;
    }
    if (game.user.isGM && !read('factions').length) seedFactionsIfEmpty().catch(() => {});
    // Mestre: abrir o diário descarrega as trocas pendentes dos jogadores (como toggle).
    if (game.user.isGM) flushPendingTrades();
    hud.render({
        force: true,
    });
    return true;
}

function toggle() {
    if (hud?.editing) return false;
    if (hud?.rendered) hud.close();
    else {
        if (game.user.isGM && !read('factions').length) seedFactionsIfEmpty().catch(() => {});
        // Mestre: abrir o diário descarrega as trocas pendentes dos jogadores; o registro redesenha ao gravar.
        if (game.user.isGM) flushPendingTrades();
        (hud ??= new JournalHud()).render({
            force: true,
        });
    }
    return true;
}
/** Core Esc skips frameless apps. Not consumed when closed, or while a dialog or file picker owns it. */
function onEscape() {
    if (!hud?.rendered || hud.editing || hud.picker?.rendered) return false;
    hud.close();
    return true;
}
export function registerJournalHud() {
    useFoundryMarkdown();
    // Livro do Sistema: setting de mundo (settings.mjs) muda em todos os clientes; o J redesenha e avisa os jogadores.
    Hooks.on('nasSystemBookChanged', guard(livroAlterado, { app: 'JournalHud', action: 'livroAlterado' }));
    // Troca de moeda do mundo (settings.mjs): o Diário J redesenha se estiver aberto.
    Hooks.on('nasCurrencyChanged', refresh);
    // Registro de trocas (settings.mjs: onChange de tradeLog): o Diário J redesenha no cliente de todos.
    Hooks.on('nasTradeChanged', refresh);
    for (const [key, type] of Object.entries(SETTINGS)) {
        game.settings.register(SYSTEM_ID, `journal.${key}`, {
            scope: 'world',
            config: false,
            type,
            default: type === String ? '' : [],
        });
    }
    game.settings.register(SYSTEM_ID, `journal.${NEFILIM_KEY}`, {
        scope: 'world',
        config: false,
        type: Boolean,
        default: false,
    });
    game.keybindings.register(SYSTEM_ID, 'openJournal', {
        name: 'Abrir diário',
        editable: [
            {
                key: 'KeyJ',
            },
        ],
        onDown: guard(toggle, {
            app: 'JournalHud',
            action: 'openJournal',
        }),
    });
    game.keybindings.register(SYSTEM_ID, 'closeJournal', {
        name: 'Fechar diário',
        uneditable: [
            {
                key: 'Escape',
            },
        ],
        precedence: CONST.KEYBINDING_PRECEDENCE.PRIORITY,
        onDown: guard(onEscape, {
            app: 'JournalHud',
            action: 'closeJournal',
        }),
    });
    // A second listener on the system channel: the error log keeps its own and ignores this type.
    Hooks.once(
        'ready',
        guard(
            () => {
                livroVisto = readBookState();
                game.socket.on(
                    CHANNEL,
                    guard(
                        (data) => {
                            if (data?.type !== REFRESH) return;
                            // O carimbo é de quem declarou: aqui só marca a missão para o render seguinte deste cliente.
                            if (data.stamp && hud?.rendered) hud.stampId = data.stamp;
                            refresh();
                        },
                        {
                            app: 'JournalHud',
                            action: 'socket',
                        }
                    )
                );
            },
            {
                app: 'hook:ready',
            }
        )
    );
}
