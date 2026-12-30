/**
 * Linhas da lista única de Formas da ficha (aba Combate). Regra pura, sem Foundry (roda no Node).
 *
 * Fontes: os Items `form`, `form-combo` e `breathing-passive` do ator, e as Formas do catálogo que nenhum Item cobre.
 * O catálogo continua como fonte de regra: um Item com `catalogId` que existe no catálogo executa pelo catálogo
 * (buffs, Veneno, Congelar e escolha de dano só existem lá). Um Item sem catálogo executa pela regra tipada.
 *
 * `catalogRows` chega pronto da ficha (mesma forma da tabela de catálogo que existia): { id, name, nameJp, breathing,
 * order, variantOrder, secondary, unlocked, req, levels, cost, damage, effect, detail, action, affordable }.
 */
import { COMBO_TYPE, FORM_TYPE, PASSIVE_TYPE, ITEM_TYPES } from './forms-item.mjs';
import { buildFormsIndex, isUnlocked, requiredLevelOf } from './forms-items-sync.mjs';
import {
    catalogExecIdOf,
    catalogIdSubstituido,
    damageLabel,
    findBreathing,
    formActionAt,
    formEffectLine,
    formsFor,
} from './breathing.mjs';
import { custoComConcentracao } from './respiracoes-suporte.mjs';
import {
    MOTIVO_SEM_IDENTIFICACAO,
    idPergaminhoDoItem,
    podeUsarForma,
    seloPergaminho,
} from './pergaminhos.mjs';
const SHORT = 160;
const KIND_ORDER = {
    forma: 0,
    combinacao: 1,
    passiva: 2,
};
const NO_ORDINAL = Number.MAX_SAFE_INTEGER;
// Ordinais do livro quando a posição no catálogo legado não coincide com a da Forma na ficha.
const CATALOG_FORM_ORDER = new Map([
    // A passiva Esquentar ocupa a primeira posição no catálogo e é o 3º Estilo no livro.
    ['chamas_02', { order: 1 }],
    ['chamas_03', { order: 2 }],
    // O catálogo do Corvo reserva a posição 3 para Dom Natural, ausente da lista.
    ['corvo_04', { order: 1 }],
    ['corvo_05', { order: 2 }],
    ['corvo_06', { order: 3 }],
    ['corvo_07', { order: 4 }],
    ['corvo_08', { order: 5 }],
    ['corvo_09', { order: 6 }],
    // O catálogo lista o Modo II antes do Modo I. Ambos pertencem ao 8º Pacto.
    ['sangue_09', { order: 8, variantOrder: 2 }],
    ['sangue_10', { order: 8, variantOrder: 1 }],
]);

function formOrdinal(order, name) {
    const fromTitle = Number(String(name ?? '').match(/^\s*(\d+)\s*[ºª]/)?.[1]);
    if (fromTitle > 0) return fromTitle;
    const ordinal = Number(order);
    return Number.isInteger(ordinal) && ordinal > 0 ? ordinal : null;
}

function variantOrder({ itemKey = '', groupKey = '' }) {
    const prefix = `${groupKey}.`;
    return groupKey && itemKey.startsWith(prefix) ? Number(itemKey.slice(prefix.length)) || 0 : 0;
}
/** Uma linha de texto curta: sem quebras e com reticências no limite. */
export function shortText(text, max = SHORT) {
    const t = String(text ?? '')
        .replace(/\s+/g, ' ')
        .trim();
    return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}
