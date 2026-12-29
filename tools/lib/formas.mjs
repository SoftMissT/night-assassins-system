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
    {
        key: 'vento',
        file: 'Respiração do Vento.md',
        name: 'Vento',
    },
    {
        key: 'chamas',
        file: 'Respiração da Chamas.md',
        name: 'Chamas',
    },
    {
        key: 'neve',
        file: 'Respiração da Neve.md',
        name: 'Neve',
    },
    {
        key: 'nevasca',
        file: 'Respiração da Nevasca.md',
        name: 'Nevasca',
    },
    {
        key: 'pedra',
        file: 'Respiração da Pedra.md',
        name: 'Pedra',
    },
    {
        key: 'metal',
        file: 'Respiração do Metal.md',
        name: 'Metal',
    },
    {
        key: 'sangue',
        file: 'Respiração do Sangue.md',
        name: 'Sangue',
    },
    {
        key: 'nevoa',
        file: 'Respiração da Névoa.md',
        name: 'Névoa',
    },
]);
/**
 * Segundo lote: as 35 Respirações restantes, na ordem de completude da auditoria (seção 6 de
 * docs/superpowers/specs/2026-12-25-formas-fase0-auditoria.md, posições 9 a 43). Chave = chave do catálogo.
 */
export const BATCH_TWO = Object.freeze([
    {
        key: 'agua',
        file: 'Respiração da Água.md',
        name: 'Água',
    },
    {
        key: 'aranha',
        file: 'Respiração da Aranha.md',
        name: 'Aranha',
    },
    {
        key: 'corvo',
        file: 'Respiração do Corvo.md',
        name: 'Corvo',
    },
    {
        key: 'eclipse',
        file: 'Respiração do Eclipse.md',
        name: 'Eclipse',
    },
    {
        key: 'grama',
        file: 'Respiração da Grama.md',
        name: 'Grama',
    },
    {
        key: 'insetos',
        file: 'Respiração dos Insetos.md',
        name: 'Insetos',
    },
    {
        key: 'luz',
        file: 'Respiração da Luz.md',
        name: 'Luz',
    },
    {
        key: 'magma',
        file: 'Respiração do Magma.md',
        name: 'Magma',
    },
    {
        key: 'raposa',
        file: 'Respiração da Raposa.md',
        name: 'Raposa',
    },
    {
        key: 'sonhos',
        file: 'Respiração do Sonhos.md',
        name: 'Sonhos',
    },
    {
        key: 'tempo',
        file: 'Respiração do Tempo.md',
        name: 'Tempo',
    },
    {
        key: 'vagalume',
        file: 'Respiração do Vagalume.md',
        name: 'Vagalume',
    },
    {
        key: 'dragao',
        file: 'Respiração do Dragão.md',
        name: 'Dragão',
    },
    {
        key: 'cristal',
        file: 'Respiração do Cristal.md',
        name: 'Cristal',
    },
    {
        key: 'lua',
        file: 'Respiração da Lua.md',
        name: 'Lua',
    },
    {
        key: 'serpente',
        file: 'Respiração da Serpente.md',
        name: 'Serpente',
    },
    {
        key: 'veneno',
        file: 'Respiração do Veneno.md',
        name: 'Veneno',
    },
    {
        key: 'tormenta',
        file: 'Respiração da Tormenta.md',
        name: 'Tormenta',
    },
    {
        key: 'macaco',
        file: 'Respiração do Macaco.md',
        name: 'Macaco',
    },
    {
        key: 'tartaruga',
        file: 'Respiração da Tartaruga.md',
        name: 'Tartaruga',
    },
    {
        key: 'estrelas',
        file: 'Respiração das Estrelas.md',
        name: 'Estrelas',
    },
    {
        key: 'tinta',
        file: 'Respiração da Tinta.md',
        name: 'Tinta',
    },
    {
        key: 'ameixeira',
        file: 'Respiração da Ameixeira.md',
        name: 'Ameixeira',
    },
    {
        key: 'amor',
        file: 'Respiração do Amor.md',
        name: 'Amor',
    },
    {
        key: 'tigre',
        file: 'Respiração do Tigre.md',
        name: 'Tigre',
    },
    {
        key: 'sol',
        file: 'Respiração do Sol.md',
        name: 'Sol',
    },
    {
        key: 'som',
        file: 'Respiração do Som.md',
        name: 'Som',
    },
    {
        key: 'cerejeira',
        file: 'Respiração da Cerejeira.md',
        name: 'Cerejeira',
    },
    {
        key: 'sombras',
        file: 'Respiração das Sombras.md',
        name: 'Sombras',
    },
    {
        key: 'trovao',
        file: 'Respiração do Trovão.md',
        name: 'Trovão',
    },
    {
        key: 'besta',
        file: 'Respiração da Besta.md',
        name: 'Besta',
    },
    {
        key: 'madeira',
        file: 'Respiração da Madeira.md',
        name: 'Madeira',
    },
    {
        key: 'flores',
        file: 'Respiração das Flores.md',
        name: 'Flores',
    },
    {
        key: 'areia',
        file: 'Respiração da Areia.md',
        name: 'Areia',
    },
    {
        key: 'lobo',
        file: 'Respiração do Lobo.md',
        name: 'Lobo',
    },
]);
/** As 43 Respirações, primeiro o lote um (ordem da fase 1), depois o lote dois. */
export const BATCH_ALL = Object.freeze([...BATCH_ONE, ...BATCH_TWO]);
// "Nível 1 -", "Nível 1–3", "Níveis 1 a 4". Hífen depois do número não vira faixa ("Nível 1 - 2d6").
const LEVEL_RE =
    /^n[ií]ve(?:l|is)\s+(\d)\s*[º°ª]?(?:\s*(?:a|e|–)\s*(\d)(?!\d|d))?(?=\s|[.:,;]|$|-)/i;
