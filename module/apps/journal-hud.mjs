// Diário J: janela sem moldura, settings de mundo, Fechamento e pagamento de missão, facções, teclas J/Esc e
// refresh por socket.
import { computeReward } from '../core/mission-rewards.mjs';
import {
    SEM_FACCAO, TABS, addActorToFaction, breakdownHtml, buildContext, buildPayout, clampPan, closingCardHtml,
    closingFormHtml, closingPlan, deleteFactionPlan, escapeHtml, formHtml, formRecord, isSafeUrl, moveFaction,
    newRecord, normalizeList, normalizeNefilim, removeFromFaction, removeRecord, seedFactions, sortFactions, upsertRecord,
    withNoteDraft, zoomView
} from '../core/journal-data.mjs';
import { guard, guardActions, reportError } from './error-log.mjs';
import { SYSTEM_ID } from './rolls.mjs';

const { ApplicationV2, HandlebarsApplicationMixin, DialogV2 } = foundry.applications.api;

const CHANNEL = 'system.night-assassins';
const REFRESH = 'journal-refresh';
const NOTES_FLAG = 'journalNotes';
const RECORD_KINDS = ['missions', 'chronicle', 'lore', 'bestiary'];
const SETTINGS = { missions: Array, pins: Array, chronicle: Array, lore: Array, bestiary: Array, factions: Array, mapImage: String };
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
        nefilimCatalog = data ? { ...data, html: foundry.utils.cleanHTML?.(data.html) ?? data.html } : null;
    } catch (error) {
        reportError(error, { app: 'JournalHud', action: 'loadNefilim' });
        nefilimCatalog = null;
    }
    return nefilimCatalog;
}
const NEW_FACTION = '__new__';

let hud = null;
export const getJournalHud = () => hud;

/** Missões com pagamento em andamento, por id: a segunda chamada no mesmo cliente não paga de novo. */
const settling = new Set();

const read = (key) => game.settings.get(SYSTEM_ID, `journal.${key}`);
const readNotes = () => game.user.getFlag(SYSTEM_ID, NOTES_FLAG) ?? [];
const refresh = () => (hud?.rendered ? hud.render() : undefined);

/**
 * World data: GM only. The socket does not echo to the sender, so render locally too.
 * `extra` vai no aviso do socket: `{ stamp: missionId }` faz o carimbo aparecer nos outros clientes.
 * Sem extra, o payload é o de sempre.
 */
async function write(key, value, extra = {}) {
    if (!game.user.isGM) return;
    await game.settings.set(SYSTEM_ID, `journal.${key}`, value);
    game.socket.emit(CHANNEL, { type: REFRESH, ...extra });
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
        return current ? upsertRecord(list, newRecord(kind, id, { ...current, ...patch(current) })) : list;
    });
}

/** Runs a dialog while keeping J and Esc away from the journal underneath. */
async function whileEditing(app, task) {
    if (app.editing) return null; // DialogV2 is not modal: one at a time
    app.editing = true;
    try {
        return await task();
    } finally {
        app.editing = false;
    }
}

const factionsNow = () => normalizeList('factions', read('factions'));

/** Missão já paga (payout gravado), lida do mundo agora: vale para o Mestre que clica depois de outro. */
const paidMission = (id) => Boolean(normalizeList('missions', read('missions')).find((m) => m.id === id)?.payout);

/** Opções do select de facção no dossiê: Sem facção, cada facção do Mestre e o atalho de criar uma. */
const factionChoices = () => Object.fromEntries([
    ['', SEM_FACCAO],
    ...sortFactions(factionsNow()).map((f) => [f.id, f.name]),
    [NEW_FACTION, '+ Nova facção…']
]);

/** Cria uma facção pelo mesmo formulário das outras e devolve o registro gravado (ou null se cancelado). */
async function createFaction(app) {
    const data = await ask(app, 'factions', { visible: true, color: FACTION_COLOR }, 'Nova facção');
    if (!data) return null;
    let created = null;
    await change('factions', (list) => {
        const order = Math.max(-1, ...list.map((f) => f.order)) + 1;
        created = newRecord('factions', foundry.utils.randomID(), { ...data, order });
        return upsertRecord(list, created);
    });
    return created;
}