/** Tira o cabeçalho "Nível N -" da nota de um nível (o cartão mostra só o efeito). */
const semCabecalhoDeNivel = (text) => String(text ?? '').replace(/^\s*Nível\s*\d+\s*[-–—]\s*/i, '');
/** Níveis executáveis de um Item tipado (mecânica definida e sem marca de lacuna intencional). */
export function executableLevels(levels = []) {
    return (levels ?? []).filter((l) => l?.mechanic && l.gap !== 'intencional');
}
/** Faixa de níveis ("1–4") ou lista ("1, 3") dos níveis executáveis; "—" quando não há nenhum. */
function levelsText(levels) {
    const nums = executableLevels(levels)
        .map((l) => Number(l.level))
        .sort((a, b) => a - b);
    if (!nums.length) return '—';
    const contiguous = nums.every((n, i) => i === 0 || n === nums[i - 1] + 1);
    if (contiguous && nums.length > 1) return `${nums[0]}–${nums.at(-1)}`;
    return nums.join(', ');
}
/** PDR de um Item tipado: faixa fixa, ou "variável" quando o custo depende do investimento. */
function pdrText(levels) {
    const execs = executableLevels(levels);
    const fixed = execs
        .map((l) => l.cost?.pdr)
        .filter((n) => n !== null && n !== undefined && Number.isFinite(Number(n)))
        .map(Number);
    const variable = execs.some((l) => l.cost?.pdrVariable);
    if (!fixed.length) return variable ? 'variável' : '—';
    const lo = Math.min(...fixed);
    const hi = Math.max(...fixed);
    const range = lo === hi ? String(lo) : `${lo}–${hi}`;
    return variable ? `${range}+ var.` : range;
}
/** Dano do primeiro golpe de um Item tipado, em uma linha ("2d6 + FOR Cortante"). "—" quando não há dano direto. */
function damageText(levels) {
    for (const level of levels ?? []) {
        for (const d of level?.damage ?? []) {
            if (!d) continue;
            const head = [d.dice, d.flat ? (d.flat > 0 ? `+${d.flat}` : `${d.flat}`) : '']
                .filter(Boolean)
                .join(' ');
            const attrs = (d.attrs ?? []).length ? `+ ${d.attrs.join(' + ')}` : '';
            const text = [head, attrs, d.type].filter(Boolean).join(' ');
            if (text) return text;
        }
    }
    return '—';
}
/** Efeito curto e texto completo de um Item tipado: a nota da Forma, ou as notas dos níveis. */
function texts(system) {
    const levelNotes = executableLevels(system?.levels)
        .map((l) => semCabecalhoDeNivel(l.note))
        .filter(Boolean);
    const full = [system?.note, ...levelNotes].map((t) => String(t ?? '').trim()).filter(Boolean);
    const detail = [...new Set(full)].join('\n\n');
    return {
        effect: shortText(full[0] ?? ''),
        detail,
    };
}
/** Linha de um Item tipado (sem catálogo). */
function typedRow(item, levels, formsIndex, primaryKey) {
    const sys = item.system ?? {};
    const isPassive = item.type === PASSIVE_TYPE;
    const isCombo = item.type === COMBO_TYPE;
    const kind = isPassive ? 'passiva' : isCombo ? 'combinacao' : 'forma';
    const active = Object.hasOwn(levels, sys.breathing);
    const unlocked =
        active &&
        isUnlocked(
            {
                type: item.type,
                system: sys,
            },
            levels,
            formsIndex
        );
    const execOk = executableLevels(sys.levels).length > 0;
    const route = isPassive || (isCombo && !execOk) ? 'none' : 'typed';
    const req =
        item.type === FORM_TYPE
            ? requiredLevelOf({
                  type: item.type,
                  system: sys,
              })
            : 1;
    const { effect, detail } = texts(sys);
    return {
        key: `item:${item.id}`,
        source: 'item',
        itemId: item.id,
        catalogId: idPergaminhoDoItem(item),
        kind,
        name: item.name,
        nameJp: sys.nameJp ?? '',
        order: formOrdinal(sys.order, item.name),
        variantOrder: variantOrder(sys),
        breathing: sys.breathing ?? '',
        secondary: active && sys.breathing !== primaryKey,
        active,
        unlocked,
        req,
        reason: !active ? 'Respiração inativa' : unlocked ? '' : `Resp. nível ${req}`,
        levels: isPassive ? '' : levelsText(sys.levels),
        cost: isPassive ? '' : pdrText(sys.levels),
        damage: isPassive ? '' : damageText(sys.levels),
        action: isPassive ? '' : sys.maneuver?.label || '—',
        effect,
        detail,
        route,
        usable: route !== 'none' && kind !== 'passiva',
        passive: kind === 'passiva',
    };
}
/** Linha de uma Forma do catálogo (sem Item). Executa pelo catálogo. */
function catalogRow(row) {
    return {
        key: `cat:${row.id}`,
        source: 'catalog',
        itemId: '',
        catalogId: row.id,
        kind: 'forma',
        name: row.name,
        nameJp: row.nameJp ?? '',
        order: formOrdinal(row.order, row.name),
        variantOrder: row.variantOrder,
        breathing: row.breathing ?? '',
        secondary: Boolean(row.secondary),
        active: true,
        unlocked: Boolean(row.unlocked),
        req: row.req ?? 1,
        reason: row.unlocked ? '' : `Resp. nível ${row.req ?? 1}`,
        levels: row.levels ?? '—',
        cost: row.cost ?? '—',
        damage: row.damage ?? '—',
        action: row.action ?? '—',
        effect: row.effect ?? '',
        detail: row.detail ?? '',
        route: 'catalog',
        usable: true,
        passive: false,
        affordable: row.affordable !== false,
    };
}
/**
 * Lista única da aba Combate. `items`: { id, name, type, system } do ator. `levels`: mapa de breathingLevelsOf.
 * `catalogRows`: Formas do catálogo das Respirações ativas. `primaryKey`: Respiração principal (o resto é secundária).
 * Devolve linhas ordenadas: Formas, Combinações e Passivas.
 */
