/**
 * Formas como Itens (fase 1): enums e validador puro. Usado pelos DataModels (module/data/forms.mjs),
 * pelo gerador de fontes (tools/lib/formas.mjs) e pelos testes. Sem `foundry` aqui: roda no Node.
 *
 * Regras de modelo (decididas com o operador, ver docs/superpowers/specs/2026-12-24-formas-como-itens-design.md):
 * - Cada Forma tem 4 níveis em `levels`. Nível que a ficha não oferece vira `gap: 'intencional'` e `mechanic: null`.
 * - `mechanic` vem de MECHANICS. `texto` é o valor explícito de "ainda não tipado"; nunca é omissão.
 * - `pdr: null` = a ficha não diz o custo; `pdr: 0` = a ficha diz que não custa PDR.
 * - `maneuver` é `{label, mode, keys}` (como `action` do catálogo), com `keys` restritas ao enum de manobras.
 * - `variants` são as Formas com "Uso" ou "Variação" (3ª Árvore, 4ª Tempestade, 8º Corte...): mesma forma de `levels`.
 * - `effects` são os subtítulos de efeito, sinergia e consequência da Forma, com o texto literal.
 * - `note` (Forma, nível, variante, efeito) é o texto da ficha em uma linha, sem markdown.
 */

export const FORM_TYPE = 'form';
export const PASSIVE_TYPE = 'breathing-passive';
export const COMBO_TYPE = 'form-combo';
export const ITEM_TYPES = Object.freeze([FORM_TYPE, PASSIVE_TYPE, COMBO_TYPE]);

/** Rótulo curto de cada tipo, para o cabeçalho do sheet somente leitura. */
export const FORM_ITEM_LABELS = Object.freeze({
    form: 'Forma',
    'breathing-passive': 'Passiva de Respiração',
    'form-combo': 'Combinação de Formas',
});

export const LEVEL_NUMBERS = Object.freeze([1, 2, 3, 4]);

/** Manobras do enum da spec. Chave = palavra da ficha sem acento, exceto as que a spec escreve com acento. */
export const MANEUVER_KEYS = Object.freeze([
    'única',
    'reação',
    'ataque',
    'especial',
    'sequência',
    'passiva',
    'completa',
    'movimento',
]);

/** Como as manobras de uma Forma se combinam: uma só, uma ou outra (ou/barra), ou todas (+, vírgula). */
export const MANEUVER_MODES = Object.freeze(['one', 'or', 'and']);

/**
 * Mecânica de cada nível. A lista é a da spec. `texto` é a saída explícita para o que ainda não tem
 * executor tipado (ex.: dano direto de ataque, que a spec não lista; ver relatório da fase 1).
 */
export const MECHANICS = Object.freeze([
    'ataque',
    'dano-extra-próximo-ataque',
    'ataque-com-teste-prévio',
    'buff-defesa',
    'zona',
    'reação-defensiva',
    'status-no-alvo',
    'recurso',
    'utilidade',
    'texto',
]);

export const GAP_INTENTIONAL = 'intencional';

/** Tipo de passiva: o que a seção da ficha é, além de "passiva". */
export const PASSIVE_KINDS = Object.freeze([
    'passiva',
    'estado',
    'recurso',
    'tecnica',
    'regra',
    'introducao',
    'exemplo',
    'resumo',
    'notas',
    'referencia',
    'indice',
]);

/** Chaves aceitas em cada tipo. O validador recusa qualquer chave fora daqui (o Foundry descartaria em silêncio). */
export const KEYS = Object.freeze({
    form: Object.freeze([
        'breathing',
        'catalogId',
        'order',
        'name',
        'nameJp',
        'sheet',
        'maneuver',
        'requiredBreathingLevel',
        'levelsShared',
        'note',
        'levels',
        'variants',
        'effects',
        'uncertain',
    ]),
    'breathing-passive': Object.freeze([
        'breathing',
        'order',
        'name',
        'nameJp',
        'sheet',
        'kind',
        'note',
        'effects',
        'uncertain',
    ]),
    'form-combo': Object.freeze([
        'breathing',
        'order',
        'name',
        'sheet',
        'steps',
        'fixedCost',
        'costUnit',
        'limit',
        'requires',
        'finisher',
        'note',
        'uncertain',
    ]),
    level: Object.freeze([
        'level',
        'gap',
        'pdr',
        'mechanic',
        'damage',
        'damageTypes',
        'test',
        'apply',
        'buff',
        'resource',
        'limits',
        'note',
    ]),
    variant: Object.freeze(['label', 'maneuver', 'levels', 'note']),
    maneuver: Object.freeze(['label', 'mode', 'keys']),
    effect: Object.freeze(['name', 'note']),
    step: Object.freeze(['form', 'role', 'note']),
});

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const str = (v) => typeof v === 'string';