// "Não é possível utilizar" (Vento, Chamas...) e "Indisponível" (Macaco, Eclipse...): as duas redações da ficha.
const UNAVAILABLE = /n.o é poss.vel (?:utilizar|usar)|indispon[ií]vel/i;
const UNLOCK_RE = /n[ií]vel\s+(\d)\s+de\s+respira/i;
const VARIANT_RE = /^(?:\d+\s*[º°ª]?\s*)?(?:uso|varia[cç].o|modo|modalidade)\b/i;
// Título de Forma numerado: "3º Estilo - X", "2ª Forma - X", "1º PACTO X", "1ª Presa - X", "1ª Hora - X",
// "9. 4ª Forma - X" (prefixo "N." da seção), "1ª Forma: X" (dois-pontos) e "5º Estilo Brilho X" (sem separador).
const FORM_TITLE_RE =
    /^(?:\d+\.\s*)?(\d+)\s*([º°ª])\s*(Estilo|Forma|PACTO|Presa|Hora)\b\s*[-–—:]?\s*(.*)$/i;
const ROTULO_LABEL = Object.freeze({
    estilo: 'Estilo',
    forma: 'Forma',
    pacto: 'Pacto',
    presa: 'Presa',
    hora: 'Hora',
});
// Só o rótulo "**Tipo de Manobra:**" no início da linha. Prosa com a frase (Grama, Sonhos) não conta.
const MANEUVER_RE = /^\W*tipo de manobra\b/i;
// Custo: negrito com PDR ("**4 PDR.**") ou rótulo "**Custo ...:** N PDR" (Sangue, Pedra). Fecha o nível.
const COST_RE = /\*\*[^*]*?\bPDR\b[^*]*?\*\*|\*\*Custo[^*\n]*\*\*[^\n]*?\d+\s*PDR\b/i;
const TITLE_ONLY_RE = /^\s*(?:[-•]\s+)?\*\*[^*]+\*\*\s*$/;
// Seções que não viram Item: lore, exemplos, índices e histórico. Ficam listadas em `skipped`.
const SKIP_KINDS = new Set(['introducao', 'notas', 'exemplo', 'indice', 'resumo', 'referencia']);
// Linha de tabela markdown ("| Nível 1 | 2 | 3 PDR |"). Células vazias são puladas no texto.
const TABLE_ROW_RE = /^\s*\|/;
const SEPARATOR_ROW_RE = /^\s*\|[\s:|-]+\|?\s*$/;
const tableCells = (raw) =>
    String(raw)
        .trim()
        .replace(/^\|/, '')
        .replace(/\|\s*$/, '')
        .split('|')
        .map((c) => c.trim());
