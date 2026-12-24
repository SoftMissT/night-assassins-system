/**
 * Efeitos mecânicos dos status (plans/docs-sistema/06 - Status e Condições/Tipos de Status.md, v3.2). Puro: não lê
 * Foundry. `statuses` é sempre actor.statuses (Set) ou uma lista de ids. O que a nota deixa sem definição (Colapso,
 * CD da Hipotermia, Desvantagem de som da Surdez) não vira número aqui: aparece como aviso ou fica com o Mestre.
 */

const asSet = (statuses) => (statuses instanceof Set ? statuses : new Set(statuses ?? []));
const level = (n) => Math.max(0, Math.min(8, Math.trunc(Number(n) || 0)));

const DEFENSE = ['esquiva', 'bloqueio'];
const VISION = { channels: ['acerto', 'percepcaoVisual'], attr: 'dex' };

/** Flat modifiers. `channels` and `attr` are alternatives (one application per roll); `melee` limits to melee attacks. */
const NUMBERS = Object.freeze([
    { id: 'desorientado', label: 'Desorientado', value: -2, channels: ['acerto'] },
    { id: 'tontura', label: 'Tontura', value: -2, channels: ['acerto'] },
    { id: 'encorajado', label: 'Encorajado', value: 2, channels: ['acerto'] },
    { id: 'encorajado', label: 'Encorajado', value: 1, channels: ['iniciativa', 'esquiva'] },
    { id: 'desequilibrado', label: 'Desequilibrado', value: -2, channels: DEFENSE },
    { id: 'flanqueado', label: 'Flanqueado', value: -2, channels: DEFENSE },
    { id: 'diminuicao_defesas', label: 'Diminuição de Defesas', value: -2, channels: DEFENSE },
    { id: 'cegueira_total', label: 'Cegueira Total', value: -5, ...VISION },
    {
        id: 'cegueira_parcial',
        label: 'Cegueira Parcial',
        value: -2,
        ...VISION,
        unless: 'cegueira_total',
    },
    { id: 'surdez_parcial', label: 'Surdez Parcial', value: -2, channels: ['percepcaoAuditiva'] },
    { id: 'fratura', label: 'Fratura', value: -2, attr: 'for', notChannels: ['acerto'] },
    { id: 'derrubado', label: 'Derrubado', value: -2, channels: ['acerto'], melee: true },
]);

/**
 * Status modifiers of one roll. `melee`: true/false when the reach is known, null when it is not (then a melee-only
 * modifier becomes a note instead of a number). Returns { total, parts: [{ id, label, value }], notes }.
 */
export function statusModifiers(statuses, { channel = '', attrId = '', melee = null } = {}) {
    const set = asSet(statuses);
    const parts = [];
    const notes = [];
    for (const m of NUMBERS) {
        if (!set.has(m.id) || (m.unless && set.has(m.unless)) || m.notChannels?.includes(channel))
            continue;
        if (!m.channels?.includes(channel) && !(m.attr && m.attr === attrId)) continue;
        if (m.melee && melee === false) continue;
        if (m.melee && melee === null)
            notes.push(`${m.label}: ${m.value} se o ataque for corpo a corpo`);
        else parts.push({ id: m.id, label: m.label, value: m.value });
    }
    if (attrId === 'fdv') {
        if (set.has('encorajado')) notes.push('Encorajado: +2 se for teste de resistência');
        if (set.has('fadiga_espiritual'))
            notes.push('Fadiga Espiritual: -2 se for teste de resistência');
        if (set.has('fadiga_mental'))
            notes.push('Fadiga Mental: falha em teste de resistência deixa Distraído');
    }
    if (channel === 'acerto' && set.has('amedrontado') && !set.has('encorajado'))
        notes.push('Amedrontado: -1 contra a fonte do medo');
    return { total: parts.reduce((t, p) => t + p.value, 0), parts, notes };
}

/** Desnorteado: the defender still rolls, but adds no bonus at all (not even FOR/DEX). */
export const defenseWithoutBonus = (statuses, channel) =>
    DEFENSE.includes(channel) && asSet(statuses).has('desnorteado');