/** Chaves de `value` fora de `allowed`. */
function unknownKeys(value, allowed, where, problems) {
    for (const k of Object.keys(value)) {
        if (!allowed.includes(k)) problems.push(`${where}: chave fora do schema: ${k}`);
    }
}

function checkManeuver(m, where, problems) {
    if (!isObj(m)) return problems.push(`${where}: manobra precisa ser objeto`);
    unknownKeys(m, KEYS.maneuver, where, problems);
    if (!str(m.label)) problems.push(`${where}: manobra sem label`);
    if (!MANEUVER_MODES.includes(m.mode)) problems.push(`${where}: modo de manobra inválido: ${m.mode}`);
    if (!Array.isArray(m.keys) || !m.keys.length) problems.push(`${where}: manobra sem keys`);
    for (const k of m.keys ?? []) {
        if (!MANEUVER_KEYS.includes(k)) problems.push(`${where}: manobra fora do enum: ${k}`);
    }
}

/** Um nível: 4 chaves do schema, mecânica do enum, e lacuna só com `gap` (mecânica nula). */
export function checkLevel(level, where, problems) {
    if (!isObj(level)) return problems.push(`${where}: nível precisa ser objeto`);
    unknownKeys(level, KEYS.level, where, problems);
    if (!Number.isInteger(level.level) || level.level < 1 || level.level > 4)
        problems.push(`${where}: número de nível inválido: ${level.level}`);
    const gap = level.gap ?? '';
    if (gap !== '' && gap !== GAP_INTENTIONAL) problems.push(`${where}: gap inválido: ${gap}`);
    if (level.pdr !== null && !(Number.isInteger(level.pdr) && level.pdr >= 0))
        problems.push(`${where}: pdr precisa ser inteiro >= 0 ou null (null = ficha não diz)`);
    if (gap === GAP_INTENTIONAL) {
        if (level.mechanic !== null) problems.push(`${where}: lacuna intencional com mecânica (deve ser null)`);
    } else if (!MECHANICS.includes(level.mechanic)) {
        problems.push(`${where}: mecânica fora do enum: ${level.mechanic}`);
    }
    if (!Array.isArray(level.damageTypes)) problems.push(`${where}: damageTypes precisa ser lista`);
    for (const f of ['damage', 'test', 'apply', 'buff', 'resource', 'limits', 'note']) {
        if (!str(level[f])) problems.push(`${where}: ${f} precisa ser texto`);
    }
    if (str(level.note) && /[\n\r]/.test(level.note)) problems.push(`${where}: note com quebra de linha`);
}

/** Problemas de um documento (system) de um tipo. Lista vazia = válido. Não confere IDs de steps (ver checkCombo). */
export function validateSystem(type, system) {
    const problems = [];
    if (!ITEM_TYPES.includes(type)) return [`tipo fora da lista: ${type}`];
    if (!isObj(system)) return ['system precisa ser objeto'];
    unknownKeys(system, KEYS[type], type, problems);
    if (!str(system.breathing) || !system.breathing) problems.push(`${type}: sem breathing`);
    if (!str(system.name) || !system.name) problems.push(`${type}: sem name`);
    if (!str(system.note)) problems.push(`${type}: note precisa ser texto`);
    if (str(system.note) && /[\n\r]/.test(system.note)) problems.push(`${type}: note com quebra de linha`);
    if (!Array.isArray(system.uncertain)) problems.push(`${type}: uncertain precisa ser lista`);
    if (type === FORM_TYPE) validateForm(system, problems);
    if (type === PASSIVE_TYPE) {
        if (!PASSIVE_KINDS.includes(system.kind)) problems.push(`${type}: kind inválido: ${system.kind}`);
        for (const [i, e] of (system.effects ?? []).entries()) validateEffect(e, `${type}.effects[${i}]`, problems);
    }
    if (type === COMBO_TYPE) validateCombo(system, problems);
    return problems;
}