/** Formulário de registro. No dossiê, "Nova facção" cria a facção antes de voltar ao dossiê. */
async function ask(app, kind, record, title) {
    const data = await whileEditing(app, () => DialogV2.input({
        window: { title },
        position: { width: 480 },
        content: formHtml(kind, formRecord(kind, record), kind === 'bestiary' ? { factionId: factionChoices() } : {}),
        ok: { label: 'Salvar', icon: 'fa-solid fa-floppy-disk' }
    }));
    if (data && kind === 'bestiary' && data.factionId === NEW_FACTION) {
        const created = await createFaction(app);
        data.factionId = created?.id ?? record.factionId ?? '';
    }
    return data;
}

const confirmDelete = (app, name) => whileEditing(app, () => DialogV2.confirm({
    window: { title: 'Excluir' },
    content: `<p>Excluir <strong>${escapeHtml(name)}</strong>? Não há como desfazer.</p>`
}));

/** Kind, id and current record an action refers to: the button's data, else what is open. */
function targetOf(app, target, kind) {
    const list = normalizeList(kind, read(kind));
    const context = app.contextFor();
    const open = kind === 'pins' ? context.map.selectedPin : context[kind]?.selected;
    const id = target.dataset.id ?? open?.id;
    return { id, record: list.find((item) => item.id === id) };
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
        return current ? upsertRecord(list, newRecord(kind, id, { ...current, ...data })) : list;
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

const noteRecord = (id, data) => newRecord('notes', id, { ...data, updated: new Date().toISOString() });

/** Campos do editor de anotação na própria página (sem diálogo). */
const NOTE_FIELDS = { noteTitle: 'title', noteText: 'text' };

/** Lê o editor da anotação aberta: { id, title, text }, ou null se a aba não está nas anotações. */
function readNoteEditor(root) {
    const editor = root?.querySelector?.('[data-note-id]');
    if (!editor) return null;
    return {
        id: editor.dataset.noteId,
        title: editor.querySelector('[name="noteTitle"]')?.value ?? '',
        text: editor.querySelector('[name="noteText"]')?.value ?? ''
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
    if (record && (record.title !== draft.title || record.text !== draft.text)) {
        await changeNotes((list) => upsertRecord(list, noteRecord(draft.id, draft)), { render });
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
const slayerCandidates = () => game.actors
    .filter((actor) => actor.type === 'slayer')
    .map((actor) => ({ id: actor.id, name: actor.name, owned: Boolean(actor.hasPlayerOwner) }));

/** Moedas de Honra: total e por Caçador visível ao usuário. Só leitura. */
function honorOf() {
    const byActor = game.actors
        .filter((actor) => actor.type === 'slayer' && (game.user.isGM || actor.testUserPermission(game.user, 'OBSERVER')))
        .map((actor) => ({ name: actor.name, coins: Number(actor.system?.honorCoins) || 0 }));
    return { total: byActor.reduce((sum, actor) => sum + actor.coins, 0), byActor };
}

/**
 * Credita um Caçador. Itens primeiro, e só se todas as fontes existirem: se algum item sumiu, o Caçador
 * não recebe nada (nem moedas), então o Mestre não precisa descontar a metade à mão.
 */
async function creditActor(actor, coins, items) {
    const docs = [];
    for (const item of items) {
        const source = await fromUuid(item.uuid);
        if (!source) throw new Error(`o item "${item.name}" não existe mais; nada foi creditado a este Caçador`);
        const data = source.toObject();
        for (const key of ['_id', 'folder', 'sort', 'ownership', '_stats']) delete data[key];
        if (data.system && 'quantity' in data.system) data.system.quantity = item.qty;
        docs.push(data);
    }
    if (docs.length) await actor.createEmbeddedDocuments('Item', docs);
    if (!coins) return;
    try {
        await actor.update({ 'system.honorCoins': (Number(actor.system.honorCoins) || 0) + coins });
    } catch (error) {
        // Os itens já entraram: o Mestre precisa saber que só as moedas falharam, para não pagar duas vezes.
        const delivered = docs.length ? 'os itens já foram entregues' : 'nenhum item foi entregue';
        throw new Error(`as moedas não foram creditadas (${delivered}): ${error.message}`);
    }
}

/** Itens do mundo e dos compêndios para o seletor do Mestre (arrastar continua valendo). Limite para não travar. */
async function itemChoices() {
    const out = [];
    for (const item of game.items ?? []) out.push({ uuid: item.uuid, label: `${item.name} (mundo)` });
    for (const pack of game.packs?.filter((p) => p.documentName === 'Item') ?? []) {
        const index = await pack.getIndex();
        for (const entry of index) out.push({ uuid: entry.uuid, label: `${entry.name} (${pack.metadata?.label ?? pack.collection})` });
    }
    return out;
}

/** Atores do mundo para ligar a um dossiê (Oni ou NPC), ordenados pelo rótulo. */
const actorChoices = () => game.actors
    .map((actor) => ({ uuid: actor.uuid, label: `${actor.name} (${actor.type})` }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

/**
 * Seletor simples de documento, para quem não consegue arrastar (o diário ocupa a tela).
 * Devolve o documento escolhido, ou null se cancelado.
 */
async function pickDocument(app, { title, options, ok }) {
    const data = await whileEditing(app, () => DialogV2.input({
        window: { title },
        position: { width: 520 },
        content: '<div class="form-group"><label>Escolha</label><div class="form-fields"><select name="uuid">'
            + options.map((o) => `<option value="${escapeHtml(o.uuid)}">${escapeHtml(o.label)}</option>`).join('')
            + '</select></div></div>',
        ok
    }));
    return data?.uuid ? fromUuid(data.uuid) : null;
}

/** Item como recompensa da missão: o mesmo caminho para o arraste e para o seletor. Missão paga não recebe. */
async function addRewardItemTo(missionId, doc) {
    if (paidMission(missionId)) {
        ui.notifications.warn('Esta missão já foi paga; não dá para acrescentar itens.');
        return false;
    }
    await patchById('missions', missionId, (m) => ({
        reward: { ...m.reward, items: [...m.reward.items, { uuid: doc.uuid, name: doc.name, img: doc.img, qty: 1 }] }
    }));
    return true;
}

/** Ficha ligada ao dossiê: o mesmo caminho para o arraste e para o seletor. */
const linkDossierActor = (dossierId, doc) => patchById('bestiary', dossierId, () => ({ actorUuid: doc.uuid }));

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
            const sure = await whileEditing(app, () => DialogV2.confirm({
                window: { title: 'Sem sobreviventes' },
                content: '<p>Nenhum Caçador foi marcado como sobrevivente. Fechar a missão <strong>sem pagar</strong>? '
                    + 'A situação fica gravada e nada é creditado. Se cancelar, o Fechamento preenchido se perde.</p>'
            }));
            if (!sure) return false;
        }
        const result = plan.survivors.length ? computeReward(plan.reward, plan.officialClass) : { perSurvivor: 0, breakdown: [] };
        const payout = buildPayout({ plan, result, paidAt: new Date().toISOString() });
        const closed = newRecord('missions', missionId, {
            ...current, status, officialClass: plan.officialClass, reward: plan.reward, payout
        });
        app.stampId = missionId;
        let paid = false;
        await change('missions', (list) => {
            const fresh = list.find((m) => m.id === missionId);
            if (!fresh || fresh.payout) return list;
            paid = true;
            return upsertRecord(list, closed);
        }, { stamp: missionId });
        if (!paid) {
            app.stampId = null;
            ui.notifications.warn('Esta missão já foi paga.');
            return false;
        }
        const failed = [];
        for (const survivor of plan.survivors) {
            const actor = game.actors.get(survivor.actorId);
            const items = !plan.recipient || plan.recipient === survivor.actorId ? plan.reward.items : [];
            try {
                if (!actor) throw new Error(`Ator ${survivor.actorId} não encontrado`);
                await creditActor(actor, payout.perSurvivor, items);
            } catch (error) {
                failed.push(`${survivor.name}: ${error.message}`);
                reportError(error, { app: 'JournalHud', action: 'payMission' });
            }
        }
        await ChatMessage.create({
            speaker: { alias: 'Corpo de Exterminadores' },
            content: closingCardHtml({ mission: closed, payout })
        });
        if (failed.length) {
            ui.notifications.error(`Pagamento incompleto para: ${failed.join(', ')}. O fechamento já está gravado; ajuste as moedas e os itens à mão.`);
        }
        return true;
    } finally {
        settling.delete(missionId);
    }
}

/** Preview ao vivo do Fechamento: relê o formulário a cada mudança e troca só o bloco de totais. */
function bindClosingPreview(args, mission, candidates, status) {
    const root = args.map((a) => (a instanceof HTMLElement ? a : a?.element)).find((el) => el instanceof HTMLElement);
    const form = root?.querySelector('form');
    const preview = root?.querySelector('.naj-close-preview');
    if (!form || !preview) return;
    const update = () => {
        const plan = closingPlan(Object.fromEntries(new FormData(form)), mission, candidates, status);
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
        const position = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
        const data = await ask(this, 'pins', { kind: 'pin' }, 'Novo ponto no mapa');
        if (!data) return;
        const pin = newRecord('pins', foundry.utils.randomID(), { ...data, ...position });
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
            callback: guard((path) => write('mapImage', path), { app: 'JournalHud', action: 'setMapImage' })
        });
        await this.picker.browse();
    },
    async create(event, target) {
        const kind = kindOf(this, target);
        if (!game.user.isGM || !kind) return;
        const defaults = kind === 'bestiary' ? { status: 'desconhecido', factionId: '' } : { status: 'active' };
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
        await patchRecord(this, target, (current) => ({ visible: !current.visible }));
    },
    /** Em andamento (reabrir). Concluída e Fracassada passam por closeMission, que abre o Fechamento. */
    async setStatus(event, target) {
        const { status } = target.dataset;
        if (status === 'active') await patchRecord(this, target, () => ({ status }));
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
                await change('missions', (list) => list.map((m) => (m.id === id ? { ...m, status } : m)), { stamp: id });
            }
            await whileEditing(this, () => DialogV2.wait({
                window: { title: 'Fechamento da missão' },
                classes: ['naj-dialog'],
                position: { width: 720 },
                rejectClose: false,
                content: closingCardHtml({ mission, payout: mission.payout }),
                buttons: [{ action: 'ok', label: 'Fechar', default: true }]
            }));
            return;
        }
        const candidates = slayerCandidates();
        if (!candidates.length) {
            // Sem Caçador cadastrado: só a situação muda. Nada de payout, para a missão continuar pagável depois.
            const sure = await whileEditing(this, () => DialogV2.confirm({
                window: { title: 'Sem Caçadores' },
                content: '<p>Nenhum Caçador está cadastrado para receber a recompensa. Marcar a missão como '
                    + `<strong>${status === 'done' ? 'concluída' : 'fracassada'}</strong> sem pagar? `
                    + 'Nada é creditado, e a missão continua pagável depois.</p>'
            }));
            if (!sure) return;
            this.stampId = id;
            await change('missions', (list) => list.map((m) => (m.id === id ? { ...m, status } : m)), { stamp: id });
            return;
        }
        const result = await whileEditing(this, () => DialogV2.wait({
            window: { title: status === 'done' ? 'Concluir missão' : 'Registrar missão fracassada' },
            classes: ['naj-dialog'],
            position: { width: 760 },
            rejectClose: false,
            content: closingFormHtml({ mission, candidates, status }),
            render: (...args) => bindClosingPreview(args, mission, candidates, status),
            buttons: [
                {
                    action: 'pay',
                    label: status === 'done' ? 'Concluir e pagar' : 'Registrar e pagar',
                    icon: 'fa-solid fa-stamp',
                    default: true,
                    callback: (event, button) => Object.fromEntries(new FormData(button.form))
                },
                { action: 'cancel', label: 'Cancelar' }
            ]
        }));
        if (result && typeof result === 'object') await settleMission(this, id, status, result, candidates);
    },
    async setMissionImage(event, target) {
        const { id, record } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !record) return;
        this.picker = new foundry.applications.apps.FilePicker.implementation({
            type: 'image',
            current: record.image,
            callback: guard((path) => patchById('missions', id, () => ({ image: path })), { app: 'JournalHud', action: 'setMissionImage' })
        });
        await this.picker.browse();
    },
    async addLink(event, target) {
        const { id, record } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !record) return;
        const data = await whileEditing(this, () => DialogV2.input({
            window: { title: 'Adicionar link' },
            position: { width: 460 },
            content: '<div class="form-group"><label>Rótulo</label><div class="form-fields"><input type="text" name="label"></div></div>'
                + '<div class="form-group"><label>Endereço (http ou https)</label><div class="form-fields"><input type="url" name="url" placeholder="https://"></div></div>',
            ok: { label: 'Adicionar', icon: 'fa-solid fa-link' }
        }));
        if (!data) return;
        if (!isSafeUrl(data.url)) {
            ui.notifications.warn('Use um endereço que começa com http:// ou https://.');
            return;
        }
        await patchById('missions', id, (m) => ({ links: [...m.links, { label: data.label, url: data.url }] }));
    },
    async removeLink(event, target) {
        const { id } = targetOf(this, target, 'missions');
        const index = Number(target.dataset.index);
        await patchById('missions', id, (m) => ({ links: m.links.filter((_, i) => i !== index) }));
    },
    async removeRewardItem(event, target) {
        const { id } = targetOf(this, target, 'missions');
        if (!game.user.isGM || paidMission(id)) return;
        const index = Number(target.dataset.index);
        await patchById('missions', id, (m) => ({ reward: { ...m.reward, items: m.reward.items.filter((_, i) => i !== index) } }));
    },
    /** Alternativa ao arraste: o diário ocupa a tela, então o Mestre escolhe o Item numa lista. */
    async addRewardItem(event, target) {
        const { id } = targetOf(this, target, 'missions');
        if (!game.user.isGM || !id || paidMission(id)) return;
        const options = await itemChoices();
        if (!options.length) return ui.notifications.warn('Nenhum Item no mundo nem nos compêndios.');
        const doc = await pickDocument(this, {
            title: 'Adicionar item à recompensa', options, ok: { label: 'Adicionar', icon: 'fa-solid fa-box-open' }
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
        const doc = await pickDocument(this, { title: 'Ligar ficha', options, ok: { label: 'Ligar', icon: 'fa-solid fa-link' } });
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
        doc.sheet?.render({ force: true });
    },
    async unlinkActor(event, target) {
        const { id } = targetOf(this, target, 'bestiary');
        await patchById('bestiary', id, () => ({ actorUuid: '' }));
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
        if (!options.length) return ui.notifications.warn('Nenhum Ator no mundo para pôr na facção.');
        const doc = await pickDocument(this, {
            title: 'Pôr personagem na facção', options, ok: { label: 'Pôr na facção', icon: 'fa-solid fa-user-plus' }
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
            return fresh ? upsertRecord(list, newRecord('factions', id, { ...fresh, ...data, order: fresh.order })) : list;
        });
    },
    async factionMove(event, target) {
        if (!game.user.isGM) return;
        await write('factions', moveFaction(factionsNow(), target.dataset.id, target.dataset.dir));
    },
    async factionToggle(event, target) {
        if (!game.user.isGM) return;
        const id = target.dataset.id;
        await change('factions', (list) => list.map((f) => (f.id === id ? { ...f, visible: !f.visible } : f)));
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
        const sure = await whileEditing(this, () => DialogV2.confirm({
            window: { title: 'Apagar facção' },
            content: `<p>Apagar <strong>${escapeHtml(faction.name)}</strong>? ${text} para <em>${SEM_FACCAO}</em>. `
                + 'Os dossiês não são apagados.</p>'
        }));
        if (!sure) return;
        // Relê depois da confirmação: outro Mestre pode ter mexido em dossiês enquanto o aviso estava aberto.
        const latest = deleteFactionPlan(factionsNow(), normalizeList('bestiary', read('bestiary')), id);
        await write('factions', latest.factions);
        if (latest.moved) await write('bestiary', latest.bestiary);
    },
    /** Nova anotação: nasce vazia, abre no editor da página e o cursor vai para o título. Sem diálogo. */
    async noteCreate() {
        await saveNoteDraft(this);
        const note = noteRecord(foundry.utils.randomID(), { title: '', text: '' });
        this.selected.notes = note.id;
        this.focusNote = 'noteTitle';
        await changeNotes((list) => upsertRecord(list, note));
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
    async openErrorLog() {
        if (!game.user.isGM) return;
        await this.close(); // the sheet would open behind the journal
        game.nightAssassins?.errorLog?.open();
    }
};

export class JournalHud extends HandlebarsApplicationMixin(ApplicationV2) {
    static DEFAULT_OPTIONS = {
        id: 'night-assassins-journal',
        classes: ['naj-window'], // .naj-app is the template root
        window: { frame: false, positioned: false }, // full-screen overlay, sized in _onFirstRender
        actions: guardActions(ACTIONS, 'JournalHud')
    };

    static PARTS = {
        journal: { template: `systems/${SYSTEM_ID}/templates/apps/journal-hud/journal-hud.hbs`,
            scrollable: ['.naj-body', '.naj-list', '.naj-groups', '.naj-rows', '.naj-map-side', '.naj-close'] }
    };

    tab = TABS[0].id;
    selected = {};
    filter = 'all';
    editing = false;
    picker = null;
    stampId = null;
    mapView = { z: 1, x: 0, y: 0, image: '' };
    /** Anotação sendo digitada e ainda não gravada: { id, title, text }. */
    noteDraft = null;
    /** Campo do editor que recebe o cursor no próximo render (nova anotação). */
    focusNote = null;
    /** Cursor do editor antes de um re-render (o core devolve o foco, não a posição). */
    noteCaret = null;

    /** A frameless element has no core transition: waiting for one would stall the close. Grava o rascunho antes. */
    async close(options = {}) {
        this.stampId = null;
        // O rascunho já está em memória: grava em paralelo, sem segurar o fechamento.
        const saving = saveNoteDraft(this).catch((error) => reportError(error, { app: 'JournalHud', action: 'saveNoteOnClose' }));
        const closed = super.close({ animate: false, ...options });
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
            position: 'fixed', inset: '0', width: '100vw', height: '100vh',
            zIndex: String(ApplicationV2._maxZ ?? 100)
        });
        // Soltar: listeners nativos no elemento raiz, ligados uma vez. O ApplicationV2 base não liga dragDrop
        // sozinho, e religar a cada render duplicaria o drop (item de recompensa duplicado).
        this.element.addEventListener('dragover', (event) => {
            if (game.user.isGM && event.target.closest?.('[data-drop-zone]')) event.preventDefault();
        });
        this.element.addEventListener('drop', guard((event) => this.#onDrop(event), { app: 'JournalHud', action: 'drop' }));
        // Editor de anotação: delegação no elemento raiz, ligada uma vez (o conteúdo troca a cada render).
        this.element.addEventListener('input', (event) => {
            if (!NOTE_FIELDS[event.target?.name]) return;
            this.noteDraft = readNoteEditor(this.element); // objeto novo a cada tecla: saveNoteDraft compara por identidade
        });
        this.element.addEventListener('change', guard((event) => this.#onNoteChange(event), { app: 'JournalHud', action: 'noteSave' }));
    }

    /** Sair do campo grava sem redesenhar; o título da linha na lista é trocado direto. */
    async #onNoteChange(event) {
        if (!NOTE_FIELDS[event.target?.name]) return;
        const editor = readNoteEditor(this.element);
        if (!editor) return;
        this.noteDraft = editor;
        await saveNoteDraft(this);
        const rows = this.element?.querySelectorAll?.('[data-action="select"][data-kind="notes"]') ?? [];
        const row = [...rows].find((el) => el.dataset.id === editor.id)?.querySelector('.naj-row-title');
        if (row) row.textContent = editor.title.trim() || 'Sem título';
    }

    /** Guarda o cursor do editor: um refresh pelo socket no meio da digitação não o manda para o começo. */
    async _preRender(context, options) {
        await super._preRender?.(context, options);
        const active = this.element?.ownerDocument?.activeElement;
        this.noteCaret = active && NOTE_FIELDS[active.name] && this.element.contains(active)
            ? { name: active.name, start: active.selectionStart, end: active.selectionEnd }
            : null;
    }

    async _onRender(context, options) {
        await super._onRender(context, options);
        this.#bindMap();
        this.#restoreNoteFocus();
        this.stampId = null; // o carimbo vale só para o render que segue a transição
    }

    #restoreNoteFocus() {
        const { focusNote, noteCaret } = this;
        this.focusNote = null;
        this.noteCaret = null;
        const name = focusNote ?? noteCaret?.name;
        const field = name ? this.element?.querySelector?.(`[data-note-id] [name="${name}"]`) : null;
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
        if (this.mapView.image !== src) this.mapView = { z: 1, x: 0, y: 0, image: src };
        Object.assign(view.style, { overflow: 'hidden', touchAction: 'none' });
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
                state.x = clampPan(state.x, inner.width, outer.width, inner.left - outer.left - state.x);
                state.y = clampPan(state.y, inner.height, outer.height, inner.top - outer.top - state.y);
            }
            write_();
        };

        view.addEventListener('wheel', (event) => {
            event.preventDefault();
            const inner = surface.getBoundingClientRect();
            const factor = event.deltaY < 0 ? 1.15 : 1 / 1.15;
            move(zoomView(this.mapView, factor, event.clientX - inner.left, event.clientY - inner.top));
        }, { passive: false });

        let drag = null;
        let dragged = false;
        view.addEventListener('pointerdown', (event) => {
            dragged = false;
            if (event.button !== 0) return;
            drag = { id: event.pointerId, x: event.clientX, y: event.clientY, from: { ...this.mapView } };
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
            move({ z: this.mapView.z, x: drag.from.x + dx, y: drag.from.y + dy });
        });
        const end = () => { drag = null; };
        view.addEventListener('pointerup', end);
        view.addEventListener('pointercancel', end);
        // The click that ends a drag must not reach the pin or addPin actions.
        view.addEventListener('click', (event) => {
            if (!dragged) return;
            dragged = false;
            event.stopPropagation();
            event.preventDefault();
        }, { capture: true });

        const first = () => move({});
        if (image.complete) first();
        else image.addEventListener('load', first, { once: true });
    }

    contextFor() {
        const data = Object.fromEntries(Object.keys(SETTINGS).map((key) => [key, read(key)]));
        data.notes = withNoteDraft(readNotes(), this.noteDraft);
        return buildContext(data, this, {
            isGM: game.user.isGM,
            userName: game.user.name,
            honor: honorOf(),
            version: game.system?.version ?? '',
            nefilim: { catalog: nefilimCatalog ?? null, released: read(NEFILIM_KEY) === true }
        });
    }

    async _prepareContext() {
        await loadNefilim();
        return this.contextFor();
    }

    /** `tab` is a core action: ApplicationV2 routes it here instead of `actions`. */
    _onClickTab(event) {
        if (event.button !== 0) return;
        saveNoteDraft(this).catch((error) => reportError(error, { app: 'JournalHud', action: 'saveNoteOnTab' }));
        const tab = event.target.closest('[data-tab]')?.dataset.tab;
        if (!TABS.some((entry) => entry.id === tab)) return;
        this.tab = tab;
        this.render();
    }
}