/** Paralisia: automatic failure on FOR/DEX tests that are neither defense nor attack rolls. */
export const autoFailTest = (statuses, { channel = '', attrId = '' } = {}) =>
    asSet(statuses).has('paralisado') &&
    ['for', 'dex'].includes(attrId) &&
    !DEFENSE.includes(channel) &&
    channel !== 'acerto';

/* ------------------------------------------------ Ações bloqueadas ------------------------------------------------ */

/** Kinds shared with DOWNED_LOCKS plus `reacao` and `kekkijutsu`. `pdr` is never locked here: rest must stay possible. */
const KIND_LABELS = Object.freeze({
    agir: 'agir',
    ataque: 'atacar',
    tecnica: 'usar Técnica de Respiração',
    manobra: 'usar Manobras',
    esquiva: 'rolar Esquiva',
    bloqueio: 'rolar Bloqueio',
    movimento: 'usar Ação de Movimento',
    item: 'usar itens',
    habilidade: 'ativar habilidades',
    reacao: 'usar Reação',
    kekkijutsu: 'usar Kekkijutsu',
});
const LOSES_TURN = [
    'agir',
    'ataque',
    'tecnica',
    'manobra',
    'movimento',
    'item',
    'habilidade',
    'kekkijutsu',
];
const HELPLESS = [...LOSES_TURN, ...DEFENSE, 'reacao'];

const BLOCKS = Object.freeze([
    { id: 'inconsciente', label: 'Inconsciente', kinds: HELPLESS },
    { id: 'sonhando', label: 'Sonhando', kinds: HELPLESS },
    // Atordoamento perde o turno, mas ainda pode fazer Esquiva ou Bloqueio comuns. Suprimido é idêntico.
    { id: 'atordoado', label: 'Atordoado', kinds: LOSES_TURN },
    { id: 'suprimido', label: 'Suprimido', kinds: LOSES_TURN },
    { id: 'restricao', label: 'Restrição de Movimentos', kinds: ['movimento'] },
    { id: 'silenciado', label: 'Silenciado', kinds: ['tecnica'] },
    { id: 'supressao_kekkijutsu', label: 'Supressão de Kekkijutsu', kinds: ['kekkijutsu'] },
    { id: 'desorientado', label: 'Desorientado', kinds: ['reacao'] },
    { id: 'desnorteado', label: 'Desnorteado', kinds: ['reacao'] },
    { id: 'distraido', label: 'Distraído', kinds: ['reacao'] },
    { id: 'frenesi', label: 'Frenesi', kinds: ['reacao'] },
]);

/** Reason (PT-BR) a status or the Exaustão level forbids this kind of action, or null. */
export function statusBlock(statuses, kind, { exhaustion = 0 } = {}) {
    if (!Object.hasOwn(KIND_LABELS, kind)) return null;
    const set = asSet(statuses);
    const hit = BLOCKS.find((b) => set.has(b.id) && b.kinds.includes(kind));
    if (hit) return `${hit.label}: não pode ${KIND_LABELS[kind]}.`;
    const ex = level(exhaustion);
    if (ex >= 7 && LOSES_TURN.includes(kind))
        return `Exaustão ${ex} (Atordoamento): não pode ${KIND_LABELS[kind]}.`;
    if (ex >= 3 && kind === 'movimento')
        return `Exaustão ${ex} (Enraizamento): não pode ${KIND_LABELS[kind]}.`;
    return null;
}

/* ------------------------------------------------ Lado do alvo ------------------------------------------------ */

/** Vantagem/Desvantagem the target's statuses give to the attacker, with the names for the dialog. */
export function targetRollFlags(statuses, { melee = null } = {}) {
    const set = asSet(statuses);
    const advantageFrom = [];
    const disadvantageFrom = [];
    const notes = [];
    if (set.has('paralisado')) advantageFrom.push('Paralisado');
    if (set.has('distraido')) advantageFrom.push('Distraído');
    if (set.has('flanqueado')) advantageFrom.push('Flanqueado');
    if (set.has('derrubado')) {
        if (melee === true) advantageFrom.push('Derrubado');
        else if (melee === false) disadvantageFrom.push('Derrubado');
        else notes.push('Derrubado: Vantagem se adjacente, Desvantagem à distância');
    }
    if (set.has('invisivel')) notes.push('Invisível: não pode ser escolhido como alvo');
    return {
        advantage: advantageFrom.length > 0,
        disadvantage: disadvantageFrom.length > 0,
        advantageFrom,
        disadvantageFrom,
        notes,
    };
}

