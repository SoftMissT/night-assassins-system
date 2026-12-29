/**
 * Montagem dos Itens a partir da transcrição tipada (tools/lib/tipadas/<chave>.mjs) e conversão do formato da fase 2
 * (Respirações ainda sem transcrição tipada) para o contrato novo. Cada Item sai com `system` que passa em
 * validateSystem; quem confere é o build (tools/build-formas-sources.mjs) e os testes.
 *
 * Campos que o gerador preenche a partir da ficha (nunca digitados aqui): `source` ("arquivo:Lnnn") e `note`
 * (primeira linha citada do nível, em texto puro).
 */
import { compendioId } from '../compendio.mjs';
import { nomeDaForma, plainLine, rotulosDaFicha, slugOf } from '../formas.mjs';
import { gap as gapLevel, manobra } from './base.mjs';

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

/**
 * Item de Forma da transcrição. `variants` fica vazio: variação é Item próprio (mesmo groupKey).
 * `rotulos` = rotulosDaFicha(source): o rótulo ("Estilo", "Forma", "Pacto"...) e o gênero vêm da ficha, não do código.
 */
function formItem(key, forma, file, lines, rotulos) {
    const displayName = nomeDaForma({
        ordinal: forma.ordinal,
        rotulo: rotulos.get(forma.ordinal),
        nome: forma.name,
        variante: forma.variantLabel,
    });
    return {
        id: compendioId('formas.form', forma.itemKey),
        type: 'form',
        name: displayName,
        system: {
            breathing: key,
            catalogId: forma.catalogId ?? '',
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
            niveisSaoQuantidade: forma.niveisSaoQuantidade ?? false,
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
            effects: p.effects ?? [],
            uncertain: p.uncertain,
            unresolved: p.unresolved,
            source: `${file}:${p.src}`,
            resources: p.resources,
            states: p.states,
            limits: p.limits,
        },
    };
}

/**
 * Nome de exibição do combo. O nome-base da transcrição ("Combinação 1ª + 9ª") continua sendo a chave do _id
 * (slugOf), então trocar o rótulo não muda o _id. Ordinais e gênero vêm da ficha: "Combinação 1º + 9º Estilo".
 */
const COMBO_BASE_RE = /^Combinação (\d+)[ºª] \+ (\d+)[ºª]$/;
function nomeDoCombo(base, rotulos) {
    const m = COMBO_BASE_RE.exec(base);
    if (!m) return base;
    const a = rotulos.get(Number(m[1]));
    const b = rotulos.get(Number(m[2]));
    if (!a || !b || a.label !== b.label) throw new Error(`combo "${base}": rótulos das Formas não batem na ficha`);
    return `Combinação ${m[1]}${a.gender} + ${m[2]}${b.gender} ${a.label}`;
}

function comboItem(key, c, file, lines, rotulos) {
    return {
        id: compendioId('formas.combo', `${key}.${slugOf(c.name)}`),
        type: 'form-combo',
        name: nomeDoCombo(c.name, rotulos),
        system: {
            breathing: key,
            order: c.order,
            name: nomeDoCombo(c.name, rotulos),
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
/**
 * Manobras que a ficha dá ao Item (ou ao nível) e que o transcritor não pegou sozinho. Casam pelo nome da Forma na
 * fonte; a linha da fonte fica no comentário. Forma sem "Tipo de Manobra" na ficha: Fluxo, marcada como passiva.
 */
const MANOBRAS_DA_FONTE = {
    // Respiração das Flores.md:L48-L52 (Tipo de Manobra: Reação)
    'Pétalas Caindo': manobra('Reação', 'one', ['reação']),
    // Respiração das Flores.md:L280 (Tipo de Manobra: Única)
    'Olhos de Lírios Escarlates Equinociais': manobra('Única', 'one', ['única']),
    // Respiração do Macaco.md:L244 (Tipo de Manobra: Ataque)
    'Forma do Conselho: O Macaco que Roubou o Raio de Deus': manobra('Ataque', 'one', ['ataque']),
    // Respiração do Som.md:L331-L334 (Tipo de Manobra: Completa)
    'Técnica Final da Partitura - Tomorrowland': manobra('Completa', 'one', ['completa']),
    // Respiração do Lobo.md:L143-L146 (Tipo de Manobra: Ataque do familiar): o praticante não gasta ação própria (L183)
    'Técnica Combinada - Presas Giratórias': manobra('Ataque do familiar', 'one', []),
    // Respiração da Nevasca.md:L243 e L257: sem Tipo de Manobra na ficha; executa logo após a 4ª Forma (passiva, sem ação própria)
    'Fluxo - Dezembro': manobra('Fluxo (sem Tipo de Manobra na ficha; após a 4ª Forma)', 'one', ['passiva']),
    'Fluxo - Corrida do Luar': manobra('Fluxo (sem Tipo de Manobra na ficha)', 'one', ['passiva']),
};

export function buildTyped(spec, source) {
    const file = spec.FILE;
    for (const f of [...spec.FORMAS, ...spec.COMBOS]) {
        const m = MANOBRAS_DA_FONTE[f.name];
        if (m) for (const l of f.levels ?? []) if (!l.maneuver) l.maneuver = m;
    }
    const lines = linesOf(source);
    const rotulos = rotulosDaFicha(source);
    const items = [
        ...spec.FORMAS.map((f) => formItem(spec.KEY, f, spec.FILE, lines, rotulos)),
        ...spec.PASSIVAS.map((p) => passiveItem(spec.KEY, p, spec.FILE)),
        ...spec.COMBOS.map((c) => comboItem(spec.KEY, c, spec.FILE, lines, rotulos)),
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
        cost: { pdr: l.pdr ?? null, pdrVariable: null, pdrCondition: 'sempre', pdrSucesso: null, extras: [], upkeep: null, pdv: null },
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
                    niveisSaoQuantidade: s.niveisSaoQuantidade ?? false,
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