function validateForm(system, problems) {
    checkManeuver(system.maneuver, 'form.maneuver', problems);
    if (!Number.isInteger(system.requiredBreathingLevel) || system.requiredBreathingLevel < 1 || system.requiredBreathingLevel > 4)
        problems.push(`form: requiredBreathingLevel fora de 1..4`);
    if (typeof system.levelsShared !== 'boolean') problems.push('form: levelsShared precisa ser booleano');
    if (!Array.isArray(system.levels) || system.levels.length !== 4) {
        problems.push('form: levels precisa ter 4 níveis');
    } else {
        system.levels.forEach((l, i) => {
            checkLevel(l, `form.levels[${i}]`, problems);
            if (l?.level !== i + 1) problems.push(`form.levels[${i}]: ordem de nível errada (${l?.level})`);
        });
    }
    for (const [i, v] of (system.variants ?? []).entries()) {
        const where = `form.variants[${i}]`;
        if (!isObj(v)) {
            problems.push(`${where}: precisa ser objeto`);
            continue;
        }
        unknownKeys(v, KEYS.variant, where, problems);
        if (!str(v.label) || !v.label) problems.push(`${where}: sem label`);
        checkManeuver(v.maneuver, `${where}.maneuver`, problems);
        if (!Array.isArray(v.levels) || v.levels.length !== 4) problems.push(`${where}: precisa de 4 níveis`);
        else v.levels.forEach((l, j) => checkLevel(l, `${where}.levels[${j}]`, problems));
    }
    for (const [i, e] of (system.effects ?? []).entries()) validateEffect(e, `form.effects[${i}]`, problems);
}

function validateEffect(e, where, problems) {
    if (!isObj(e)) return problems.push(`${where}: precisa ser objeto`);
    unknownKeys(e, KEYS.effect, where, problems);
    if (!str(e.name) || !e.name) problems.push(`${where}: sem name`);
    if (!str(e.note)) problems.push(`${where}: note precisa ser texto`);
    if (str(e.note) && /[\n\r]/.test(e.note)) problems.push(`${where}: note com quebra de linha`);
}

function validateCombo(system, problems) {
    // Fluxo da Nevasca tem um passo de Forma (ex.: "executar após a 4ª Forma"); combinações de duas Formas têm dois.
    if (!Array.isArray(system.steps) || system.steps.length < 1) problems.push('form-combo: precisa de ao menos 1 step');
    for (const [i, s] of (system.steps ?? []).entries()) {
        if (!isObj(s)) {
            problems.push(`form-combo.steps[${i}]: precisa ser objeto`);
            continue;
        }
        unknownKeys(s, KEYS.step, `form-combo.steps[${i}]`, problems);
        if (!str(s.form) || !s.form) problems.push(`form-combo.steps[${i}]: sem form`);
    }
    if (system.fixedCost !== null && !(Number.isInteger(system.fixedCost) && system.fixedCost >= 0))
        problems.push('form-combo: fixedCost precisa ser inteiro >= 0 ou null');
    for (const f of ['limit', 'requires', 'finisher']) if (!str(system[f])) problems.push(`form-combo: ${f} precisa ser texto`);
}

/**
 * Confere os steps de um combo contra os IDs de Formas emitidos. Cada step precisa resolver para um ID
 * que existe no conjunto: referência quebrada é erro, não palpite.
 */
export function checkComboSteps(system, knownIds) {
    return (system.steps ?? [])
        .filter((s) => !knownIds.has(s.form))
        .map((s) => `form-combo "${system.name}": step sem Forma emitida: ${s.form}`);
}
