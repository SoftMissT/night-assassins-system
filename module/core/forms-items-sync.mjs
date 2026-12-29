/**
 * Formas como Itens no ator (fase 3): regras puras, sem Foundry (roda no Node).
 *
 * - Liberação: Forma pelo `requiredBreathingLevel`; passiva com a Respiração (o contrato não tem nível de passiva);
 *   combo quando todos os passos (`steps[].form`, por `itemKey` ou `groupKey`) estão liberados. Qualquer tipo exige
 *   nível de Respiração >= 1 na Respiração a que pertence.
 * - Identidade (dedupe): Forma por `itemKey` (fallback `catalogId`, depois nome); passiva e combo por Respiração,
 *   ordem e nome. Duas Respirações podem ter "Regras Gerais" com o mesmo nome; por isso a Respiração entra na chave.
 * - Ação do Item: `maneuver` (com acentos do contrato) vira o formato do catálogo que `actionsToSpend` lê.
 * - Migração do Kekkijutsu: array `system.kekkijutsu` do Oni vira um Item por entrada, com a origem gravada na flag.
 */
import { FORM_TYPE, COMBO_TYPE, PASSIVE_TYPE, ITEM_TYPES } from './forms-item.mjs';
/** Escopo das flags do sistema (`flags.night-assassins`). Igual a SYSTEM_ID em module/apps/rolls.mjs. */
export const FLAG_SCOPE = 'night-assassins';
export const REMOVED_FORMS_FLAG = 'removedForms';
export const REMOVED_CATALOG_FLAG = 'removedCatalogForms';
export const KEKKIJUTSU_TYPE = 'kekkijutsu';
/** Ícone do Kekkijutsu: o do núcleo do Foundry (`assets/` não vai para a instância de teste). */
export const KEKKIJUTSU_IMG = 'icons/svg/blood.svg';
const semAcento = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
/** Chaves de ação do ator (`system.actions`, module/data/slayer.mjs). Fora delas ('sequencia', 'passiva') nada é gasto. */
const ACTOR_ACTION_KEYS = new Set([
    'movimento',
    'ataque',
    'especial',
    'unica',
    'completa',
    'reacao',
]);
/** Ação do Item (`maneuver`, com acentos) no formato `{ label, mode, keys }` que `actionsToSpend` lê. */
export function itemActionSpec(maneuver) {
    const label = String(maneuver?.label ?? '').trim();
    const mode = maneuver?.mode === 'or' || maneuver?.mode === 'and' ? maneuver.mode : 'one';
    const keys = (maneuver?.keys ?? []).map(semAcento).filter((k) => ACTOR_ACTION_KEYS.has(k));
    return {
        label,
        mode,
        keys,
    };
}
/** Nível de Respiração exigido pelo Item. Só Forma tem o campo; passiva e combo não têm nível próprio. */
export function requiredLevelOf(item) {
    if (item?.type !== FORM_TYPE) return 1;
    return Math.max(1, Number(item.system?.requiredBreathingLevel) || 1);
}
/** Chave de identidade de um Item de Forma no ator (dedupe). `name` entra só quando nada mais identifica. */
export function formItemIdentity(type, system = {}, name = '') {
    const breathing = String(system.breathing ?? '');
    if (type === FORM_TYPE) {
        return [type, breathing, String(system.itemKey || system.catalogId || name).trim()].join(
            '|'
        );
    }
    return [type, breathing, Number(system.order) || 0, String(name).trim()].join('|');
}
/**
 * Índice das Formas do pacote por `itemKey` e `groupKey`, com o nível exigido de cada uma (a combo consulta aqui).
 * Variações de um mesmo grupo entram todas: o menor nível do grupo vale para o passo que cita o grupo.
 */