/** Melee hits on a paralysed or dreaming target count as critical. Returns the status name or null. */
export function autoCritFrom(statuses, { melee = null } = {}) {
    if (melee !== true) return null;
    const set = asSet(statuses);
    if (set.has('paralisado')) return 'Paralisado';
    return set.has('sonhando') ? 'Sonhando' : null;
}

/* ------------------------------------------------ Dano e cura ------------------------------------------------ */

/** Vulnerável (status or Exaustão 6): hits deal double damage, once, however many sources. */
export const isVulnerable = (statuses, exhaustion = 0) =>
    asSet(statuses).has('vulneravel') || level(exhaustion) >= 6;

/** Statuses that end when the actor takes real damage of these types. */
export function removedByDamage(statuses, types = []) {
    const set = asSet(statuses);
    const out = ['distraido', 'sonhando'].filter((id) => set.has(id));
    // Confuso: dano de qualquer outro tipo (não Mental) desperta.
    if (set.has('confuso') && !(types.length && types.every((t) => t === 'mental')))
        out.push('confuso');
    if (set.has('em_chamas') && types.includes('congelante')) out.push('em_chamas');
    return out;
}

/**
 * Healing after statuses: Supressão de Cura and an Oni at Exaustão 8 recover nothing; Corrupção and (Oni only, Vida e
 * Morte §13) Regeneração Suprimida halve once, rounding down. Returns { amount, note }.
 */
export function healingReceived(amount, statuses, { oni = false, exhaustion = 0 } = {}) {
    const n = Math.max(0, Math.trunc(Number(amount) || 0));
    const set = asSet(statuses);
    if (set.has('supressao_cura'))
        return { amount: 0, note: 'Supressão de Cura: não recupera PDV' };
    if (oni && level(exhaustion) >= 8)
        return { amount: 0, note: 'Exaustão 8: o Oni não recupera PDV' };
    const half = [
        set.has('corrupcao') && 'Corrupção',
        oni && set.has('regeneracao_suprimida') && 'Regeneração Suprimida',
    ].filter(Boolean);
    return half.length
        ? { amount: Math.floor(n / 2), note: `${half.join(' · ')}: cura pela metade` }
        : { amount: n, note: '' };
}

/* ------------------------------------------------ Turno ------------------------------------------------ */

/** Removed automatically at the start of the affected actor's own turn. */
export const TURN_START_EXPIRY = Object.freeze(['desequilibrado', 'distraido', 'desnorteado']);
export const expiringAtTurnStart = (statuses) =>
    TURN_START_EXPIRY.filter((id) => asSet(statuses).has(id));

/** Confuso, 1d4 at the start of the turn. Result 4 loses the Ação de Ataque. */
export const CONFUSION_TABLE = Object.freeze({
    1: 'ataca um aliado',
    2: 'ataca um inimigo',
    3: 'ataca a si mesmo',
    4: 'hesita e perde a Ação de Ataque',
});
export const confusionActive = (statuses) =>
    asSet(statuses).has('confuso') && !asSet(statuses).has('encorajado');

/** Movement in meters after Fratura (half), Hipotermia (−3 m, floor 1,5 m) and full stops (Restrição, Exaustão 3+). */
export function movementAfterStatuses(meters, statuses, { exhaustion = 0 } = {}) {
    if (!Number.isFinite(meters)) return meters;
    const set = asSet(statuses);
    if (set.has('restricao') || level(exhaustion) >= 3) return 0;
    let m = meters;
    if (set.has('fratura')) m /= 2;
    if (set.has('hipotermia')) m = Math.max(Math.min(m, 1.5), m - 3);
    return Math.round(m * 10) / 10;
}