/** Aplica o estado de Pergaminho (Lua, Sol, Sombras, Tempo) a uma linha de Forma sem removê-la da lista. */
function aplicarPergaminho(row, pergaminhos) {
    if (row.kind !== 'forma') return row;
    const id = row.catalogId || row.key;
    const info = seloPergaminho(pergaminhos, id, {
        breathing: row.breathing,
    });
    if (!info.exige) return row;
    if (info.aprendida)
        return {
            ...row,
            pergaminho: info,
        };
    const acesso = podeUsarForma(pergaminhos, id, {
        breathing: row.breathing,
    });
    return {
        ...row,
        unlocked: false,
        reason: !row.active
            ? row.reason
            : acesso.motivo === MOTIVO_SEM_IDENTIFICACAO
              ? acesso.motivo
              : info.selo,
        pergaminho: {
            ...info,
            motivo: acesso.motivo ?? info.selo,
        },
    };
}
export function techniqueRows({
    items = [],
    levels = {},
    catalogRows = [],
    primaryKey = '',
    pergaminhos = null,
    removedCatalogIds = [],
} = {}) {
    const techniques = items.filter((i) => ITEM_TYPES.includes(i.type));
    const formsIndex = buildFormsIndex(
        techniques.map((i) => ({
            type: i.type,
            system: i.system,
        }))
    );
    const catById = new Map(catalogRows.map((r) => [r.id, r]));
    const covered = new Set();
    const rows = [];
    for (const item of techniques) {
        const sys = item.system ?? {};
        const cat = item.type === FORM_TYPE ? catById.get(catalogExecIdOf(sys)) : null;
        if (cat) {
            covered.add(cat.id);
            rows.push({
                ...catalogRow({
                    ...cat,
                    order: formOrdinal(sys.order, item.name) ?? cat.order,
                    variantOrder: variantOrder(sys) || cat.variantOrder,
                    unlocked: cat.unlocked && Object.hasOwn(levels, sys.breathing),
                }),
                key: `item:${item.id}`,
                source: 'item',
                itemId: item.id,
            });
            continue;
        }
        // O Item executa pela regra tipada, mas é a mesma Forma do catálogo: a linha antiga não aparece ao lado.
        if (item.type === FORM_TYPE) covered.add(catalogIdSubstituido(sys));
        rows.push(typedRow(item, levels, formsIndex, primaryKey));
    }
    const skipCatalog = new Set(removedCatalogIds);
    for (const cat of catalogRows) {
        if (!covered.has(cat.id) && !skipCatalog.has(cat.id)) rows.push(catalogRow(cat));
    }
    return rows
        .map((row) => aplicarPergaminho(row, pergaminhos))
        .sort(
            (a, b) =>
                KIND_ORDER[a.kind] - KIND_ORDER[b.kind] ||
                a.req - b.req ||
                a.name.localeCompare(b.name, 'pt-BR')
        );
}
/** Grupos da tabela de Formas, na ordem de exibição: Formas, Combinações e Passivas (só os grupos com linhas). */
export function groupTechniques(rows = []) {
    const labels = {
        forma: 'Formas',
        combinacao: 'Combinações',
        passiva: 'Passivas',
    };
    return Object.keys(KIND_ORDER)
        .map((kind) => ({
            kind,
            label: labels[kind],
            rows: rows.filter((r) => r.kind === kind),
        }))
        .filter((group) => group.rows.length);
}
/** Na ficha, cada Respiração tem sua seção, com as Formas na sequência dos numerais. */
export function groupTechniquesByBreathing(rows, { primary, secondary } = {}) {
    const groups = new Map();
    const otherRows = [];
    for (const row of rows) {
        if (row.kind !== 'forma') {
            otherRows.push(row);
            continue;
        }
        const key = row.breathing;
        if (!groups.has(key)) {
            const source = [primary, secondary].find((breathing) => breathing?.key === key);
            groups.set(key, {
                label: source?.name || findBreathing(key)?.name || key || 'Sem Respiração',
                rows: [],
            });
        }
        groups.get(key).rows.push(row);
    }

    const compareNames = (a, b) => a.localeCompare(b, 'pt-BR', { numeric: true });
    const priority = (key) => {
        if (key === primary?.key) return 0;
        if (key === secondary?.key) return 1;
        return key ? 2 : 3;
    };

    const breathingGroups = [...groups.entries()]
        .sort(
            ([keyA, a], [keyB, b]) => priority(keyA) - priority(keyB) || compareNames(a.label, b.label)
        )
        .map(([, group]) => ({
            label: group.label,
            rows: group.rows.sort(
                (a, b) =>
                    (a.order ?? NO_ORDINAL) - (b.order ?? NO_ORDINAL) ||
                    (a.variantOrder ?? 0) - (b.variantOrder ?? 0) ||
                    compareNames(a.name, b.name)
            ),
        }));
    return [...breathingGroups, ...groupTechniques(otherRows)];
}
/**
 * Linhas do catálogo das Respirações ativas (Formas que nenhum Item cobre). `pdr` é o PDR atual: marca quais
 * níveis a Forma consegue pagar. Pura: a ficha e o Diário J usam a mesma regra.
 */
