/**
 * Gerador das Formas como Itens a partir das fichas de Respiração (plans/docs-sistema/03 - Respirações).
 *
 * Contrato:
 * - Cada linha de conteúdo cai em um Item (texto) ou em uma seção pulada com intervalo de linhas (`skipped`).
 *   tests/formas-items.test.mjs confere a cobertura linha a linha, sem depender deste módulo.
 * - Nível abre na linha "Nível N" e fecha na primeira linha com custo em negrito ("**N PDR**"). O texto depois
 *   do custo na mesma linha vai para a nota da Forma; parágrafos depois do fechamento também.
 * - PDR vem só do custo em negrito. Sem custo em negrito, `pdr` fica null e a lista `pdrMissing` mostra o caso.
 * - Campos tipados vêm só de tools/lib/formas-curation.mjs. Sem curadoria: `mechanic: 'texto'` e texto literal.
 * - Lacuna ("Não é possível utilizar/usar"): `gap: 'intencional'`, mecânica nula, nunca preenchida.
 * - Catálogo casa por `matchForms` do parser (nome e FORM_ALIASES); divergências são listadas, não escondidas.
 */
import { compendioId } from './compendio.mjs';
import { LEVEL_NUMBERS, MANEUVER_KEYS } from '../../module/core/forms-item.mjs';
import { matchForms, norm, parseSheet } from '../../tests/helpers/breathing-sheet-parser.mjs';

/** Primeiro lote, na ordem do operador: arquivo da ficha e nome de exibição. */
export const BATCH_ONE = Object.freeze([
    { key: 'vento', file: 'Respiração do Vento.md', name: 'Vento' },
    { key: 'chamas', file: 'Respiração da Chamas.md', name: 'Chamas' },
    { key: 'neve', file: 'Respiração da Neve.md', name: 'Neve' },
    { key: 'nevasca', file: 'Respiração da Nevasca.md', name: 'Nevasca' },
    { key: 'pedra', file: 'Respiração da Pedra.md', name: 'Pedra' },
    { key: 'metal', file: 'Respiração do Metal.md', name: 'Metal' },
    { key: 'sangue', file: 'Respiração do Sangue.md', name: 'Sangue' },
    { key: 'nevoa', file: 'Respiração da Névoa.md', name: 'Névoa' },
]);

// "Nível 1 -", "Nível 1–3", "Níveis 1 a 4". Hífen depois do número não vira faixa ("Nível 1 - 2d6").
const LEVEL_RE = /^n[ií]ve(?:l|is)\s+(\d)\s*[º°ª]?(?:\s*(?:a|e|–)\s*(\d)(?!\d|d))?(?=\s|[.:,;]|$|-)/i;
const UNAVAILABLE = /n.o é poss.vel (?:utilizar|usar)/i;
const UNLOCK_RE = /n[ií]vel\s+(\d)\s+de\s+respira/i;
const VARIANT_RE = /^(?:\d+\s*[º°ª]?\s*)?(?:uso|varia[cç].o|modo|modalidade)\b/i;
const NUMBERED_RE = /^(\d+)\s*[º°ª]\s*(?:(?:estilo|forma)\s*[-–—:]\s*)?(.+)$/i;
const MANEUVER_RE = /tipo de manobra/i;
// Custo: negrito com PDR ("**4 PDR.**") ou rótulo "**Custo ...:** N PDR" (Sangue, Pedra). Fecha o nível.
const COST_RE = /\*\*[^*]*?\bPDR\b[^*]*?\*\*|\*\*Custo[^*\n]*\*\*[^\n]*?\d+\s*PDR\b/i;
const TITLE_ONLY_RE = /^\s*(?:[-•]\s+)?\*\*[^*]+\*\*\s*$/;
// Seções que não viram Item: lore, exemplos, índices e histórico. Ficam listadas em `skipped`.
const SKIP_KINDS = new Set(['introducao', 'notas', 'exemplo', 'indice', 'resumo', 'referencia']);