const cleanCell = (s) =>
    String(s)
        .replace(/\*+/g, '')
        .replace(/`|<br\s*\/?>/g, ' ')
        .replace(/^\s*(?:#+\s*|>\s*|[-•]\s+)/, '')
        .replace(/\s+/g, ' ')
        .trim();
/** Texto da ficha em uma linha: sem markdown, sem marcador de lista. Tabela vira células separadas por " · ". */
export const plainLine = (raw) =>
    TABLE_ROW_RE.test(String(raw))
        ? tableCells(raw).map(cleanCell).filter(Boolean).join(' · ')
        : cleanCell(raw);
/**
 * Título numerado de Forma (texto puro). Devolve ordinal, rótulo e nome, ou null se não for Forma numerada.
 * O rótulo ("Estilo", "Forma", "Pacto", "Presa", "Hora") e o gênero (º/ª) vêm do próprio título da ficha.
 */
export function tituloDaForma(title) {
    const m = FORM_TITLE_RE.exec(String(title).trim());
    if (!m) return null;
    return {
        ordinal: Number(m[1]),
        rotulo: {
            label: ROTULO_LABEL[m[3].toLowerCase()],
            gender: m[2] === 'ª' ? 'ª' : 'º',
        },
        nome: m[4].trim(),
    };
}
/**
 * Rótulo de cada ordinal, lido dos títulos H1/H2 numerados da ficha (H3 são variações, não Formas).
 * Erro se o mesmo ordinal aparecer com rótulo ou gênero diferentes.
 */
export function rotulosDaFicha(source) {
    const out = new Map();
    for (const raw of String(source)
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)) {
        if (!/^#{1,2}\s/.test(raw)) continue;
        const t = tituloDaForma(plainLine(raw));
        if (!t) continue;
        const prev = out.get(t.ordinal);
        if (prev && (prev.label !== t.rotulo.label || prev.gender !== t.rotulo.gender)) {
            throw new Error(
                `ordinal ${t.ordinal} com rótulos diferentes na ficha: ${prev.label} x ${t.rotulo.label}`
            );
        }
        out.set(t.ordinal, t.rotulo);
    }
    return out;
}
/** Nome do Item de Forma: "<ordinal><º|ª> <Rótulo> - <nome>[ - <variante>]". Sem rótulo, não nomeia (erro). */
export function nomeDaForma({ ordinal, rotulo, nome, variante = '' }) {
    if (!rotulo?.label || !rotulo?.gender) throw new Error(`Forma ${ordinal} sem rótulo da ficha`);
    if (!nome) throw new Error(`Forma ${ordinal} (${rotulo.label}) sem nome`);
    return `${ordinal}${rotulo.gender} ${rotulo.label} - ${nome}${variante ? ` - ${variante}` : ''}`;
}
/** Custo da linha de tabela em negrito (a última célula com "N PDR"), para `costOf` achar o PDR. */
function boldTableCost(raw) {
    const parts = String(raw).split('|');
    let at = -1;
    parts.forEach((p, i) => {
        if (i > 0 && /\d+\s*PDR\b/.test(p) && !p.includes('**')) at = i;
    });
    if (at < 0) return raw;
    parts[at] = parts[at].replace(/^(\s*)(.*?)(\s*)$/, (_, a, b, c) => `${a}**${b}**${c}`);
    return parts.join('|');
}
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
const isContent = (row) =>
    row.raw.trim() !== '' &&
    !headingDepth(row.raw) &&
    row.raw.trim() !== '---' &&
    !SEPARATOR_ROW_RE.test(row.raw);
/**
 * Corta a ficha em frontmatter (fora do texto), intro, seções (H1/H2) e subseções (H3).
 * Cada seção guarda `end` (última linha que lhe pertence), para a lista de pulados e a cobertura.
 */
export function scanSheet(source) {
    const all = source
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .map((raw, i) => ({
            n: i + 1,
            raw,
        }));
    let rows = all;
    const frontmatter = [];
    if (all[0]?.raw.trim() === '---') {
        const close = all.findIndex((r, i) => i > 0 && r.raw.trim() === '---');
        if (close > 0) {
            frontmatter.push({
                from: 1,
                to: close + 1,
            });
            rows = all.slice(close + 1);
        }
    }
    const headings = rows
        .filter((r) => headingDepth(r.raw))
        .map((r) => ({
            n: r.n,
            d: headingDepth(r.raw),
        }));
    const lastLine = rows.length ? rows[rows.length - 1].n : 0;
    const endAt = (line, depth) =>
        (headings.find((h) => h.n > line && h.d <= depth)?.n ?? lastLine + 1) - 1;
    const intro = [];
    const sections = [];
    let section = null;
    let sub = null;
    for (const row of rows) {
        const d = headingDepth(row.raw);
        if (d === 1 || d === 2) {
            // H1 vai até o próximo título de qualquer nível (o H2 seguinte é outra seção); H2 vai até o próximo H1/H2.
            section = {
                depth: d,
                title: plainLine(row.raw),
                line: row.n,
                end: endAt(row.n, d === 1 ? 3 : d),
                rows: [],
                subs: [],
            };
            sections.push(section);
            sub = null;
            continue;
        }
        if (d === 3 && section) {
            sub = {
                depth: 3,
                title: plainLine(row.raw),
                line: row.n,
                end: endAt(row.n, 3),
                rows: [],
            };
            section.subs.push(sub);
            continue;
        }
        if (!section) intro.push(row);
        else (sub ?? section).rows.push(row);
    }
    return {
        intro,
        sections,
        rows,
        frontmatter,
    };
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
        // Tabela: linha cuja primeira célula é "Nível N" vira nível (custo da última célula com PDR).
        // Outra linha de tabela (cabeçalho, dados) é texto da Forma e fecha o nível aberto.
        const table = TABLE_ROW_RE.test(row.raw);
        const levelTable = table && LEVEL_RE.test(cleanCell(tableCells(row.raw)[0] ?? ''));
        if (table && !levelTable) {
            open = [];
            continue;
        }
        const raw = levelTable ? boldTableCost(row.raw) : row.raw;
        const text = plainLine(raw);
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
        const cost = costOf(raw);
        const cut = cost ? cost.index + cost.text.length : raw.length;
        const head = raw.slice(0, cut);
        for (const l of targets)
            levelRows.set(l, [
                ...(levelRows.get(l) ?? []),
                {
                    head: plainLine(head),
                    raw: head,
                },
            ]);
        consumed.add(row);
        const tail = plainLine(raw.slice(cut)).replace(/^[.;,\s]+$/, '');
        if (tail) tailOf.set(row, tail);
        // Título sozinho em negrito abre o nível até o custo; linha inline ou lacuna fecha na própria linha.
        if (m) open = TITLE_ONLY_RE.test(row.raw) && !cost && !gap ? targets : [];
        else if (cost) open = [];
    }
    return {
        levelRows,
        consumed,
        tailOf,
        gaps,
        starts,
        maneuverRow,
        hasLevels: levelRows.size > 0,
    };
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
    if (pure)
        return {
            index: pure.index,
            text: pure[0],
            pdr: Number(pure[1]),
        };
    const m = COST_RE.exec(raw);
    if (!m) return null;
    const n = /(\d+)\s*PDR\b/.exec(m[0]);
    return {
        index: m.index,
        text: m[0],
        pdr: n ? Number(n[1]) : null,
    };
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
    for (const k of keys)
        if (!MANEUVER_KEYS.includes(k)) throw new Error(`chave fora do enum: ${k}`);
    const mode = /\bou\b|\//i.test(label) ? 'or' : keys.length > 1 ? 'and' : 'one';
    return {
        label,
        mode,
        keys,
    };
}
// `\W` não serve aqui: em JS sem flag unicode ele engole "Ú" de "Única". Pula só ":", "*" e espaço.
const maneuverLabelOf = (row) =>
    plainLine(row.raw.replace(/^.*?tipo de manobra[:\s*]*/i, ''))
        .replace(/\.$/, '')
        .trim();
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
const SEM_LINHA = 'Sem linha na ficha para este nível.';

function buildLevels(split, cur, where, sharedPdr, pdrMissing) {
    return LEVEL_NUMBERS.map((level) => {
        const entries = split.levelRows.get(level) ?? [];
        const text = entries.map((e) => e.head).join(' ');
        // Nível que a ficha não traz (ex.: Tempo 7, com níveis 1 a 3): lacuna intencional. Só vale quando a
        // seção tem pelo menos dois níveis, para uma subseção de fase ou variação com um nível solto não virar lacuna.
        const missing = !entries.length && split.levelRows.size >= 2;
        if (split.gaps.has(level) || missing) {
            if (cur[level]?.mechanic)
                throw new Error(`${where} nível ${level} é lacuna e tem mecânica curada`);
            return emptyLevel(level, {
                gap: 'intencional',
                mechanic: null,
                note: split.gaps.has(level) ? text : SEM_LINHA,
            });
        }
        const written = entries.length ? pdrFromBold(entries.map((e) => e.raw)) : null;
        const spec = cur[level] ?? {};
        if (typeof spec.pdr === 'number' && written !== null && spec.pdr !== written)
            throw new Error(
                `${where} nível ${level}: PDR curado ${spec.pdr} diverge da ficha (${written})`
            );
        const pdr = spec.pdr !== undefined ? spec.pdr : (written ?? sharedPdr);
        // Nulo só é aceito quando a curadoria o declara (custo variável ou manutenção no texto).
        if (pdr === null && spec.pdr === undefined && entries.length)
            pdrMissing.push(`${where} nível ${level}`);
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
        skipped.push({
            title: 'Frontmatter da ficha',
            kind: 'frontmatter',
            from: f.from,
            to: f.to,
        });
    }
    // Catálogo: casa por nome e alias do parser. Divergências entram na lista, com o tipo.
    if (!catalogForms.length) {
        divergences.push({
            key,
            ordinal: null,
            sheet: null,
            catalog: null,
            catalogId: '',
            kind: 'catálogo sem esta Respiração',
        });
    }
    const match = catalogForms.length
        ? matchForms(catalogForms, parseSheet(source))
        : {
              pairs: [],
              extra: [],
              missing: [],
          };
    const catalogIdByOrder = new Map(
        match.pairs
            .filter((p) => p.section.kind === 'forma')
            .map((p) => [p.section.order, p.form.id])
    );
    for (const p of match.pairs) {
        if (p.section.kind !== 'forma') continue;
        if (norm(p.form.name) !== norm(p.section.name)) {
            divergences.push({
                key,
                ordinal: p.section.order,
                sheet: p.section.name,
                catalog: p.form.name,
                catalogId: p.form.id,
                kind: 'nome diferente',
            });
        }
    }
    for (const c of match.extra)
        divergences.push({
            key,
            ordinal: null,
            sheet: null,
            catalog: c.name,
            catalogId: c.id,
            kind: 'só no catálogo',
        });
    for (const s of match.missing)
        divergences.push({
            key,
            ordinal: s.order,
            sheet: s.name,
            catalog: null,
            catalogId: '',
            kind: 'só na ficha',
        });
    let firstH1 = true;
    let passiveOrder = 0;
    for (const sec of scan.sections) {
        const isFirstTitle = sec.depth === 1 && firstH1;
        if (sec.depth === 1) firstH1 = false;
        if (comboSections.has(sec.title)) continue;
        if (inCarve(sec.line)) continue;
        if (isFirstTitle) {
            skipped.push({
                title: sec.title,
                kind: 'introducao',
                from: sec.line,
                to: sectionExtent(sec),
            });
            continue;
        }
        const hasText = sec.rows.some(isContent) || sec.subs.some((s) => s.rows.some(isContent));
        const num = tituloDaForma(sec.title);
        // Numerada com "Tipo de Manobra: Passiva" é passiva (ex.: 3º Estilo - Esquentar), não Forma.
        const manLine = sec.rows.find((r) => MANEUVER_RE.test(r.raw));
        const isPassivaManeuver = Boolean(manLine) && /passiva/i.test(manLine.raw);
        if (num && sec.depth === 2 && !isPassivaManeuver) {
            items.push(buildForm(num.ordinal, num.rotulo, num.nome, sec));
            continue;
        }
        // Título sem texto próprio (ex.: H1 de agrupamento): fica listado como pulado, para a cobertura.
        if (!hasText) {
            skipped.push({
                title: sec.title,
                kind: 'titulo',
                from: sec.line,
                to: sectionExtent(sec),
            });
            continue;
        }
        const kind = passiveKind(
            sec.title,
            curation.passives?.[sec.title]?.kind ?? (isPassivaManeuver ? 'passiva' : undefined)
        );
        if (SKIP_KINDS.has(kind)) {
            skipped.push({
                title: sec.title,
                kind,
                from: sec.line,
                to: sectionExtent(sec),
            });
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
                    .map((s) => ({
                        name: s.title,
                        note: textOf(ownedBy(s.rows)),
                    })),
                uncertain: curation.passives?.[sec.title]?.uncertain ?? [],
            },
        });
    }
    // Recorte: passiva que a ficha põe dentro de outra seção. O título (H3 na linha `from`) vira o nome;
    // seções e subseções que começam depois dele, até `to`, viram efeitos.
    carveSpecs.forEach((c, idx) => {
        const nested = [...scan.sections, ...scan.sections.flatMap((s) => s.subs)].filter(
            (x) => x.line > c.from && x.line <= c.to
        );
        const nestedRows = new Set(nested.flatMap((x) => x.rows));
        const headRows = scan.rows.filter(
            (r) => r.n >= c.from && r.n <= c.to && !nestedRows.has(r) && !headingDepth(r.raw)
        );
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
                effects: nested.map((x) => ({
                    name: x.title,
                    note: textOf(x.rows),
                })),
                uncertain: c.uncertain ?? [],
            },
        });
    });
    comboSpecs.forEach((c, idx) => {
        const sec = c.section ? scan.sections.find((s) => s.title === c.section) : null;
        if (c.section && !sec)
            throw new Error(`${key}: seção de combo não encontrada: "${c.section}"`);
        const rows = sec
            ? [...sec.rows, ...sec.subs.flatMap((s) => s.rows)]
            : scan.rows.filter((r) => (c.lines ?? []).includes(r.n));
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
                steps: c.steps.map((s) => ({
                    form: formId(s.order),
                    role: s.role ?? '',
                    note: '',
                })),
                fixedCost: c.fixedCost ?? null,
                costUnit: c.costUnit ?? '',
                limit: c.limit ?? '',
                requires: c.requires ?? '',
                finisher: c.finisher ?? '',
                // Subtítulos H3 do combo (ex.: "Conclusão", "Restrições") entram antes do texto, para a cobertura.
                note:
                    c.note ??
                    [...(sec ? sec.subs.map((s) => s.title) : []), textOf(rows)]
                        .filter(Boolean)
                        .join(' · '),
                uncertain: c.uncertain ?? [],
            },
        });
    });

    function buildForm(ordinal, rotulo, shortName, sec) {
        const cur = curation.forms?.[ordinal] ?? {};
        const body = ownedBy(sec.rows);
        const variantSubs = sec.subs.filter((s) => VARIANT_RE.test(s.title) && !inCarve(s.line));
        const effectSubs = sec.subs.filter((s) => !VARIANT_RE.test(s.title) && !inCarve(s.line));
        // Níveis: do primeiro trecho da Forma que os tem (corpo, depois variantes, depois efeitos).
        const scopes = [
            body,
            ...variantSubs.map((v) => ownedBy(v.rows)),
            ...effectSubs.map((e) => ownedBy(e.rows)),
        ];
        // `levelsFrom` (curadoria): subseção que traz a progressão, quando a ficha põe os níveis numa H3 (Eclipse 5).
        const fromSub = cur.levelsFrom ? sec.subs.find((s) => s.title === cur.levelsFrom) : null;
        if (cur.levelsFrom && !fromSub)
            throw new Error(
                `${key} ${ordinal}ª: subseção de níveis não encontrada: "${cur.levelsFrom}"`
            );
        const holderRows = fromSub
            ? ownedBy(fromSub.rows)
            : (scopes.find((rows) => splitLevels(rows).hasLevels) ?? null);
        const split = splitLevels(holderRows ?? body);
        // Com `levelsFrom`, as lacunas escritas no corpo ("Não é possível utilizar", L36–38) continuam lacunas, com o texto da ficha.
        if (fromSub) {
            const bodySplit = splitLevels(body);
            for (const l of bodySplit.gaps) {
                if (split.levelRows.has(l)) continue;
                split.levelRows.set(l, bodySplit.levelRows.get(l));
                split.gaps.add(l);
            }
        }
        const maneuverRow =
            splitLevels(body).maneuverRow ??
            variantSubs.map((v) => splitLevels(ownedBy(v.rows)).maneuverRow).find(Boolean) ??
            null;
        let maneuver;
        if (cur.maneuver) {
            maneuver = {
                label: cur.maneuver.label,
                mode: cur.maneuver.mode,
                keys: cur.maneuver.keys,
            };
        } else {
            if (!maneuverRow)
                throw new Error(
                    `${key} ${ordinal}ª Forma sem "Tipo de Manobra" (linha ${sec.line})`
                );
            maneuver = parseManeuver(maneuverLabelOf(maneuverRow));
        }
        // Custo em negrito de Forma sem níveis (ex.: "**Custo único: 4 PDR.**"): vale para os quatro.
        const sharedPdr = holderRows ? null : pdrFromBold(body.filter(isContent).map((r) => r.raw));
        const levelCur = cur.shared
            ? Object.fromEntries(LEVEL_NUMBERS.map((l) => [l, cur.shared]))
            : (cur.levels ?? {});
        const where = `${key} ${ordinal}ª`;
        const levels = buildLevels(split, levelCur, where, sharedPdr, pdrMissing);
        // `gapLevels` (curadoria): níveis que a ficha não oferece por requisito (ex.: Som 8, "Requisito: Nível 4").
        for (const l of cur.gapLevels ?? []) {
            if (levels[l - 1].gap === '' && levels[l - 1].note === '' && !split.levelRows.has(l))
                levels[l - 1] = emptyLevel(l, {
                    gap: 'intencional',
                    mechanic: null,
                    note: SEM_LINHA,
                });
            else
                throw new Error(
                    `${where} nível ${l} marcado como lacuna por curadoria, mas a ficha traz linha para ele`
                );
        }
        const levelsShared = !holderRows;
        // Dois blocos de níveis com o mesmo número na mesma Forma (ex.: dois modos): texto junto, PDR do 1º.
        const derivedUncertain = [...split.starts.values()].some((n) => n > 1)
            ? [
                  'dois conjuntos de níveis na mesma Forma (modos): textos juntos em cada nível; PDR do primeiro conjunto',
              ]
            : [];
        const variants = variantSubs.map((v, i) => {
            const rows = ownedBy(v.rows);
            const vSplit = splitLevels(rows);
            const vManeuver = vSplit.maneuverRow
                ? parseManeuver(maneuverLabelOf(vSplit.maneuverRow))
                : maneuver;
            return {
                label: v.title,
                maneuver: vManeuver,
                // Variante sem nível na ficha tem quatro níveis "texto" com nota vazia: o texto está em `note`.
                levels: buildLevels(
                    vSplit,
                    cur.variants?.[i]?.levels ?? {},
                    `${where} ${v.title}`,
                    null,
                    pdrMissing
                ),
                note: noteOf(rows, vSplit),
            };
        });
        // Desbloqueio dito na ficha ("Nível N de Respiração"). Divergência do primeiro nível disponível é listada.
        // Só o corpo: requisito dentro de uma variante (ex.: Raposa 7 e 8, Modalidade 2) fala da variante, que já traz as
        // próprias lacunas; aplicá-lo à Forma bloqueava a Modalidade 1.
        const stated = body
            .filter(isContent)
            .map((r) => UNLOCK_RE.exec(plainLine(r.raw)))
            .find(Boolean);
        const firstAvailable = levels.find((l) => l.gap === '')?.level ?? 1;
        const required =
            cur.requiredBreathingLevel ?? (stated ? Number(stated[1]) : firstAvailable);
        if (required !== firstAvailable)
            unlockDiffers.push({
                ordinal,
                required,
                firstAvailable,
                sheet: sheet(sec.line),
            });
        return {
            type: 'form',
            id: formId(ordinal),
            name: nomeDaForma({
                ordinal,
                rotulo,
                nome: shortName,
            }),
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
                effects: effectSubs.map((e) => ({
                    name: e.title,
                    note: noteOf(ownedBy(e.rows), split),
                })),
                uncertain: [...(cur.uncertain ?? []), ...derivedUncertain],
            },
        };
    }
    const forms = items
        .filter((i) => i.type === 'form')
        .sort((a, b) => a.system.order - b.system.order);
    const others = items.filter((i) => i.type !== 'form');
    const all = [...forms, ...others];
    const uncertain = all.flatMap((it) =>
        it.system.uncertain.map((u) => ({
            item: it.name,
            sheet: it.system.sheet,
            text: u,
        }))
    );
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
