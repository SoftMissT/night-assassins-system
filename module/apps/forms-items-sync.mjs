/**
 * Adaptador Foundry das Formas como Itens (fase 3). A regra (quais Itens entram, identidade, liberação e decisão de
 * drop) está em module/core/forms-items-sync.mjs e é testada no Node. Aqui ficam a leitura do compêndio (em cache),
 * a escrita no ator e a fila por ator, para dois updates seguidos não criarem o mesmo Item duas vezes.
 */
import {
    FLAG_SCOPE,
    REMOVED_CATALOG_FLAG,
    REMOVED_FORMS_FLAG,
    breathingLevelsOf,
    dropDecision,
    formItemIdentity,
    planBreathingSync,
} from '../core/forms-items-sync.mjs';
import { allowedInPatch, catalogExecIdOf, catalogIdSubstituido } from '../core/breathing.mjs';
import { FORM_TYPE, ITEM_TYPES } from '../core/forms-item.mjs';
import { breathingIconPath } from '../core/breathing-icons.mjs';
import { SYSTEM_ID } from './rolls.mjs';
/** Documentos do compêndio `formas` como objetos (um por Forma, Combinação ou Passiva). Cache da sessão. */
let packCache = null;
async function packSources() {
    if (packCache) return packCache;
    const pack = game.packs.get(`${SYSTEM_ID}.formas`);
    if (!pack) return [];
    const docs = await pack.getDocuments();
    const sources = docs.filter((d) => ITEM_TYPES.includes(d.type)).map((d) => d.toObject());
    // Pacote vazio (ainda não carregado) não fica em cache: a próxima chamada tenta de novo.
    if (sources.length) packCache = sources;
    return sources;
}
/** Itens de técnica do ator, no formato que a regra lê. */
function techniquesOf(actor) {
    return actor.items
        .filter((i) => ITEM_TYPES.includes(i.type))
        .map((i) => ({
            type: i.type,
            name: i.name,
            system: i.system,
        }));
}
/** Cópia de um pacote pronta para criar no ator: sem `_id` (o Foundry gera outro) e com o ícone da Respiração. */
function creationData(source) {
    const { _id, ...data } = source;
    return {
        ...data,
        img: breathingIconPath(data.system?.breathing),
    };
}
async function syncActor(actor) {
    if (actor?.type !== 'slayer' || !actor.isOwner) return [];
    const levels = breathingLevelsOf(actor.system.derived);
    if (!Object.keys(levels).length) return [];
    const sources = await packSources();
    const toCreate = planBreathingSync({
        sources,
        levels,
        existing: techniquesOf(actor),
        patch: allowedInPatch,
        removed: actor.getFlag(FLAG_SCOPE, REMOVED_FORMS_FLAG) ?? [],
    });
    if (!toCreate.length) return [];
    return actor.createEmbeddedDocuments('Item', toCreate.map(creationData));
}
/** Uma operação por ator de cada vez: a próxima espera a anterior terminar e relê os Itens do ator. */
const queues = new Map();

function enqueue(actor, task) {
    const key = actor.uuid;
    const run = (queues.get(key) ?? Promise.resolve()).catch(() => {}).then(task);
    queues.set(key, run);
    return run.finally(() => {
        if (queues.get(key) === run) queues.delete(key);
    });
}
/**
 * Libera no ator as Formas e Passivas das Respirações da ficha que já estão no nível (idempotente).
 * Chamado quando muda Respiração, Respiração secundária ou nível.
 */
export function syncTypedForms(actor) {
    return enqueue(actor, () => syncActor(actor));
}
/**
 * Arrastar uma Forma, Combinação ou Passiva do compêndio para a ficha. Só entra se a Respiração for a principal ou a
 * secundária, e não entra duplicata. Recusa e duplicata viram aviso; nada é criado nesses casos.
 */
export function dropTypedForm(actor, source) {
    return enqueue(actor, async () => {
        const levels = breathingLevelsOf(actor.system.derived);
        const decision = dropDecision(
            {
                type: source.type,
                name: source.name,
                system: source.system,
            },
            {
                levels,
                existing: techniquesOf(actor),
                patch: allowedInPatch,
            }
        );
        if (!decision.ok) {
            if (decision.reason === 'duplicata')
                ui.notifications.info(`${source.name} já está na ficha.`);
            else if (decision.reason === 'patch') {
                ui.notifications.warn(
                    `${source.name} é de uma Respiração fora do patch atual: não entra na ficha.`
                );
            } else if (decision.reason === 'breathing') {
                ui.notifications.warn(
                    `${source.name} é de outra Respiração (${decision.breathing || 'sem chave'}): só entra a principal ou a secundária.`
                );
            } else
                ui.notifications.warn(
                    'Só Formas, Combinações e Passivas de Respiração entram na ficha.'
                );
            return null;
        }
        const [created] = await actor.createEmbeddedDocuments('Item', [
            creationData(source.toObject()),
        ]);
        await clearRemovedForm(actor, source);
        ui.notifications.info(`${source.name} entrou na ficha de ${actor.name}.`);
        return created ?? null;
    });
}
function catalogIdsForForm(item) {
    if (item?.type !== FORM_TYPE) return [];
    const sys = item.system ?? {};
    return [catalogExecIdOf(sys), catalogIdSubstituido(sys)].filter(Boolean);
}
async function updateFlagList(actor, key, entries, add) {
    if (!entries.length) return;
    const prev = actor.getFlag(FLAG_SCOPE, key) ?? [];
    const target = new Set(entries);
    const next = add
        ? [...new Set([...prev, ...entries])]
        : prev.filter((entry) => !target.has(entry));
    if (next.length !== prev.length) await actor.setFlag(FLAG_SCOPE, key, next);
}
async function setRemovedFormState(actor, item, removed) {
    if (actor?.type !== 'slayer' || !ITEM_TYPES.includes(item?.type)) return;
    const id = formItemIdentity(item.type, item.system, item.name);
    await updateFlagList(actor, REMOVED_FORMS_FLAG, [id], removed);
    await updateFlagList(actor, REMOVED_CATALOG_FLAG, catalogIdsForForm(item), removed);
}
/** Registra uma Forma/Combinação/Passiva removida manualmente para que a sincronização não a recrie. */
export function recordRemovedForm(actor, item) {
    return setRemovedFormState(actor, item, true);
}
/** Limpa o bloqueio de remoção quando o jogador arrasta a Forma de volta para a ficha. */
export function clearRemovedForm(actor, item) {
    return setRemovedFormState(actor, item, false);
}
/** Backfill no carregamento: Caçadores que já têm Respiração ganham as Formas liberadas (só o GM ativo roda). */
export async function backfillTypedForms() {
    for (const actor of game.actors) {
        if (actor.type !== 'slayer' || !actor.isOwner) continue;
        try {
            await syncTypedForms(actor);
        } catch (error) {
            console.error(`[night-assassins] backfill de Formas falhou para ${actor.name}`, error);
        }
    }
}
/** Limpa o cache do compêndio (teste e recarga de pacote). */
export function resetPackCache() {
    packCache = null;
}