export function catalogRowsOf(d = {}, pdr = 0, { sistema = null, rodada = 0 } = {}) {
    // Custo que o nível de fato cobra: com a Concentração Total (L304-L313) vale o desconto; sem sistema, o custo do catálogo.
    const custoDo = (l) =>
        sistema
            ? custoComConcentracao(sistema, {
                  custoBase: l.cost,
                  nivelForma: l.level,
                  rodada,
              }).custo
            : l.cost;
    const sides = [
        {
            source: d.breathing,
            level: d.breathingLevel,
            secondary: false,
        },
        {
            source: d.secondaryBreathing,
            level: d.secondaryLevel,
            secondary: true,
        },
    ];
    return sides
        .filter(({ source }) => source)
        .filter(({ source, secondary }) => !secondary || source.key !== d.breathing?.key)
        .flatMap(({ source, level, secondary }) => {
            const forms = formsFor(source, level);
            // A ordem do catálogo também conta passivas sem numeral, como no pareamento do compêndio.
            const passives = forms.filter((f) => /^Passiva\b/i.test(f.name));
            return forms
                .filter((f) => !f.passive)
                .map((f) => ({
                    id: f.id,
                    name: f.name,
                    nameJp: f.nameJp,
                    order:
                        f.order && f.order - passives.filter((passive) => passive.order < f.order).length,
                    ...CATALOG_FORM_ORDER.get(f.id),
                    breathing: source.key ?? '',
                    secondary,
                    unlocked: f.unlocked,
                    req: f.requiredBreathingLevel,
                    levels:
                        f.available.length > 1
                            ? `${f.available[0].level}–${f.entry.level}`
                            : f.entry
                              ? String(f.entry.level)
                              : '—',
                    cost:
                        f.available.length > 1
                            ? `${Math.min(...f.available.map((l) => l.cost))}–${Math.max(...f.available.map((l) => l.cost))}`
                            : (f.entry?.cost ?? '—'),
                    damage: damageLabel(f.entry?.damage) || '—',
                    effect: formEffectLine(f, f.entry),
                    detail: f.description || f.entry?.effect || '',
                    // Ação do nível mais alto disponível (Hemodiálise ganha Reação no nível 3, breathing.mjs formActionAt).
                    action: (() => {
                        const acao = formActionAt(f, f.entry);
                        return acao?.keys?.length ? acao.label : '—';
                    })(),
                    affordable: f.available.some((l) => pdr >= custoDo(l)),
                }));
        });
}