export function buildFormsIndex(sources = []) {
    const index = new Map();
    const add = (key, level) => {
        if (!key) return;
        index.set(key, [...(index.get(key) ?? []), level]);
    };
    for (const src of sources) {
        if (src?.type !== FORM_TYPE) continue;
        const level = requiredLevelOf(src);
        add(src.system?.itemKey, level);
        add(src.system?.groupKey, level);
    }
    return index;
}
/** Nível exigido de uma combo: o maior entre os passos que o pacote conhece. Passo desconhecido não trava. */
function comboRequirement(system, formsIndex) {
    let required = 1;
    for (const step of system?.steps ?? []) {
        const levels = formsIndex.get(step?.form);
        if (levels?.length) required = Math.max(required, Math.min(...levels));
    }
    return required;
}
/**
 * Liberação de um Item do pacote para o ator. `levels` mapeia a chave da Respiração (principal ou secundária) para o
 * nível atual dela; Respiração fora do mapa não libera nada.
 */
export function isUnlocked(source, levels = {}, formsIndex = new Map()) {
    const key = source?.system?.breathing;
    if (!Object.hasOwn(levels, key)) return false;
    const level = Number(levels[key]) || 0;
    if (level < 1) return false;
    if (source.type === COMBO_TYPE) return comboRequirement(source.system, formsIndex) <= level;
    if (source.type === PASSIVE_TYPE) return true;
    return requiredLevelOf(source) <= level;
}
/**
 * Plano da sincronização: quais Itens do pacote entram no ator agora. Idempotente: Item já presente (mesma
 * identidade) não entra de novo, e a mesma identidade repetida no pacote entra uma vez só.
 * `sources`: objetos `{ type, name, system }` do pacote. `existing`: Itens do ator com o mesmo formato.
 */
export function planBreathingSync({
    sources = [],
    levels = {},
    existing = [],
    patch = null,
    removed = [],
} = {}) {
    const have = new Set(
        existing.map((item) => formItemIdentity(item.type, item.system, item.name))
    );
    const skip = new Set(removed);
    const formsIndex = buildFormsIndex(sources);
    const toCreate = [];
    for (const src of sources) {
        if (!ITEM_TYPES.includes(src?.type)) continue;
        // `patch(chave)`: Respiração que o patch atual não libera não entra por sincronização (Itens já na ficha ficam).
        if (patch && !patch(src.system?.breathing)) continue;
        if (!isUnlocked(src, levels, formsIndex)) continue;
        const id = formItemIdentity(src.type, src.system, src.name);
        if (have.has(id) || skip.has(id)) continue;
        have.add(id);
        toCreate.push(src);
    }
    return toCreate;
}
/**
 * Decisão para arrastar um Item de Forma para a ficha. `levels` tem só a Respiração principal e a secundária.
 * Motivo `breathing`: Respiração que o personagem não tem (aviso e recusa). Motivo `duplicata`: já está na ficha.
 */
export function dropDecision(source, { levels = {}, existing = [], patch = null } = {}) {
    if (!ITEM_TYPES.includes(source?.type))
        return {
            ok: false,
            reason: 'tipo',
        };
    const breathing = source.system?.breathing;
    if (!Object.hasOwn(levels, breathing))
        return {
            ok: false,
            reason: 'breathing',
            breathing: breathing ?? '',
        };
    // Motivo `patch`: Respiração da ficha que o patch atual não libera (escolha nova, então recusa o arraste).
    if (patch && !patch(breathing))
        return {
            ok: false,
            reason: 'patch',
            breathing: breathing ?? '',
        };
    const id = formItemIdentity(source.type, source.system, source.name);
    const duplicate = existing.some(
        (item) => formItemIdentity(item.type, item.system, item.name) === id
    );
    if (duplicate)
        return {
            ok: false,
            reason: 'duplicata',
        };
    return {
        ok: true,
    };
}
/** Campos de uma entrada do array antigo que definem a arte. A origem vem daqui, não da posição no array. */
const KEK_FIELDS = ['name', 'rank', 'cost', 'action', 'damage', 'effect'];
/** Hash FNV-1a de 32 bits em hex: estável entre sessões, sem dependência. */
function hashText(text) {
    let h = 0x811c9dc5;
    for (let i = 0; i < text.length; i++) {
        h ^= text.charCodeAt(i);
        h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, '0');
}
/**
 * Origens das entradas do array antigo do Oni: hash do conteúdo e, para entradas idênticas, o número da ocorrência.
 * Assim a origem sobrevive a reordenação e a remoção de outra arte, e duas artes iguais não se confundem.
 * Entrada que não é objeto recebe origem `invalido`, mas não gera Item (ver kekkijutsuMigrationPlan).
 */
