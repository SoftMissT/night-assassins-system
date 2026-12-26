/**
 * Montagem dos Itens a partir da transcrição tipada (tools/lib/tipadas/<chave>.mjs) e conversão do formato da fase 2
 * (Respirações ainda sem transcrição tipada) para o contrato novo. Cada Item sai com `system` que passa em
 * validateSystem; quem confere é o build (tools/build-formas-sources.mjs) e os testes.
 *
 * Campos que o gerador preenche a partir da ficha (nunca digitados aqui): `source` ("arquivo:Lnnn") e `note`
 * (primeira linha citada do nível, em texto puro).
 */
import { compendioId } from '../compendio.mjs';
import { plainLine, slugOf } from '../formas.mjs';
import { gap as gapLevel } from './base.mjs';

const refsOf = (src) => src.split(';').map((s) => Number(s.replace(/\D/g, ''))).filter(Boolean);

/** Linhas da ficha (1-based), para `note` e a checagem de origem. */
const linesOf = (source) => source.replace(/^\uFEFF/, '').split(/\r?\n/);

/** Nível transcrito → nível do contrato: `src` vira `source` (arquivo:Lnnn) e `note` (linha da ficha em texto). */
function contractLevel(lv, file, lines) {
    const { src, ...rest } = lv;
    const refs = refsOf(src);
    // Lacuna sem linha na ficha (ex.: intensificação que não escreve N1 e N2): a nota diz isso, sem inventar texto.
    const note = refs.length ? plainLine(lines[refs[0] - 1] ?? '') : rest.gap === 'intencional' ? 'Sem linha na ficha para este nível.' : '';
    return { ...rest, source: refs.map((n) => `${file}:L${n}`).join('; '), note };
}

/** Item de Forma da transcrição. `variants` fica vazio: variação é Item próprio (mesmo groupKey). */
function formItem(key, forma, file, lines) {
    const displayName = `${forma.ordinal}ª Forma - ${forma.name}${forma.variantLabel ? ` - ${forma.variantLabel}` : ''}`;
    return {
        id: compendioId('formas.form', forma.itemKey),
        type: 'form',
        name: displayName,
        system: {
            breathing: key,
            catalogId: '',
            itemKey: forma.itemKey,
            groupKey: forma.groupKey,
            variantLabel: forma.variantLabel,
            order: forma.ordinal,
            name: displayName,
            nameJp: forma.nameJp,
            sheet: forma.sheet,
            maneuver: forma.maneuver,
            // Desbloqueio = primeiro nível com texto na ficha (Nível 1 de lacuna exige Respiração 2 etc.).
            requiredBreathingLevel: Math.min(...forma.levels.filter((l) => l.gap === '').map((l) => l.level)),
            levelsShared: forma.levelsShared,
            note: '',
            levels: forma.levels.map((lv) => contractLevel(lv, file, lines)),
            variants: [],
            effects: [],
            uncertain: forma.uncertain,
            unresolved: forma.unresolved,
            source: file,
        },
    };
}

function passiveItem(key, p, file) {
    const name = `Passiva Especial - ${p.name}`;
    return {
        id: compendioId('formas.passive', `${key}.${slugOf(p.name)}`),
        type: 'breathing-passive',
        name,
        system: {
            breathing: key,
            order: p.order,
            name,
            nameJp: p.nameJp,
            sheet: `${file}:${p.sheet}`,
            kind: p.kind,
            note: '',
            effects: [],
            uncertain: p.uncertain,
            unresolved: p.unresolved,
            source: `${file}:${p.src}`,
            resources: p.resources,
            states: p.states,
            limits: p.limits,
        },
    };
}

function comboItem(key, c, file, lines) {
    return {
        id: compendioId('formas.combo', `${key}.${slugOf(c.name)}`),
        type: 'form-combo',
        name: c.name,
        system: {
            breathing: key,
            order: c.order,
            name: c.name,
            sheet: c.sheet,
            steps: c.steps.map((s) => ({ form: s.form, role: s.role, note: s.note })),
            levels: (c.levels ?? []).map((lv) => contractLevel(lv, file, lines)),
            fixedCost: c.fixedCost,
            costUnit: c.costUnit,
            limit: c.limit,
            limits: c.limits,
            requires: c.requires,
            finisher: c.finisher,
            note: '',
            uncertain: c.uncertain,
            unresolved: c.unresolved,
            source: file,
        },
    };
}

/**
 * Itens de uma Respiração com transcrição tipada. `spec` = { KEY, FILE, PASSIVAS, FORMAS, COMBOS }.
 * `source` = texto da ficha (para `note` e as linhas citadas).
 */
