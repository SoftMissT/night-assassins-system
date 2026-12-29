/**
 * Auditoria Formas (fase 0): fichas de plans/docs-sistema x module/catalogs/breathings.json.
 * Só lê. Uso:
 *   node tools/audit-formas.mjs          grava o relatório Markdown (REPORT_PATH)
 *   node tools/audit-formas.mjs --dry    só imprime o resumo, não grava nada
 *   node tools/audit-formas.mjs --json   imprime a auditoria inteira em JSON, não grava nada
 *
 * O texto da ficha é literal. O que o leitor não entende sai como "incerto", com arquivo e linha.
 * Lacuna de nível na ficha é decisão do operador (intencional); defeito é só o que o catálogo perdeu.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
    LEVELS,
    SHEETS_DIR,
    firstLevel,
    levelLine,
    matchForms,
    norm,
    readSheets,
    sheetsAvailable,
} from '../tests/helpers/breathing-sheet-parser.mjs';
const CATALOG_URL = new URL('../module/catalogs/breathings.json', import.meta.url);
export const REPORT_PATH = fileURLToPath(
    new URL('../docs/superpowers/specs/2026-12-25-formas-fase0-auditoria.md', import.meta.url)
);
/** Ordem do operador; as demais entram depois, por completude da ficha. */
export const PRIORITY = Object.freeze([
    'vento',
    'chamas',
    'neve',
    'nevasca',
    'pedra',
    'metal',
    'sangue',
    'nevoa',
]);
/** Estados de um nível, do ponto de vista da ficha e do catálogo. */
export const LEVEL_STATES = Object.freeze({
    ok: 'na ficha e no catálogo',
    intencional: 'intencional (doc)',
    perdeu: 'catálogo perdeu',
    amais: 'catálogo a mais',
    naoSepara: 'ficha não separa níveis',
    incerto: 'incerto',
    semFicha: 'sem ficha para comparar',
});
/** Fichas que declaram mais Formas do que as que têm seção própria. */
const DECLARED = Object.freeze({
    lobo: {
        forms: 8,
        line: 202,
    },
});
/** Combos citados fora do padrão "Combinação/Combo/Encadeamento" (linhas conferidas à mão). */
const COMBO_LINES = Object.freeze({
    eclipse: [356],
    flores: [56],
    nevasca: [239, 293, 663],
    sol: [144, 354, 384, 413],
    tormenta: [33],
});
/** Recursos próprios de cada Respiração, com os nomes usados na ficha. */
const RESOURCES = Object.freeze({
    ameixeira: ['Raízes', 'Raiz', 'Solo Sagrado', 'Vínculo das Irmãs'],
    aranha: ['Sensação de Queda'],
    chamas: ['Brasas Ardentes', 'Fogo Fátuo', 'Resfriamento'],
    corvo: ['Kasugai', 'Imitação', 'Dom Natural'],
    cristal: ['Lótus Prismática'],
    eclipse: ['Conceptáculo'],
    estrelas: ['Lucidez', 'Supernova'],
    flores: ['Pétalas', 'Pétala'],
    grama: ['Terreno Natural', 'Planície da Tranquilidade'],
    insetos: ['Ferrão'],
    lobo: ['Lobo Cinzento', 'Licantropia'],
    lua: ['Pergaminhos', 'Pergaminho'],
    luz: ['Vertigem', 'Reflexo Inalcançável'],
    macaco: ['Impulsos', 'Impulso', 'Rei dos Macacos'],
    magma: ['Magma Aderido', 'Domínio Magmático'],
    metal: ['Forja Viva', 'Temperatura', 'Metal Branco', 'Magnetismo'],
    nevasca: ['Cristais', 'Cristal', 'Fluxo Dezembro', 'Corrida do Luar'],
    neve: ['Congelar', 'Frio Extremo', 'Ressonância Glacial'],
    nevoa: ['Véu Nebuloso', 'Instinto Nebuloso'],
    pedra: ['Quebra', 'Coração da Montanha'],
    raposa: ['Olhos Escarlates', 'Véus', 'Véu'],
    sangue: ['Gotas de Vida', 'Maré Crescente', 'Banho de Sangue'],
    serpente: ['Anéis', 'Cobra Familiar'],
    sol: ['Raios de Luz', 'Raio de Luz'],
    som: ['Partitura', 'BPM'],
    sombras: ['Ceifador das Trevas'],
    sonhos: ['Cadeia Onírica', 'Sonho Profundo'],
    tartaruga: ['Anéis', 'Anel'],
    tempo: ['11 Horas'],
    tigre: ['Troféus', 'Troféu', 'Rugido da Fera'],
    tinta: ['Roleta', 'Kanji', 'Maestria'],
    tormenta: ['Pétalas', 'Pétala', 'Olho da Tormenta'],
    trovao: ['God Speed', 'Energia', 'Cor dos Raios', 'Eletrocutado'],
    vagalume: ['Centelha', 'Centelhas'],
    veneno: ['Reservatório', 'Fórmulas', 'Fórmula'],
    vento: ['Corrente', 'Furacão', 'Fôlego da Tempestade', 'Cicatrizes'],
});
/** Observações de leitura humana, sempre com a linha da ficha. */
const NOTES = Object.freeze({
    amor: [
        'Defeito grave: as 8 Formas do catálogo têm nome de Formas do Corvo; as 8 da ficha de Amor não estão no catálogo.',
    ],
    chamas: [
        'A numeração do catálogo não segue a da ficha: `chamas_01`, `_02`, `_03` são os Estilos 3º, 1º e 2º.',
    ],
    lobo: [
        'O arquivo é a ficha do familiar (L11). A seção 7 (L202) dá o nome das 8 Formas e a interação do familiar com elas; só a 4ª tem ficha completa (L260).',
        'As outras Formas estão no catálogo sem ficha para conferir texto, custo ou nível: precisam da fonte do operador.',
        'Presas Giratórias (L143) é técnica combinada do familiar, não uma Forma.',
    ],
    macaco: ['"Forma do Conselho" (L240) não tem número e fica fora da contagem.'],
    metal: [
        'O Dobro ou Nada (L147), Martelo do Julgamento (L179) e Magnetismo (L231) são passivas da Respiração; Metal Branco (L52) é Estado Supremo.',
    ],
    nevasca: [
        'Nenhuma Forma no catálogo: a ficha inteira precisa ser cadastrada.',
        'Fora da numeração: Rajada da Nevasca (L109), Fluxo Dezembro (L239), Fluxo Corrida do Luar (L293) e as regras dos Fluxos (L663).',
    ],
    nevoa: [
        '`nevoa_04` está como "Fecha" no catálogo e "Flecha" na ficha: erro de digitação do catálogo.',
    ],
    neve: ['A Passiva Congelar (L46) está no catálogo como `neve_08`; por isso 7 x 8.'],
    pedra: ['O Status de Quebra (L26) é passiva da Respiração e não está no catálogo como Forma.'],
    sangue: [
        '`sangue_05` casa com o título do arquivo, que leva à passiva Aura de Sangue (L59 em diante); não é uma Forma numerada.',
        'Banho de Sangue (L116) está fora da numeração.',
    ],
    sol: ['A 13ª (L337) exige Nível 4 na ficha; o catálogo lista os níveis 1 a 4.'],
    som: [
        'Tomorrowland (L331) é técnica final sem número.',
        'A 8ª (L307) pede Nível 4 e 100 BPM: níveis 1 a 3 ausentes por requisito.',
    ],
    tigre: [
        'A ficha tem 10 Formas; o catálogo tem 8, com nomes que não batem com nenhuma delas. `tigre_04` (O Rugido da Fera) lembra a passiva Rugido da Fera (L51).',
    ],
    vento: [
        'Sangue Especial (L28) está no catálogo como `vento_01`; Corrente do Vendaval (L48) não está.',
    ],
});
/* ------------------------------------------------------------------ leitura */
const MANOBRA_RE = /^\*\*Tipo de Manobra:\*\*\s*(.*?)\s*$/;
// Só o título ou o rótulo em negrito conta: "combinação" solta no meio do texto não é combo.
const COMBO_RE =
    /^\s*(?:#{2,6}\s.*|\*\*[^*]*)(?<!\p{L})(?:Combinaç(?:ão|ões)|Combinada|Combo|Encadeamento)(?!\p{L})/iu;
const SINERGIA_RE = /^\s*(?:#{2,6}\s|\*\*).*\bSinergia\b/i;
const BOILERPLATE_RE =
    /^(regras (gerais|complementares)|identidade|historico|exemplo|referencia rapida)/;
const clip = (text, max = 200) => {
    const clean = String(text).replace(/\*+/g, '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? `${clean.slice(0, max - 3).trimEnd()}...` : clean;
};
const wordCount = (text, term) =>
    text.match(
        new RegExp(`(?<![\\p{L}\\d])${term.replace(/[^\p{L}\d ]/gu, '\\$&')}(?![\\p{L}\\d])`, 'giu')
    )?.length ?? 0;
/** Cada seção é dona das linhas até a próxima; o leitor de fichas não conhece essa fronteira nos H1. */
function withRanges(sections, lines) {
    const starts = [...sections].sort((a, b) => a.line - b.line);
    return new Map(
        starts.map((section, i) => [
            section,
            {
                from: section.line,
                to: (starts[i + 1]?.line ?? lines.length + 1) - 1,
                h1: /^#\s/.test(lines[section.line - 1]),
            },
        ])
    );
}

function scan(lines, range, key) {
    const out = {
        maneuvers: [],
        combos: [],
        synergies: [],
        headings: [],
    };
    const extra = COMBO_LINES[key] ?? [];
    for (let n = range.from; n <= range.to; n++) {
        const line = lines[n - 1];
        const maneuver = line.match(MANOBRA_RE);
        if (maneuver)
            out.maneuvers.push({
                line: n,
                text: maneuver[1],
            });
        if (extra.includes(n) || COMBO_RE.test(line))
            out.combos.push({
                line: n,
                text: clip(line),
            });
        else if (SINERGIA_RE.test(line))
            out.synergies.push({
                line: n,
                text: clip(line),
            });
        const heading = line.match(/^#{3,6}\s+(.*)/);
        if (heading && n !== range.from)
            out.headings.push({
                line: n,
                text: clip(heading[1], 80),
            });
    }
    return out;
}
const resourcesIn = (key, text) =>
    (RESOURCES[key] ?? [])
        .map((term) => ({
            term,
            count: wordCount(text, term),
        }))
        .filter((r) => r.count);
/** Situação de cada nível só na ficha: sim, x (declarado indisponível), - (sem linha), todos, ns, ?. */
function docLevels(section, lines, range) {
    const has = (l) => section.blocks.some((b) => b.levels[l]);
    const open = (l) => section.blocks.some((b) => b.levels[l]?.available);
    const body = lines.slice(range.from, range.to);
    const lineOf = (l) => {
        for (const [i, line] of body.entries()) {
            if (levelLine(line.replace(/^\s*\|\s*/, ''))?.levels.includes(l))
                return range.from + i + 1;
        }
        return range.from;
    };
    const all = body.findIndex((line) => /\btodos os n[ií]veis\b/i.test(line));
    const cost = body.findIndex((line) => /\bcusto\b/i.test(line));
    const passive = body.findIndex((line) => /\bpassiva\b/i.test(line));
    return Object.fromEntries(
        LEVELS.map((l) => {
            if (open(l))
                return [
                    l,
                    {
                        doc: 'sim',
                        line: lineOf(l),
                    },
                ];
            if (has(l))
                return [
                    l,
                    {
                        doc: 'x',
                        line: lineOf(l),
                    },
                ];
            if (section.blocks.length)
                return [
                    l,
                    {
                        doc: '-',
                        line: range.from,
                    },
                ];
            if (all >= 0)
                return [
                    l,
                    {
                        doc: 'todos',
                        line: range.from + all + 1,
                    },
                ];
            if (section.kind !== 'forma' || passive >= 0)
                return [
                    l,
                    {
                        doc: 'ns',
                        line: range.from,
                        why: 'passiva',
                    },
                ];
            if (cost >= 0)
                return [
                    l,
                    {
                        doc: 'ns',
                        line: range.from + cost + 1,
                        why: 'custo único',
                    },
                ];
            return [
                l,
                {
                    doc: '?',
                    line: range.from,
                },
            ];
        })
    );
}
/** Junta ficha e catálogo num só estado por nível. */
export function levelState(doc, inCatalog) {
    if (doc === 'sim' || doc === 'todos') return inCatalog ? 'ok' : 'perdeu';
    if (doc === 'x' || doc === '-') return inCatalog ? 'amais' : 'intencional';
    return doc === 'ns' ? 'naoSepara' : 'incerto';
}
/* ---------------------------------------------------------------- auditoria */
/** Quanto da ficha está escrito: média, por Forma, de níveis com situação definida e ação declarada. */
function completeness(docForms, declared) {
    const total = declared ?? docForms.length;
    if (!total) return 0;
    const score = docForms.reduce((sum, form) => {
        const known =
            LEVELS.filter((l) => ['sim', 'x', 'todos'].includes(form.levels[l].doc)).length /
            LEVELS.length;
        return sum + (known + (form.maneuvers.length ? 1 : 0)) / 2;
    }, 0);
    return Math.round((score / total) * 100);
}
/** "Passiva X" no catálogo e "Passiva Especial - X" na ficha são o mesmo nome. */
const bare = (text) => norm(text).replace(/^passiva (especial |exclusiva |elemental )?/, '');
const matchType = (form, section) => {
    const doc = bare(section.name);
    const cat = bare(form.name);
    if (doc === cat) return 'exato';
    return doc.includes(cat) || cat.includes(doc) ? 'contém' : 'divergente';
};

function auditBreathing({ key, name }, forms, sheet) {
    const lines = readFileSync(SHEETS_DIR + sheet.file, 'utf8').split(/\r?\n/);
    const ranges = withRanges(sheet.sections, lines);
    const { pairs } = matchForms(forms, sheet.sections);
    const formOf = new Map(pairs.map(({ form, section }) => [section, form]));
    const describe = (section) => {
        const range = ranges.get(section);
        const form = formOf.get(section) ?? null;
        const doc = docLevels(section, lines, range);
        const inCatalog = new Set(form?.levels.map((l) => l.level));
        const levels = Object.fromEntries(
            LEVELS.map((l) => {
                const catalog = inCatalog.has(l);
                const state = levelState(doc[l].doc, catalog);
                return [
                    l,
                    {
                        ...doc[l],
                        catalog,
                        state,
                    },
                ];
            })
        );
        return {
            kind: section.kind,
            order: section.order,
            name: section.name,
            line: section.line,
            h1: range.h1,
            catalogId: form?.id ?? null,
            catalogName: form?.name ?? null,
            match: form ? matchType(form, section) : null,
            requiredCatalog: form?.requiredBreathingLevel ?? null,
            requiredDoc: range.h1 ? null : (firstLevel(section) ?? null),
            levels,
            ...scan(lines, range, key),
            resources: resourcesIn(key, lines.slice(range.from - 1, range.to).join('\n')),
        };
    };
    const sections = sheet.sections.map(describe).sort((a, b) => a.line - b.line);
    const docForms = sections.filter((s) => s.kind === 'forma');
    const matched = new Set(pairs.map((p) => p.form));
    const seen = new Map();
    for (const form of forms)
        seen.set(norm(form.name), [...(seen.get(norm(form.name)) ?? []), form.id]);
    return {
        key,
        name,
        file: sheet.file,
        rawManeuvers: lines.filter((line) => MANOBRA_RE.test(line)).length,
        docForms,
        /** Formas que a ficha declara (o Lobo só dá nome a 7 das 8). */
        docCount: DECLARED[key]?.forms ?? docForms.length,
        catalogCount: forms.length,
        others: sections.filter((s) => s.kind === 'outra' && (!s.h1 || s.catalogId)),
        sections,
        catalogOnly: forms
            .filter((f) => !matched.has(f))
            .map((f) => ({
                id: f.id,
                name: f.name,
                levels: f.levels.map((l) => l.level),
            })),
        duplicates: [...seen.values()].filter((ids) => ids.length > 1),
        completeness: completeness(docForms, DECLARED[key]?.forms),
        notes: NOTES[key] ?? [],
    };
}
/** Auditoria completa, sem escrever nada. Exige as fichas em plans/docs-sistema. */
export function audit() {
    const catalog = JSON.parse(readFileSync(CATALOG_URL, 'utf8'));
    const sheets = readSheets(catalog.breathings);
    const missingSheets = catalog.breathings.filter((b) => !sheets.get(b.key)).map((b) => b.key);
    const breathings = catalog.breathings
        .filter((b) => sheets.get(b.key))
        .map((b) => auditBreathing(b, catalog.forms[b.key] ?? [], sheets.get(b.key)));
    // Nome só do catálogo que é título de outra ficha = Forma cadastrada na Respiração errada.
    for (const b of breathings)
        for (const form of b.catalogOnly)
            form.foundIn = breathings
                .filter((o) => o !== b)
                .flatMap((o) =>
                    o.sections
                        .filter((s) => !s.h1 && bare(s.name) === bare(form.name))
                        .map((s) => ({
                            key: o.key,
                            file: o.file,
                            line: s.line,
                        }))
                );
    const pending = (b) => b.catalogOnly.length + b.docForms.filter((s) => !s.catalogId).length;
    const rank = (b) => (PRIORITY.includes(b.key) ? PRIORITY.indexOf(b.key) : PRIORITY.length);
    const order = [...breathings]
        .sort(
            (a, b) =>
                rank(a) - rank(b) ||
                b.completeness - a.completeness ||
                pending(a) - pending(b) ||
                a.key.localeCompare(b.key)
        )
        .map((b) => b.key);
    return {
        breathings,
        order,
        missingSheets,
        totals: summarize(catalog, breathings),
    };
}

function summarize(catalog, breathings) {
    const sections = breathings.flatMap((b) => b.sections);
    const pairs = sections.filter((s) => s.catalogId);
    const docForms = breathings.flatMap((b) => b.docForms);
    const states = Object.fromEntries(Object.keys(LEVEL_STATES).map((k) => [k, 0]));
    for (const pair of pairs) for (const l of LEVELS) states[pair.levels[l].state]++;
    const catalogOnly = breathings.flatMap((b) => b.catalogOnly);
    states.semFicha = catalogOnly.length * LEVELS.length;
    const docOnly = docForms.filter((s) => !s.catalogId);
    return {
        sheets: breathings.length,
        catalogBreathings: Object.keys(catalog.forms).length,
        catalogForms: Object.values(catalog.forms).flat().length,
        docForms: docForms.length,
        pairs: pairs.length,
        pairsWithForm: pairs.filter((s) => s.kind === 'forma').length,
        pairsWithOther: pairs.filter((s) => s.kind !== 'forma').length,
        docOnly: docOnly.length,
        docOnlyInCatalogued:
            docOnly.length - emptyOnes(breathings).flatMap((b) => b.docForms).length,
        catalogOnly: catalogOnly.length,
        divergentNames: pairs.filter((s) => s.match === 'divergente').length,
        formsWithGaps: pairs.filter((s) => LEVELS.some((l) => s.levels[l].state === 'intencional'))
            .length,
        docOnlyGaps: docOnly.flatMap((s) => LEVELS.filter((l) => 'x-'.includes(s.levels[l].doc)))
            .length,
        requiredMismatch: pairs.filter(
            (s) => s.requiredDoc && s.requiredCatalog && s.requiredDoc !== s.requiredCatalog
        ).length,
        states,
    };
}
const emptyOnes = (breathings) => breathings.filter((b) => !b.catalogCount);
/* ---------------------------------------------------------------- relatório */
const cell = (text) => String(text).replace(/\|/g, '\\|');
const row = (...cells) => `| ${cells.map(cell).join(' | ')} |`;
const table = (head, rows) => [row(...head), `|${head.map(() => '---').join('|')}|`, ...rows, ''];
const LEVEL_MARK = {
    sim: 'sim',
    x: 'indisponível',
    '-': 'sem linha',
    todos: 'sim (todos)',
    ns: 'não separa',
    '?': 'incerto',
};
const shortLevels = (levels) =>
    LEVELS.map(
        (l) =>
            ({
                sim: l,
                todos: l,
                x: 'x',
                '-': '-',
                ns: 'n',
                '?': '?',
            })[levels[l].doc]
    ).join(' ');
const catalogLevels = (s) =>
    s.catalogId ? LEVELS.map((l) => (s.levels[l].catalog ? l : 'x')).join(' ') : 'fora';
const gapText = (s) => {
    const byState = {};
    for (const l of LEVELS) (byState[s.levels[l].state] ??= []).push(l);
    if (!s.catalogId) {
        const gaps = LEVELS.filter((l) => 'x-'.includes(s.levels[l].doc));
        return gaps.length ? `N${gaps.join(', N')}: intencional (doc)` : 'sem lacuna na ficha';
    }
    const parts = Object.entries(byState)
        .filter(([state]) => state !== 'ok')
        .map(([state, ls]) =>
            state === 'naoSepara'
                ? `${LEVEL_STATES[state]} (${s.levels[1].why})`
                : `N${ls.join(', N')}: ${LEVEL_STATES[state]}`
        );
    return parts.length ? parts.join('; ') : 'ok';
};
const maneuverText = (s) => s.maneuvers.map((m) => m.text).join(' / ') || 'não declarado';
const label = (s) => `${s.kind === 'forma' ? `${s.order}ª ` : ''}${s.name}`;
const resourceText = (s) => s.resources.map((r) => `${r.term} (${r.count})`).join(', ') || '-';

function detail(b, full) {
    const out = [`### ${b.name} (\`${b.key}\`)`, ''];
    out.push(
        `Ficha: \`${b.file}\`. Formas: ${b.docCount} na ficha, ${b.catalogCount} no catálogo.`,
        ''
    );
    for (const note of b.notes) out.push(`- ${note}`);
    if (b.notes.length) out.push('');
    const listed = b.sections.filter((s) => s.kind === 'forma' || s.catalogId);
    out.push(
        ...table(
            [
                'Linha',
                'Ficha',
                'Catálogo',
                'Níveis ficha',
                'Níveis catálogo',
                'Lacuna',
                'Tipo de Manobra',
                'Recursos citados',
            ],
            listed.map((s) =>
                row(
                    `L${s.line}`,
                    label(s),
                    s.catalogId
                        ? `\`${s.catalogId}\`${s.match === 'exato' ? '' : ` ${s.catalogName}`}`
                        : 'ausente',
                    shortLevels(s.levels),
                    catalogLevels(s),
                    gapText(s),
                    maneuverText(s),
                    resourceText(s)
                )
            )
        )
    );
    if (b.catalogOnly.length) {
        out.push('Só no catálogo:', '');
        for (const f of b.catalogOnly) {
            const where = f.foundIn.map((w) => `\`${w.file}\` L${w.line}`).join(', ');
            out.push(
                `- \`${f.id}\` ${f.name} (níveis ${f.levels.join(', ')})${where ? `: é título de ${where}` : ''}`
            );
        }
        out.push('');
    }
    if (full) {
        out.push('Nível a nível, com a linha da ficha:', '');
        out.push(
            ...table(
                ['Forma', ...LEVELS.map((l) => `Nível ${l}`)],
                listed.map((s) =>
                    row(
                        label(s),
                        ...LEVELS.map(
                            (l) => `${LEVEL_MARK[s.levels[l].doc]} (L${s.levels[l].line})`
                        )
                    )
                )
            )
        );
        const own = listed.filter((s) => s.headings.length);
        if (own.length) {
            out.push('Partes próprias dentro de cada Forma (subtítulos da ficha):', '');
            for (const s of own)
                out.push(
                    `- ${label(s)}: ${s.headings.map((h) => `${h.text} (L${h.line})`).join('; ')}`
                );
            out.push('');
        }
    }
    const systems = b.others.filter((s) => !s.catalogId && !BOILERPLATE_RE.test(norm(s.name)));
    if (systems.length) {
        out.push('Passivas, estados e recursos fora das Formas:', '');
        for (const s of systems) {
            const parts = full ? s.headings.map((h) => `${h.text} (L${h.line})`).join('; ') : '';
            out.push(
                `- ${s.name} (L${s.line})${s.maneuvers.length ? `, ${maneuverText(s)}` : ''}${parts ? `: ${parts}` : ''}`
            );
        }
        out.push('');
    }
    for (const [title, prop] of [
        ['Combos citados na ficha:', 'combos'],
        ['Sinergias citadas na ficha:', 'synergies'],
    ]) {
        const found = b.sections.flatMap((s) =>
            s[prop].map((c) => ({
                ...c,
                from: label(s),
            }))
        );
        if (!found.length) continue;
        out.push(title, '');
        for (const c of found) out.push(`- L${c.line} (${c.from}): ${c.text}`);
        out.push('');
    }
    return out;
}
export function buildReport(result) {
    const { breathings, order, totals: t } = result;
    const by = new Map(breathings.map((b) => [b.key, b]));
    const sorted = order.map((k) => by.get(k));
    const pairs = breathings.flatMap((b) =>
        b.sections
            .filter((s) => s.catalogId)
            .map((s) => ({
                b,
                s,
            }))
    );
    const withState = (state) =>
        pairs.filter(({ s }) => LEVELS.some((l) => s.levels[l].state === state));
    const out = [
        '# Auditoria das Formas, fase 0: fichas x catálogo',
        '',
        'Gerado por `node tools/audit-formas.mjs`. Não edite à mão: rode o script de novo.',
        '',
        'Fontes: as 43 fichas de `plans/docs-sistema/03 - Respirações/` e `module/catalogs/breathings.json`. Nada foi alterado em nenhuma das duas.',
        '',
        'Decisão do operador aplicada aqui: nível que a ficha não oferece é intencional. Defeito de nível é só o que a ficha tem e o catálogo não.',
        '',
        '## Resumo',
        '',
        ...table(
            ['Medida', 'Total'],
            [
                row('Fichas lidas', t.sheets),
                row('Respirações com Formas no catálogo', t.catalogBreathings),
                row('Respirações sem Formas no catálogo', t.sheets - t.catalogBreathings),
                row('Formas no catálogo', t.catalogForms),
                row('Formas numeradas com seção própria nas fichas', t.docForms),
                row('Entradas do catálogo com par na ficha', t.pairs),
                row('  das quais o par é Forma numerada', t.pairsWithForm),
                row('  das quais o par é passiva ou técnica sem número', t.pairsWithOther),
                row('Formas só na ficha', t.docOnly),
                row('  das quais em Respirações que já têm catálogo', t.docOnlyInCatalogued),
                row('Entradas só no catálogo', t.catalogOnly),
                row('Pares com nome divergente', t.divergentNames),
                row('Formas do catálogo com lacuna de nível intencional (doc)', t.formsWithGaps),
                row('Nível de abertura diferente entre ficha e catálogo', t.requiredMismatch),
            ]
        ),
        'Níveis das entradas do catálogo (cada entrada tem 4):',
        '',
        ...table(
            ['Situação', 'Níveis'],
            Object.entries(LEVEL_STATES).map(([k, name]) => row(name, t.states[k]))
        ),
        `Nas Formas que só existem na ficha há mais ${t.docOnlyGaps} níveis indisponíveis, também intencionais.`,
        '',
        '### O que é defeito',
        '',
        `1. ${t.docOnly} Formas das fichas não estão no catálogo: ${t.docOnly - t.docOnlyInCatalogued} nas 7 Respirações vazias e ${t.docOnlyInCatalogued} em Respirações já cadastradas.`,
        `2. ${t.catalogOnly} entradas do catálogo não têm ficha com esse nome. As de Amor são do Corvo.`,
        `3. ${t.divergentNames} pares têm nome diferente. Foram casados pela posição ou por tabela de equivalência, então a troca de nome precisa do seu aval.`,
        `4. Níveis que o catálogo perdeu: ${t.states.perdeu}.`,
        '',
        '### Como ler',
        '',
        '- Níveis: número = disponível; `x` = a ficha diz que não está disponível; `-` = a ficha não tem linha para o nível; `n` = a ficha não separa por nível; `?` = incerto.',
        '- "Ficha não separa níveis" é passiva ou Forma de custo único, que cresce por outra medida. O catálogo repete o mesmo valor nos 4 níveis.',
        '- "Recursos citados" conta quantas vezes o termo aparece no trecho da Forma. É contagem de texto, não regra.',
        '- `L` é a linha do arquivo da ficha.',
        '',
        '## 1. Formas por Respiração',
        '',
        'Na ordem recomendada.',
        '',
        ...table(
            [
                '#',
                'Respiração',
                'Ficha',
                'Catálogo',
                'Só ficha',
                'Só catálogo',
                'Nome divergente',
                'Completude da ficha',
            ],
            sorted.map((b, i) =>
                row(
                    i + 1,
                    `${b.name}${PRIORITY.includes(b.key) ? ' (prioridade)' : ''}`,
                    b.docCount,
                    b.catalogCount,
                    b.docForms.filter((s) => !s.catalogId).length,
                    b.catalogOnly.length,
                    b.sections.filter((s) => s.match === 'divergente').length,
                    `${b.completeness}%`
                )
            )
        ),
        'O total do catálogo pode passar o da ficha porque ele guarda algumas passivas como Forma.',
        '',
        '### Nomes divergentes',
        '',
        ...table(
            ['Entrada', 'Catálogo', 'Ficha', 'Onde'],
            pairs
                .filter(({ s }) => s.match === 'divergente')
                .map(({ b, s }) =>
                    row(`\`${s.catalogId}\``, s.catalogName, label(s), `${b.file} L${s.line}`)
                )
        ),
        '### Formas só na ficha, em Respirações já cadastradas',
        '',
        ...table(
            ['Respiração', 'Forma', 'Níveis', 'Onde'],
            breathings
                .filter((b) => b.catalogCount)
                .flatMap((b) =>
                    b.docForms
                        .filter((s) => !s.catalogId)
                        .map((s) => row(b.name, label(s), shortLevels(s.levels), `L${s.line}`))
                )
        ),
        '### Entradas só no catálogo',
        '',
        ...table(
            ['Entrada', 'Nome', 'O nome aparece em'],
            breathings.flatMap((b) =>
                b.catalogOnly.map((f) =>
                    row(
                        `\`${f.id}\``,
                        f.name,
                        f.foundIn.map((w) => `${w.file} L${w.line}`).join(', ') ||
                            (b.key === 'lobo'
                                ? `${b.file} L202 em diante, só como nome`
                                : 'nenhum título de ficha')
                    )
                )
            )
        ),
        '## 2. Lacunas de nível',
        '',
        `Todas as lacunas das Formas pareadas (${t.formsWithGaps} Formas, ${t.states.intencional} níveis) são da ficha, e o catálogo as respeita.`,
        '',
        ...table(
            ['Entrada', 'Forma', 'Níveis ausentes', 'Evidência', 'Classe'],
            withState('intencional').map(({ b, s }) => {
                const gaps = LEVELS.filter((l) => s.levels[l].state === 'intencional');
                return row(
                    `\`${s.catalogId}\``,
                    s.name,
                    gaps.join(', '),
                    `${b.file} ${gaps.map((l) => `L${s.levels[l].line}`).join(', ')}`,
                    LEVEL_STATES.intencional
                );
            })
        ),
        '### Fichas que não separam níveis',
        '',
        ...table(
            ['Entrada', 'Ficha', 'Motivo', 'Onde'],
            withState('naoSepara').map(({ b, s }) =>
                row(
                    `\`${s.catalogId}\``,
                    label(s),
                    s.levels[1].why,
                    `${b.file} L${s.levels[1].line}`
                )
            )
        ),
        '### Incertos',
        '',
    ];
    const uncertain = breathings.flatMap((b) =>
        b.sections
            .filter(
                (s) =>
                    (s.catalogId || s.kind === 'forma') &&
                    LEVELS.some((l) => s.levels[l].doc === '?')
            )
            .map((s) => `- ${b.name}, ${label(s)}: incerto, ${b.file}:${s.line}`)
    );
    const h1 = pairs
        .filter(({ s }) => s.h1)
        .map(
            ({ b, s }) =>
                `- \`${s.catalogId}\` casa com o título do arquivo (${b.file}:${s.line}), não com uma seção própria.`
        );
    out.push(
        ...(uncertain.length ? uncertain : ['- Nenhum nível ficou sem classificação.']),
        ...h1,
        ''
    );
    out.push('## 3. As 7 Respirações sem Formas no catálogo', '');
    for (const b of sorted.filter((x) => !x.catalogCount)) {
        const available = b.docForms.flatMap((s) =>
            LEVELS.filter((l) => s.levels[l].doc === 'sim')
        ).length;
        out.push(`### ${b.name}: ${b.docForms.length} Formas, ${available} níveis disponíveis`, '');
        out.push(
            ...table(
                ['Forma', 'Níveis', 'Tipo de Manobra', 'Linha'],
                b.docForms.map((s) =>
                    row(label(s), shortLevels(s.levels), maneuverText(s), `L${s.line}`)
                )
            )
        );
    }
    out.push('## 4. Detalhe das 8 prioritárias', '');
    for (const b of sorted.filter((x) => PRIORITY.includes(x.key))) out.push(...detail(b, true));
    out.push('## 5. Detalhe das demais', '');
    for (const b of sorted.filter((x) => !PRIORITY.includes(x.key))) out.push(...detail(b, false));
    out.push(
        '## 6. Ordem recomendada',
        '',
        'As 8 primeiras são decisão do operador. As demais vão por completude da ficha; no empate, primeiro quem tem menos Formas sem par (só na ficha ou só no catálogo), depois ordem alfabética.',
        '',
        'Completude é a média, por Forma, de duas partes de mesmo peso: fração dos 4 níveis escritos na ficha (nível declarado indisponível conta; Forma que não separa níveis não conta) e Tipo de Manobra declarado. No Lobo a divisão é pelas 8 Formas que a ficha nomeia. Ela mede se a ficha está escrita, não se a regra é simples de automatizar.',
        '',
        ...sorted.map((b, i) => `${i + 1}. ${b.name}, ${b.completeness}%`),
        '',
        '## Fora do escopo das 43',
        '',
        '`02 - Combate/Respirações de Suporte/` tem Mundo Transparente, Respiração da Recuperação e Respiração de Concentração Total. São regras gerais, sem entrada no catálogo de Respirações, e não foram contadas.',
        ''
    );
    return `${out
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trimEnd()}\n`;
}
/* --------------------------------------------------------------------- CLI */
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = new Set(process.argv.slice(2));
    if (!sheetsAvailable()) {
        console.error(`Fichas não encontradas em ${SHEETS_DIR}`);
        process.exitCode = 1;
    } else {
        const result = audit();
        if (args.has('--json')) console.log(JSON.stringify(result, null, 2));
        else {
            console.log(JSON.stringify(result.totals, null, 2));
            console.log(`Ordem: ${result.order.join(', ')}`);
            if (!args.has('--dry')) {
                mkdirSync(dirname(REPORT_PATH), {
                    recursive: true,
                });
                writeFileSync(REPORT_PATH, buildReport(result));
                console.log(`Relatório: ${REPORT_PATH}`);
            }
        }
    }
}