/** Semeia as facções padrão só quando a lista está vazia (idempotente). O guard já registra falhas. */
const seedFactionsIfEmpty = guard(
    () => change('factions', (list) => seedFactions(list)),
    { app: 'JournalHud', action: 'seedFactions' }
);

function toggle() {
    if (hud?.editing) return false;
    if (hud?.rendered) hud.close();
    else {
        if (game.user.isGM && !read('factions').length) seedFactionsIfEmpty().catch(() => {});
        (hud ??= new JournalHud()).render({ force: true });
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
    for (const [key, type] of Object.entries(SETTINGS)) {
        game.settings.register(SYSTEM_ID, `journal.${key}`, {
            scope: 'world',
            config: false,
            type,
            default: type === String ? '' : []
        });
    }
    game.settings.register(SYSTEM_ID, `journal.${NEFILIM_KEY}`, {
        scope: 'world',
        config: false,
        type: Boolean,
        default: false
    });
    game.keybindings.register(SYSTEM_ID, 'openJournal', {
        name: 'Abrir diário',
        editable: [{ key: 'KeyJ' }],
        onDown: guard(toggle, { app: 'JournalHud', action: 'openJournal' })
    });
    game.keybindings.register(SYSTEM_ID, 'closeJournal', {
        name: 'Fechar diário',
        uneditable: [{ key: 'Escape' }],
        precedence: CONST.KEYBINDING_PRECEDENCE.PRIORITY,
        onDown: guard(onEscape, { app: 'JournalHud', action: 'closeJournal' })
    });
    // A second listener on the system channel: the error log keeps its own and ignores this type.
    Hooks.once('ready', guard(() => {
        game.socket.on(CHANNEL, guard((data) => {
            if (data?.type !== REFRESH) return;
            // O carimbo é de quem declarou: aqui só marca a missão para o render seguinte deste cliente.
            if (data.stamp && hud?.rendered) hud.stampId = data.stamp;
            refresh();
        }, { app: 'JournalHud', action: 'socket' }));
    }, { app: 'hook:ready' }));
}