export function buildTyped(spec, source) {
    const file = spec.FILE;
    const lines = linesOf(source);
    const items = [
        ...spec.FORMAS.map((f) => formItem(spec.KEY, f, spec.FILE, lines)),
        ...spec.PASSIVAS.map((p) => passiveItem(spec.KEY, p, spec.FILE)),
        ...spec.COMBOS.map((c) => comboItem(spec.KEY, c, spec.FILE, lines)),
    ];
    // Trechos sem Item (frontmatter, introdução, rodapé): declarados em LORE, com o tipo.
    const skipped = (spec.LORE ?? []).map((l) => ({ title: l.title, kind: l.kind, from: l.from, to: l.to }));
    // Pendências com linha da ficha (arquivo:linha), para o relatório de incertos.
    const uncertain = [...spec.FORMAS, ...spec.PASSIVAS, ...spec.COMBOS].flatMap((x) => {
        const name = x.name ?? '';
        return [...(x.unresolved ?? []), ...(x.uncertain ?? []), ...((x.levels ?? []).flatMap((l) => l.unresolved ?? []))].flatMap((text) => {
            const m = /L(\d+)/.exec(text);
            return m ? [{ item: name, sheet: `${file}:${m[1]}`, text }] : [];
        });
    });
    // Uma pendência por item e texto: a ficha repete a mesma lacuna em vários níveis e conta uma vez.
    const seen = new Set();
    const uniq = uncertain.filter((u) => {
        const k = `${u.item}|${u.sheet}|${u.text}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
    });
    return { items, uncertain: uniq, divergences: [], skipped, unlockDiffers: [], pdrMissing: [] };
}

/* ------------------------------------------------------------------ fase 2 → contrato */

/** Restos da fase 2 que não são tipados: viram texto literal em `unresolved` (nada se perde, nada é inventado). */
function legacyLevel(l, file) {
    if (l.gap === 'intencional') {
        const { src, ...rest } = gapLevel(l.level, '');
        return { ...rest, source: file, note: l.note ?? '' };
    }
    const hints = [];
    if (l.mechanic && l.mechanic !== 'texto') hints.push(`mecânica ${l.mechanic}`);
    for (const f of ['damage', 'test', 'apply', 'buff', 'resource', 'limits']) if (l[f]) hints.push(`${f}: ${l[f]}`);
    const text = l.note ? l.note : '(sem texto)';
    return {
        level: l.level,
        remove: [],
        immunity: [],
        push: null,
        gap: '',
        mechanic: 'texto',
        source: file,
        cost: { pdr: l.pdr ?? null, pdrVariable: null, pdrCondition: 'sempre', extras: [], upkeep: null, pdv: null },
        attack: { attrs: [], critMin: null, roll: 'nenhum', bonus: 0, advantage: false, count: 1, perAttackRoll: false, vs: 'nenhum', critical: 'nenhum', extraAttacks: 0, conditionalBonus: [] },
        damage: [],
        test: null,
        apply: [],
        buff: [],
        resource: [],
        limits: { perTurn: null, perCombat: null, perRound: null, cooldown: null },
        area: null,
        move: null,
        range: null,
        requires: [],
        choice: [],
        unresolved: [`texto da fase 2, ainda não tipado: ${text}`, ...hints.map((h) => `fase 2 (não validado): ${h}`)],
        note: l.note ?? '',
    };
}

/**
 * Converte os Itens de uma Respiração sem transcrição (fase 2) para o contrato. `itemKey` = `<chave>.<ordem>`;
 * passos de combo são reescritos para essas chaves.
 */
export function legacyItems(items, { key, file }) {
    const idToKey = new Map(items.filter((i) => i.type === 'form').map((i) => [i.id, `${key}.${i.system.order}`]));
    return items.map((it) => {
        if (it.type === 'form') {
            const s = it.system;
            return {
                ...it,
                system: {
                    breathing: s.breathing,
                    catalogId: s.catalogId,
                    itemKey: `${key}.${s.order}`,
                    groupKey: '',
                    variantLabel: '',
                    order: s.order,
                    name: s.name,
                    nameJp: s.nameJp,
                    sheet: s.sheet,
                    maneuver: s.maneuver,
                    requiredBreathingLevel: s.requiredBreathingLevel,
                    levelsShared: s.levelsShared,
                    note: s.note,
                    levels: s.levels.map((l) => legacyLevel(l, file)),
                    variants: s.variants.map((v) => ({
                        label: v.label,
                        maneuver: v.maneuver,
                        levels: v.levels.map((l) => legacyLevel(l, file)),
                        note: v.note,
                    })),
                    effects: s.effects,
                    uncertain: s.uncertain,
                    unresolved: [],
                    source: file,
                },
            };
        }
        if (it.type === 'breathing-passive') {
            const s = it.system;
            return {
                ...it,
                system: {
                    ...s,
                    resources: [],
                    states: [],
                    limits: { perTurn: null, perCombat: null, perRound: null, cooldown: null },
                    unresolved: [],
                    source: file,
                },
            };
        }
        const s = it.system;
        return {
            ...it,
            system: {
                ...s,
                levels: [],
                steps: s.steps.map((st) => ({ form: idToKey.get(st.form) ?? st.form, role: st.role, note: st.note })),
                limits: { perTurn: null, perCombat: null, perRound: null, cooldown: null },
                unresolved: [],
                source: file,
            },
        };
    });
}