export function kekkijutsuOrigins(list = []) {
    const seen = new Map();
    return (Array.isArray(list) ? list : []).map((entry) => {
        if (!entry || typeof entry !== 'object') return 'invalido';
        const canon = JSON.stringify(KEK_FIELDS.map((k) => String(entry[k] ?? '')));
        const base = hashText(canon);
        const n = seen.get(base) ?? 0;
        seen.set(base, n + 1);
        return `${base}#${n}`;
    });
}
/** Dados de um Item `kekkijutsu` a partir de uma entrada do array antigo. O texto inteiro vai para `detail`. */
export function kekkijutsuItemData(entry, origin) {
    return {
        name: String(entry?.name ?? '').trim() || 'Kekkijutsu',
        type: KEKKIJUTSU_TYPE,
        img: KEKKIJUTSU_IMG,
        system: {
            rank: String(entry?.rank ?? ''),
            cost: Math.max(0, Math.trunc(Number(entry?.cost) || 0)),
            action: String(entry?.action ?? ''),
            damage: String(entry?.damage ?? ''),
            range: '',
            test: '',
            description: '',
            effect: '',
            detail: String(entry?.effect ?? ''),
        },
        flags: {
            [FLAG_SCOPE]: {
                kekkijutsuOrigem: origin,
            },
        },
    };
}
/**
 * Plano da migração do array `system.kekkijutsu` do Oni. `list` é o array atual; `items` são os Itens do ator.
 * `create`: entradas (objeto) que ainda não têm Item com a mesma origem. `clear`: true só quando TODAS as entradas
 * são objetos e já têm Item (criado agora ou antes). Lista vazia não limpa nada; entrada inválida impede a limpeza,
 * para nenhum dado sair do array sem Item correspondente.
 */
export function kekkijutsuMigrationPlan(list = [], items = []) {
    const entries = Array.isArray(list) ? list : [];
    const origins = kekkijutsuOrigins(entries);
    const done = new Set(
        items
            .filter((item) => item.type === KEKKIJUTSU_TYPE)
            .map((item) => item.flags?.[FLAG_SCOPE]?.kekkijutsuOrigem)
            .filter(Boolean)
    );
    const create = [];
    entries.forEach((entry, i) => {
        if (!entry || typeof entry !== 'object') return;
        if (!done.has(origins[i])) create.push(kekkijutsuItemData(entry, origins[i]));
    });
    const allObjects = entries.every((entry) => entry && typeof entry === 'object');
    return {
        create,
        clear: entries.length > 0 && allObjects && create.length === 0,
    };
}
/** Mapa `{ chave-da-respiração: nível }` das Respirações da ficha (principal e secundária), para liberar Formas. */
export function breathingLevelsOf(derived = {}) {
    const levels = {};
    const primary = String(derived?.breathing?.key ?? '')
        .trim()
        .toLowerCase();
    const secondary = String(derived?.secondaryBreathing?.key ?? '')
        .trim()
        .toLowerCase();
    if (primary) levels[primary] = Math.max(0, Math.trunc(Number(derived.breathingLevel) || 0));
    if (secondary && secondary !== primary) {
        levels[secondary] = Math.max(0, Math.trunc(Number(derived.secondaryLevel) || 0));
    }
    return levels;
}