/** Texto da ficha em uma linha: sem markdown, sem marcador de lista. */
export const plainLine = (raw) =>
    String(raw)
        .replace(/\*+/g, '')
        .replace(/`|<br\s*\/?>/g, ' ')
        .replace(/^\s*(?:#+\s*|>\s*|[-•]\s+)/, '')
        .replace(/\s+/g, ' ')
        .trim();

export const slugOf = (text) =>
    text
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim()
        .replace(/ /g, '-');

const headingDepth = (raw) => {
    const m = /^(#{1,3})\s/.exec(raw);
    return m ? m[1].length : 0;
};
const isContent = (row) => row.raw.trim() !== '' && !headingDepth(row.raw) && row.raw.trim() !== '---';

/**
 * Corta a ficha em frontmatter (fora do texto), intro, seções (H1/H2) e subseções (H3).
 * Cada seção guarda `end` (última linha que lhe pertence), para a lista de pulados e a cobertura.
 */
export function scanSheet(source) {
    const all = source
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((raw, i) => ({ n: i + 1, raw }));
    let rows = all;
    const frontmatter = [];
    if (all[0]?.raw.trim() === '---') {
        const close = all.findIndex((r, i) => i > 0 && r.raw.trim() === '---');
        if (close > 0) {
            frontmatter.push({ from: 1, to: close + 1 });
            rows = all.slice(close + 1);
        }
    }
    const headings = rows.filter((r) => headingDepth(r.raw)).map((r) => ({ n: r.n, d: headingDepth(r.raw) }));
    const lastLine = rows.length ? rows[rows.length - 1].n : 0;
    const endAt = (line, depth) => (headings.find((h) => h.n > line && h.d <= depth)?.n ?? lastLine + 1) - 1;
    const intro = [];
    const sections = [];
    let section = null;
    let sub = null;
    for (const row of rows) {
        const d = headingDepth(row.raw);
        if (d === 1 || d === 2) {
            // H1 vai até o próximo título de qualquer nível (o H2 seguinte é outra seção); H2 vai até o próximo H1/H2.
            section = { depth: d, title: plainLine(row.raw), line: row.n, end: endAt(row.n, d === 1 ? 3 : d), rows: [], subs: [] };
            sections.push(section);
            sub = null;
            continue;
        }
        if (d === 3 && section) {
            sub = { depth: 3, title: plainLine(row.raw), line: row.n, end: endAt(row.n, 3), rows: [] };
            section.subs.push(sub);
            continue;
        }
        if (!section) intro.push(row);
        else (sub ?? section).rows.push(row);
    }
    return { intro, sections, rows, frontmatter };
}

/** Texto de um conjunto de linhas: sem títulos, separadores e linhas em branco. */
const sectionExtent = (sec) => Math.max(sec.end, ...sec.subs.map((s) => s.end));

const textOf = (rows) =>
    rows
        .filter(isContent)
        .map((r) => plainLine(r.raw))
        .filter(Boolean)
        .join(' ');

/**
 * Separa um trecho em níveis, lacunas, a linha de manobra e o resto.
 * Nível abre na linha "Nível N" e fecha no primeiro custo em negrito. Lacuna fecha na própria linha.
 * Linha sem "Nível" fora de nível aberto vai para o resto (nota). `consumed` = linhas usadas por algum nível.
 */
export function splitLevels(rows) {
    const levelRows = new Map();
    const consumed = new Set();
    const tailOf = new Map();
    const gaps = new Set();
    const starts = new Map();
    let maneuverRow = null;
    let open = [];
    for (const row of rows) {
        if (!isContent(row)) continue;
        const text = plainLine(row.raw);
        if (MANEUVER_RE.test(row.raw)) {
            maneuverRow = row;
            open = [];
            continue;
        }
        let targets;
        const m = LEVEL_RE.exec(text);
        if (m) {
            const from = Number(m[1]);
            const to = m[2] ? Number(m[2]) : from;
            targets = LEVEL_NUMBERS.filter((l) => l >= from && l <= to);
            for (const l of targets) starts.set(l, (starts.get(l) ?? 0) + 1);
        } else {
            if (!open.length) continue;
            targets = open;
        }
        const gap = Boolean(m) && UNAVAILABLE.test(text);
        if (gap) targets.forEach((l) => gaps.add(l));
        const cost = costOf(row.raw);
        const cut = cost ? cost.index + cost.text.length : row.raw.length;
        const head = row.raw.slice(0, cut);
        for (const l of targets) levelRows.set(l, [...(levelRows.get(l) ?? []), { head: plainLine(head), raw: head }]);
        consumed.add(row);
        const tail = plainLine(row.raw.slice(cut)).replace(/^[.;,\s]+$/, '');
        if (tail) tailOf.set(row, tail);
        // Título sozinho em negrito abre o nível até o custo; linha inline ou lacuna fecha na própria linha.
        if (m) open = TITLE_ONLY_RE.test(row.raw) && !cost && !gap ? targets : [];
        else if (cost) open = [];
    }
    return { levelRows, consumed, tailOf, gaps, starts, maneuverRow, hasLevels: levelRows.size > 0 };
}

/** Texto do trecho sem os níveis: linha consumida contribui só com o que vem depois do custo. */
function noteOf(rows, split) {
    return rows
        .filter(isContent)
        .map((r) => (split.consumed.has(r) ? (split.tailOf.get(r) ?? '') : plainLine(r.raw)))
        .filter(Boolean)
        .join(' ');
}

/**
 * Custo de uma linha. Prioridade: negrito que é só "N PDR" (o último da linha, onde o custo fica).
 * Senão, o regex antigo (negrito com "PDR" ou "**Custo ...** ... N PDR"). Sem essa prioridade, um negrito
 * que começa antes e fecha depois do custo engole "1 PDR" de uma frase (Neve 6ª, nível 3).
 */
const PURE_COST_RE = /\*\*\s*(\d+)\s*PDR\b[^*]*\*\*/g;
function costOf(raw) {
    let pure = null;
    for (const m of raw.matchAll(PURE_COST_RE)) pure = m;
    if (pure) return { index: pure.index, text: pure[0], pdr: Number(pure[1]) };
    const m = COST_RE.exec(raw);
    if (!m) return null;
    const n = /(\d+)\s*PDR\b/.exec(m[0]);
    return { index: m.index, text: m[0], pdr: n ? Number(n[1]) : null };
}

/** PDR do custo: o do primeiro trecho que tem custo. */
export function pdrFromBold(raws) {
    for (const raw of raws) {
        const cost = costOf(raw);
        if (cost) return cost.pdr;
    }
    return null;
}

/** "Ataque ou Reação" → {label, mode: 'or', keys}. Lê só as palavras de manobra, não o efeito. */
export function parseManeuver(label) {
    const WORDS = [
        ['única', /ú?nica/i],
        ['reação', /rea[cç][aã]o|rea[cç][oõ]es/i],
        ['ataque', /ataque/i],
        ['especial', /especial/i],
        ['sequência', /sequ[eê]ncia/i],
        ['passiva', /passiva/i],
        ['completa', /completa/i],
        ['movimento', /movimento/i],
    ];
    const found = [];
    for (const [key, re] of WORDS) {
        const m = re.exec(label);
        if (m) found.push([m.index, key]);
    }
    const keys = [...new Set(found.sort((a, b) => a[0] - b[0]).map(([, k]) => k))];
    if (!keys.length) throw new Error(`manobra sem chave conhecida: "${label}"`);
    for (const k of keys) if (!MANEUVER_KEYS.includes(k)) throw new Error(`chave fora do enum: ${k}`);
    const mode = /\bou\b|\//i.test(label) ? 'or' : keys.length > 1 ? 'and' : 'one';
    return { label, mode, keys };
}

// `\W` não serve aqui: em JS sem flag unicode ele engole "Ú" de "Única". Pula só ":", "*" e espaço.
const maneuverLabelOf = (row) => plainLine(row.raw.replace(/^.*?tipo de manobra[:\s*]*/i, '')).replace(/\.$/, '').trim();

const emptyLevel = (level, extra = {}) => ({
    level,
    gap: '',
    pdr: null,
    mechanic: 'texto',
    damage: '',
    damageTypes: [],
    test: '',
    apply: '',
    buff: '',
    resource: '',
    limits: '',
    note: '',
    ...extra,
});

/** Quatro níveis a partir de um trecho. Curadoria por nível entra por cima e é conferida contra o custo escrito. */
function buildLevels(split, cur, where, sharedPdr, pdrMissing) {
    return LEVEL_NUMBERS.map((level) => {
        const entries = split.levelRows.get(level) ?? [];
        const text = entries.map((e) => e.head).join(' ');
        if (split.gaps.has(level)) {
            if (cur[level]?.mechanic) throw new Error(`${where} nível ${level} é lacuna e tem mecânica curada`);
            return emptyLevel(level, { gap: 'intencional', mechanic: null, note: text });
        }
        const written = entries.length ? pdrFromBold(entries.map((e) => e.raw)) : null;
        const spec = cur[level] ?? {};
        if (typeof spec.pdr === 'number' && written !== null && spec.pdr !== written)
            throw new Error(`${where} nível ${level}: PDR curado ${spec.pdr} diverge da ficha (${written})`);
        const pdr = spec.pdr !== undefined ? spec.pdr : (written ?? sharedPdr);
        // Nulo só é aceito quando a curadoria o declara (custo variável ou manutenção no texto).
        if (pdr === null && spec.pdr === undefined && entries.length) pdrMissing.push(`${where} nível ${level}`);
        return emptyLevel(level, {
            pdr,
            mechanic: spec.mechanic ?? 'texto',
            damage: spec.damage ?? '',
            damageTypes: spec.damageTypes ?? [],
            test: spec.test ?? '',
            apply: spec.apply ?? '',
            buff: spec.buff ?? '',
            resource: spec.resource ?? '',
            limits: spec.limits ?? '',
            note: text,
        });
    });
}

/** Tipo da passiva/seção: curadoria primeiro, depois o título. Padrão é regra. */
export function passiveKind(title, override) {
    if (override) return override;
    if (/passiva/i.test(title)) return 'passiva';
    if (/status|estado/i.test(title)) return 'estado';
    if (/pactos?|formas da respira/i.test(title)) return 'indice';
    if (/exemplo/i.test(title)) return 'exemplo';
    if (/resumo|tabela/i.test(title)) return 'resumo';
    if (/notas|hist[óo]rico|revis|fontes/i.test(title)) return 'notas';
    if (/identidade|refer[eê]ncia/i.test(title)) return 'referencia';
    if (/t[eé]cnica|suprema/i.test(title)) return 'tecnica';
    if (/introdu/i.test(title)) return 'introducao';
    return 'regra';
}

/**
 * Gera os Itens de uma Respiração. `curation` vem de formas-curation.mjs:
 * forms (por ordinal), passives (por título), combos (por seção ou linhas), carve (recorte por intervalo).
 */
export function buildBreathing({ key, name, file, source, curation = {}, catalogForms = [] }) {
    const scan = scanSheet(source);
    const sheet = (line) => `${file}:${line}`;
    const formId = (ordinal) => compendioId('formas.form', `${key}.${ordinal}`);
    const seen = new Map();
    const uniqueId = (ns, base) => {
        const k = `${ns}|${base}`;
        const n = seen.get(k) ?? 0;
        seen.set(k, n + 1);
        return compendioId(`formas.${ns}`, `${key}.${base}${n ? `.${n}` : ''}`);
    };
    const comboSpecs = curation.combos ?? [];
    const comboSections = new Set(comboSpecs.filter((c) => c.section).map((c) => c.section));
    const carveSpecs = curation.carve ?? [];
    const inCarve = (n) => carveSpecs.some((c) => n >= c.from && n <= c.to);
    const ownedBy = (rows) => rows.filter((r) => !inCarve(r.n));

    const items = [];
    const skipped = [];
    const divergences = [];
    const unlockDiffers = [];
    const pdrMissing = [];

    if (scan.frontmatter.length) {
        const f = scan.frontmatter[0];
        skipped.push({ title: 'Frontmatter da ficha', kind: 'frontmatter', from: f.from, to: f.to });
    }

    // Catálogo: casa por nome e alias do parser. Divergências entram na lista, com o tipo.
    if (!catalogForms.length) {
        divergences.push({ key, ordinal: null, sheet: null, catalog: null, catalogId: '', kind: 'catálogo sem esta Respiração' });
    }
    const match = catalogForms.length
        ? matchForms(catalogForms, parseSheet(source))
        : { pairs: [], extra: [], missing: [] };
    const catalogIdByOrder = new Map(
        match.pairs.filter((p) => p.section.kind === 'forma').map((p) => [p.section.order, p.form.id]),
    );
    for (const p of match.pairs) {
        if (p.section.kind !== 'forma') continue;
        if (norm(p.form.name) !== norm(p.section.name)) {
            divergences.push({ key, ordinal: p.section.order, sheet: p.section.name, catalog: p.form.name, catalogId: p.form.id, kind: 'nome diferente' });
        }
    }
    for (const c of match.extra) divergences.push({ key, ordinal: null, sheet: null, catalog: c.name, catalogId: c.id, kind: 'só no catálogo' });
    for (const s of match.missing) divergences.push({ key, ordinal: s.order, sheet: s.name, catalog: null, catalogId: '', kind: 'só na ficha' });

    let firstH1 = true;
    let passiveOrder = 0;
    for (const sec of scan.sections) {
        const isFirstTitle = sec.depth === 1 && firstH1;
        if (sec.depth === 1) firstH1 = false;
        if (comboSections.has(sec.title)) continue;
        if (inCarve(sec.line)) continue;
        if (isFirstTitle) {
            skipped.push({ title: sec.title, kind: 'introducao', from: sec.line, to: sectionExtent(sec) });
            continue;
        }
        const hasText = sec.rows.some(isContent) || sec.subs.some((s) => s.rows.some(isContent));
        const num = NUMBERED_RE.exec(sec.title);
        // Numerada com "Tipo de Manobra: Passiva" é passiva (ex.: 3º Estilo - Esquentar), não Forma.
        const manLine = sec.rows.find((r) => MANEUVER_RE.test(r.raw));
        const isPassivaManeuver = Boolean(manLine) && /passiva/i.test(manLine.raw);
        if (num && sec.depth === 2 && !isPassivaManeuver) {
            items.push(buildForm(Number(num[1]), num[2], sec));
            continue;
        }
        // Título sem texto próprio (ex.: H1 de agrupamento): fica listado como pulado, para a cobertura.
        if (!hasText) {
            skipped.push({ title: sec.title, kind: 'titulo', from: sec.line, to: sectionExtent(sec) });
            continue;
        }
        const kind = passiveKind(sec.title, curation.passives?.[sec.title]?.kind ?? (isPassivaManeuver ? 'passiva' : undefined));
        if (SKIP_KINDS.has(kind)) {
            skipped.push({ title: sec.title, kind, from: sec.line, to: sectionExtent(sec) });
            continue;
        }
        passiveOrder += 1;
        items.push({
            type: 'breathing-passive',
            id: uniqueId('passive', slugOf(sec.title) || `secao-${sec.line}`),
            name: sec.title,
            system: {
                breathing: key,
                order: passiveOrder,
                name: sec.title,
                nameJp: '',
                sheet: sheet(sec.line),
                kind,
                note: textOf(ownedBy(sec.rows)),
                effects: sec.subs
                    .filter((s) => !inCarve(s.line))
                    .map((s) => ({ name: s.title, note: textOf(ownedBy(s.rows)) })),
                uncertain: curation.passives?.[sec.title]?.uncertain ?? [],
            },
        });
    }

    // Recorte: passiva que a ficha põe dentro de outra seção. O título (H3 na linha `from`) vira o nome;
    // seções e subseções que começam depois dele, até `to`, viram efeitos.
    carveSpecs.forEach((c, idx) => {
        const nested = [...scan.sections, ...scan.sections.flatMap((s) => s.subs)].filter((x) => x.line > c.from && x.line <= c.to);
        const nestedRows = new Set(nested.flatMap((x) => x.rows));
        const headRows = scan.rows.filter((r) => r.n >= c.from && r.n <= c.to && !nestedRows.has(r) && !headingDepth(r.raw));
        items.push({
            type: 'breathing-passive',
            id: uniqueId('passive', slugOf(c.name)),
            name: c.name,
            system: {
                breathing: key,
                order: 100 + idx,
                name: c.name,
                nameJp: '',
                sheet: sheet(`${c.from}-${c.to}`),
                kind: c.kind ?? 'passiva',
                note: textOf(headRows),
                effects: nested.map((x) => ({ name: x.title, note: textOf(x.rows) })),
                uncertain: c.uncertain ?? [],
            },
        });
    });

    comboSpecs.forEach((c, idx) => {
        const sec = c.section ? scan.sections.find((s) => s.title === c.section) : null;
        if (c.section && !sec) throw new Error(`${key}: seção de combo não encontrada: "${c.section}"`);
        const rows = sec ? [...sec.rows, ...sec.subs.flatMap((s) => s.rows)] : scan.rows.filter((r) => (c.lines ?? []).includes(r.n));
        const lineRefs = c.lines?.length ? c.lines : sec ? [sec.line] : [];
        items.push({
            type: 'form-combo',
            id: uniqueId('combo', slugOf(c.name)),
            name: c.name,
            system: {
                breathing: key,
                order: idx + 1,
                name: c.name,
                sheet: `${file}:${lineRefs.join(',')}`,
                steps: c.steps.map((s) => ({ form: formId(s.order), role: s.role ?? '', note: '' })),
                fixedCost: c.fixedCost ?? null,
                costUnit: c.costUnit ?? '',
                limit: c.limit ?? '',
                requires: c.requires ?? '',
                finisher: c.finisher ?? '',
                note: c.note ?? textOf(rows),
                uncertain: c.uncertain ?? [],
            },
        });
    });

    function buildForm(ordinal, shortName, sec) {
        const cur = curation.forms?.[ordinal] ?? {};
        const body = ownedBy(sec.rows);
        const variantSubs = sec.subs.filter((s) => VARIANT_RE.test(s.title) && !inCarve(s.line));
        const effectSubs = sec.subs.filter((s) => !VARIANT_RE.test(s.title) && !inCarve(s.line));

        // Níveis: do primeiro trecho da Forma que os tem (corpo, depois variantes, depois efeitos).
        const scopes = [body, ...variantSubs.map((v) => ownedBy(v.rows)), ...effectSubs.map((e) => ownedBy(e.rows))];
        const holderRows = scopes.find((rows) => splitLevels(rows).hasLevels) ?? null;
        const split = splitLevels(holderRows ?? body);
        const maneuverRow = splitLevels(body).maneuverRow ?? variantSubs.map((v) => splitLevels(ownedBy(v.rows)).maneuverRow).find(Boolean) ?? null;
        let maneuver;
        if (cur.maneuver) {
            maneuver = { label: cur.maneuver.label, mode: cur.maneuver.mode, keys: cur.maneuver.keys };
        } else {
            if (!maneuverRow) throw new Error(`${key} ${ordinal}ª Forma sem "Tipo de Manobra" (linha ${sec.line})`);
            maneuver = parseManeuver(maneuverLabelOf(maneuverRow));
        }
        // Custo em negrito de Forma sem níveis (ex.: "**Custo único: 4 PDR.**"): vale para os quatro.
        const sharedPdr = holderRows ? null : pdrFromBold(body.filter(isContent).map((r) => r.raw));
        const levelCur = cur.shared ? Object.fromEntries(LEVEL_NUMBERS.map((l) => [l, cur.shared])) : (cur.levels ?? {});
        const where = `${key} ${ordinal}ª`;
        const levels = buildLevels(split, levelCur, where, sharedPdr, pdrMissing);
        const levelsShared = !holderRows;
        // Dois blocos de níveis com o mesmo número na mesma Forma (ex.: dois modos): texto junto, PDR do 1º.
        const derivedUncertain = [...split.starts.values()].some((n) => n > 1)
            ? ['dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto']
            : [];

        const variants = variantSubs.map((v, i) => {
            const rows = ownedBy(v.rows);
            const vSplit = splitLevels(rows);
            const vManeuver = vSplit.maneuverRow ? parseManeuver(maneuverLabelOf(vSplit.maneuverRow)) : maneuver;
            return {
                label: v.title,
                maneuver: vManeuver,
                // Variante sem nível na ficha tem quatro níveis "texto" com nota vazia: o texto está em `note`.
                levels: buildLevels(vSplit, cur.variants?.[i]?.levels ?? {}, `${where} ${v.title}`, null, pdrMissing),
                note: noteOf(rows, vSplit),
            };
        });

        // Desbloqueio dito na ficha ("Nível N de Respiração"). Divergência do primeiro nível disponível é listada.
        // Só corpo e variantes: "Nível 3 de Respiração" dentro de um efeito fala do efeito, não da Forma.
        const stated = [body, ...variantSubs.map((v) => v.rows)]
            .flat()
            .filter(isContent)
            .map((r) => UNLOCK_RE.exec(plainLine(r.raw)))
            .find(Boolean);
        const firstAvailable = levels.find((l) => l.gap === '')?.level ?? 1;
        const required = cur.requiredBreathingLevel ?? (stated ? Number(stated[1]) : firstAvailable);
        if (required !== firstAvailable) unlockDiffers.push({ ordinal, required, firstAvailable, sheet: sheet(sec.line) });

        return {
            type: 'form',
            id: formId(ordinal),
            name: sec.title,
            system: {
                breathing: key,
                catalogId: catalogIdByOrder.get(ordinal) ?? '',
                order: ordinal,
                name: shortName,
                nameJp: '',
                sheet: sheet(sec.line),
                maneuver,
                requiredBreathingLevel: required,
                levelsShared,
                note: noteOf(body, split),
                levels,
                variants,
                effects: effectSubs.map((e) => ({ name: e.title, note: noteOf(ownedBy(e.rows), split) })),
                uncertain: [...(cur.uncertain ?? []), ...derivedUncertain],
            },
        };
    }

    const forms = items.filter((i) => i.type === 'form').sort((a, b) => a.system.order - b.system.order);
    const others = items.filter((i) => i.type !== 'form');
    const all = [...forms, ...others];
    const uncertain = all.flatMap((it) => it.system.uncertain.map((u) => ({ item: it.name, sheet: it.system.sheet, text: u })));
    return {
        items: all,
        skipped,
        divergences,
        unlockDiffers,
        pdrMissing,
        uncertain,
        /** Linhas de conteúdo da ficha, para a cobertura (sem frontmatter). */
        contentRows: scan.rows.filter(isContent),
    };
}
