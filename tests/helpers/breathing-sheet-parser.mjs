// Lê as fichas de Respiração (plans/docs-sistema, markdown em prosa) e extrai, por Forma,
// ação, custo, dados, tipos de dano, status e nível em que ela abre, para comparar com o catálogo.
// O leitor não adivinha: o que ele não entende sai como `null` e vira "não extraído" na comparação.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DAMAGE_TYPES, normalizeDamageType } from '../../module/core/damage.mjs';
import { STATUSES } from '../../module/core/statuses.mjs';
export const SHEETS_DIR = fileURLToPath(
    new URL('../../plans/docs-sistema/03 - Respirações/', import.meta.url)
);
/** `/plans` é ignorado pelo git: no CI as fichas não existem. */
export const sheetsAvailable = () => existsSync(SHEETS_DIR);
/** Níveis de Respiração das fichas (o 5º não é aprovado pela MEMORY de 02/12/2026). */
export const LEVELS = Object.freeze([1, 2, 3, 4]);
export const norm = (text) =>
    String(text ?? '')
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
const plain = (text) =>
    String(text)
        .replace(/\*+|<br\s*\/?>|`/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
/* ---------------------------------------------------------------- vocabulário */
const ACTIONS = [
    ['unica', /\bunicas?\b/],
    ['completa', /\bcompletas?\b/],
    ['especial', /\bespecia(?:l|is)\b/],
    ['ataque', /\bataques?\b/],
    ['reacao', /\breac(?:ao|oes)\b/],
    ['movimento', /\bmovimento\b/],
    ['livre', /\blivre\b/],
    ['passiva', /\bpassiva\b/],
];
const TYPE_WORDS = Object.keys(DAMAGE_TYPES)
    .filter((t) => !['sangramento', 'envenenamento'].includes(t))
    .concat(['concussivo', 'glacial', 'gelo', 'flamejante', 'trovao', 'veneno', 'acida']);
const TYPE_ALIASES = {
    glacial: 'congelante',
    gelo: 'congelante',
    flamejante: 'fogo',
    trovao: 'trovejante',
    veneno: 'venenoso',
    acida: 'acido',
};
const TYPE_RE = new RegExp(`\\b(${TYPE_WORDS.join('|')})\\b`, 'g');
export const damageType = (word) => {
    const type = normalizeDamageType(word);
    return TYPE_ALIASES[type] ?? type;
};
const STATUS_WORDS = STATUSES.filter(
    (s) => !['ferida', 'exaustao', 'morto', 'regeneracao_suprimida'].includes(s.id)
).map((s) => [s.id, new RegExp(`\\b${norm(s.name.split('/')[0]).replace(/(o|a)$/, '[oa]s?')}\\b`)]);
/** "2d4 + atributo": a ficha deixa o atributo do ataque em aberto e qualquer um do catálogo serve. */
const ANY_ATTRIBUTE = 'atributo';
const ATTRIBUTES = [
    ['for', /\b(?:for|forca)\b(?! de vontade)/],
    ['dex', /\b(?:dex|des|destreza)\b/],
    ['vit', /\b(?:vit|con|vitalidade|constituicao)\b/],
    ['int', /\b(?:int|inteligencia)\b/],
    ['sab', /\b(?:sab|sabedoria)\b/],
    ['car', /\b(?:car|carisma)\b/],
    ['fdv', /\b(?:fdv|forca de vontade)\b/],
    [ANY_ATTRIBUTE, /\batributo\b/],
];
/** Texto minúsculo sem acento que preserva +, dígitos e pontuação, com o mesmo comprimento lógico. */
const fold = (text) => plain(text).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/* ---------------------------------------------------------------- dados */
const AFTER = [
    ['duracao', /^\s*(?:de\s+)?(?:turnos?|rodadas?|minutos?|horas?|dias?)\b/],
    ['distancia', /^\s*(?:m\b|metros?|quilometros?)/],
    [
        'contagem',
        /^\s*(?:alvos?|ataques?|golpes?|pessoas|inimigos?|petalas|clones?|corvos?|stacks?|acumulos?|marcas?|pontos?)\b/,
    ],
    ['cura', /^[^.;d]{0,18}?\b(?:cura|pdv|pv|pvs|de vida)\b/],
    ['recurso', /^\s*(?:de\s+)?(?:pdr|folego|exaustao|cristais)\b/],
    [
        'bonus',
        /^[^.;,]{0,30}?\b(?:n[ao]s? (?:cd|rolage(?:m|ns)|testes?|acertos?)|(?:de|em) acerto|ao acerto)\b/,
    ],
];
const BEFORE = [
    [
        'cura',
        /\b(?:cura(?:ndo|r)?|recupera(?:ndo|r)?|regenera(?:ndo|r)?|restaura(?:ndo|r)?|pdvs?|pvs?)\b/g,
    ],
    [
        'reducao',
        /\b(?:reduz(?:indo|ir|ida|ido)?|reducao|absorve(?:r|ndo)?|bloqueia|mitiga|resistencia|escudo|rd|diminui(?:ndo|r)?)\b/g,
    ],
    [
        'continuo',
        /\b(?:sangramento|envenenamento|veneno|hemorragia|em chamas|chamas|queimadura|corrosao|hipotermia)\s*(?:de|\(|:|por|continuo de)?/g,
    ],
    [
        'dano',
        /\b(?:danos?|causa(?:m|ndo|r|do|ra)?|cause|inflig(?:e|indo|ir)|golpe|mordidas?|ataques? de|sofre(?:m|ndo|ra)?|recebe(?:m|ndo|ra)?|levam?)\b/g,
    ],
    ['teste', /\b(?:rol(?:a|e|ar|agem|ando)|teste|cd|salvaguarda)\b/g],
];

function classify(before, after) {
    // "2d8 + FDV Cortante": o tipo vem depois do atributo.
    const typeAfter = after
        .replace(/^\s*\+\s*[a-z]{3}(?:\s+ou\s+[a-z]{3})?\b/, '')
        .match(
            /^\s*(?:pontos?\s+)?(?:de\s+)?(?:danos?\s*)?(?:do tipo\s+)?(?:de\s+)?\(?\s*([a-z]+)/
        )?.[1];
    const isType = typeAfter && TYPE_WORDS.includes(typeAfter);
    const perTurn = /^[^.;d]{0,40}?\bpor (?:turno|rodada)\b/.test(after);
    if (perTurn && !/dano/.test(after.slice(0, 12)) && !/\bdanos?\b/.test(before))
        return 'continuo';
    const damage =
        isType || /^\s*(?:[^.;,]{0,24}\s)?(?:de |em |no |ao |como )?danos?\b/.test(after);
    if (!damage) for (const [cls, re] of AFTER) if (re.test(after)) return cls;
    let best = null;
    for (const [cls, re] of BEFORE)
        for (const m of before.matchAll(re))
            if (!best || m.index > best.at)
                best = {
                    cls,
                    at: m.index,
                };
    if (damage) return best?.cls === 'reducao' && before.length - best.at < 30 ? 'reducao' : 'dano';
    return best?.cls ?? null;
}
/** Dados do texto, com classe (dano, cura, redução…), tipo de dano e atributo somado. */
export function parseDice(raw) {
    const text = fold(raw);
    const found = [...text.matchAll(/(\d+)\s*d\s*(\d+)/g)];
    return found.map((m, i) => {
        const start = m.index;
        const end = start + m[0].length;
        const sentence = Math.max(
            text.lastIndexOf('. ', start),
            text.lastIndexOf('; ', start),
            text.lastIndexOf(' | ', start)
        );
        const before = text.slice(sentence < 0 ? 0 : sentence + 1, start);
        const next = found[i + 1]?.index ?? text.length;
        const after = text.slice(end, next).split(/[.;|](?:\s|$)/)[0];
        const near = after.slice(0, 60);
        TYPE_RE.lastIndex = 0;
        const type = TYPE_RE.exec(near)?.[1];
        const bonus = near.match(
            /^[^,.;+]{0,40}?\+\s*(?:(\d+)\s*[x×*]\s*)?(?:o |a |seu |sua |modificador |mod\.? |de )*([a-z ]+?)(?:\s*[x×*]\s*(\d+))?(?:[^a-z ×]|$)/
        );
        // "INT + 2d6", "2 × INT + 4d6", "1 + 1d4": a soma também aparece antes do dado.
        const lead = before.match(
            /(?:(\d+)\s*[x×*]\s*)?\b([a-z]+|\d+)(?:\s*[x×*]\s*(\d+))?\s*\+\s*$/
        );
        const attributeOf = (words) => {
            const [first, second] = (words ?? '')
                .slice(0, 24)
                .split(' ou ')
                .map((w) => ATTRIBUTES.find(([, re]) => re.test(w))?.[0] ?? null);
            // "CAR ou SAB": o jogador escolhe, então qualquer atributo do catálogo serve.
            return first && second ? ANY_ATTRIBUTE : (first ?? null);
        };
        const trailing = attributeOf(bonus?.[2]);
        const flat = near.match(
            /^[^,.;+]{0,24}?\+\s*(\d+)(?!\s*[x×*d\d])(?!\s*(?:n[ao]s?|em|de) (?:acerto|cd|rolage))/
        )?.[1];
        return {
            die: `${m[1]}d${m[2]}`,
            cls:
                ['20', '100'].includes(m[2]) && !/^[^.;,]{0,20}?\bdanos?\b/.test(near)
                    ? 'teste'
                    : classify(before, near),
            type: type ? damageType(type) : null,
            attribute: trailing ?? attributeOf(lead?.[2]),
            times: Number((trailing ? (bonus[1] ?? bonus[3]) : (lead?.[1] ?? lead?.[3])) ?? 1),
            flat: Number(flat ?? lead?.[2].match(/^\d+$/)?.[0] ?? 0),
        };
    });
}
/* ---------------------------------------------------------------- custo e níveis */
const UNAVAILABLE =
    /nao e possivel (?:usar|utilizar)|nao pode ser (?:usad|utilizad)|indisponivel|nao disponivel|bloquead[ao] neste nivel|ainda nao (?:possui|tem|desbloqueou)/;
const SAME_AS_BEFORE =
    /igual ao (?:nivel )?anterior|mesmo(?:s)? (?:dano|efeito|valor|dados)|mantem o (?:dano|efeito)|efeitos? do nivel anterior/;
/** Custo em PDR (ou Cristais, na Nevasca) escrito num trecho; `null` quando o trecho não o declara. */
export function parseCost(raw) {
    const text = fold(raw);
    const unit = '(?:pdr|pontos? de respiracao|crista(?:l|is))';
    const declared = text.match(
        new RegExp(`custo[^.;\\d]{0,40}?(\\d+)\\s*(?:${unit}|$|\\||[.;,])`)
    );
    if (declared) return Number(declared[1]);
    const all = [...text.matchAll(new RegExp(`(\\d+)\\s*${unit}`, 'g'))].filter(
        (m) =>
            !/(?:recupera\w*(?: aumenta para)?|ganha\w*|perde\w*|restaura\w*|gast\w+ mais|adicional de|reduz\w*(?: em)?|\+|cada|maximo de|total de)\s*(?:de |em )?$/.test(
                text.slice(0, m.index)
            ) &&
            !/^\s*(?:por|para cada|a cada|extra|adiciona|a mais)/.test(
                text.slice(m.index + m[0].length)
            )
    );
    return all.length ? Number(all.at(-1)[1]) : null;
}
/** Custo do nível quando a linha termina em "**N PDR.**" (formato das fichas): evita pegar "custo diminui para 2 PDR" no meio do texto. */
export function trailingCost(raw) {
    const m = String(raw ?? '')
        .trim()
        .match(/\*\*\s*(\d+)\s*PDR[^*]*\*\*\.?\s*$/i);
    return m ? Number(m[1]) : null;
}
const LEVEL_RE =
    /^(?:[-*•>]\s+)?\**\s*n[ií]ve(l|is)\s+(\d)(?:\s*(?:º|ª))?(?:\s*(a|ao|at[eé]|e|,|[-–—])\s*(?:n[ií]vel\s+)?(\d)(?!\s*d\d))?/i;
/** Níveis cobertos pela linha ("Nível 2", "Níveis 1 e 2", "Nível 1 a 4") e o texto que sobra. */
export function levelLine(line) {
    const m = line.match(LEVEL_RE);
    if (!m) return null;
    const from = Number(m[2]);
    // "Nível 1 - 3 alvos" não é intervalo: hífen só vale no plural.
    const ranged = m[4] && (m[1] === 'is' || !/[-–—,]/.test(m[3]));
    const to = ranged ? Number(m[4]) : from;
    const head = ranged ? m[0] : m[0].slice(0, m[4] ? m[0].lastIndexOf(m[3]) : undefined);
    const levels = LEVELS.filter((l) =>
        ranged && m[3].toLowerCase() === 'e' ? l === from || l === to : l >= from && l <= to
    );
    return levels.length
        ? {
              levels,
              rest: line.slice(head.length).replace(/^[\s*:–—-]+/, ''),
          }
        : null;
}
const splitRow = (line) =>
    line
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim());

function parseLevels(lines) {
    const blocks = [];
    let block = null;
    let open = [];
    let columns = null;
    let variant = '';
    const start = (levels, rest) => {
        // Nível que não avança = outra tabela, uso ou variante da mesma Forma.
        if (!block || block.variant !== variant || levels[0] <= block.last)
            blocks.push(
                (block = {
                    variant,
                    last: 0,
                    levels: {},
                })
            );
        for (const l of levels)
            block.levels[l] = {
                text: rest,
            };
        block.last = levels.at(-1);
        open = levels;
    };
    for (const line of lines) {
        if (/^\s*\|/.test(line)) {
            const cells = splitRow(line);
            if (/^[\s|:-]+$/.test(line)) continue;
            const level =
                levelLine(cells[0]) ??
                (columns?.[0] && /nivel/.test(norm(columns[0]))
                    ? levelLine(`Nível ${cells[0].replace(/\*/g, '')}`)
                    : null);
            if (!level) columns = cells;
            else
                start(
                    level.levels,
                    [level.rest, ...cells.slice(1).map((c, i) => `${columns?.[i + 1] ?? ''}: ${c}`)]
                        .filter(Boolean)
                        .join(' | ')
                );
            continue;
        }
        if (/^#{3,}\s/.test(line)) {
            variant = plain(line.replace(/^#+/, ''));
            const level = levelLine(variant);
            if (level) start(level.levels, level.rest);
            else open = [];
            continue;
        }
        const level = levelLine(line.trim());
        if (level) {
            start(level.levels, level.rest);
            continue;
        }
        if (!line.trim() || !open.length) continue;
        // Continuação: "Nível 1 - Subtítulo" com o texto nas linhas de baixo, ou a linha "Custo:" do nível.
        const current = block.levels[open[0]];
        const complete = parseCost(current.text) != null;
        if (!complete && !/^\**(?:tipo de manobra|observa|nota)/i.test(line.trim()))
            for (const l of open) block.levels[l].text += ` ; ${line.trim()}`;
        else open = [];
    }
    return blocks.map(({ variant: name, levels }) => {
        let previous = null;
        const parsed = {};
        for (const [level, { text }] of Object.entries(levels)) {
            const folded = fold(text);
            const available = !(UNAVAILABLE.test(folded) && !/\d\s*d\s*\d/.test(folded));
            let dice = available ? parseDice(text) : [];
            // "O dano aumenta para 3d6": o dado sem classe herda a do nível de baixo, na mesma posição.
            dice = dice.map((d, i) => ({
                ...d,
                cls: d.cls ?? previous?.dice[i]?.cls ?? null,
                type: d.type ?? previous?.dice[i]?.type ?? null,
            }));
            if (available && !dice.length && previous && SAME_AS_BEFORE.test(folded))
                dice = previous.dice;
            parsed[level] = {
                available,
                cost: available ? (trailingCost(text) ?? parseCost(text)) : null,
                dice,
                text,
            };
            if (available) previous = parsed[level];
        }
        return {
            variant: name,
            levels: parsed,
        };
    });
}
/* ---------------------------------------------------------------- Forma */
function parseAction(lines) {
    const line =
        lines.find((l) => /tipo de (?:manobra|a[cç][aã]o)/i.test(l)) ??
        lines.find((l) => /^\W*\**(?:tipo|a[cç][aã]o)\**:\**\s/i.test(l));
    if (!line) return null;
    const label = plain(line)
        .replace(/^.*?(?:tipo de (?:manobra|a[cç][aã]o)|tipo|a[cç][aã]o)\s*:?\s*/i, '')
        .split(/\.\s|\(|;/)[0]
        .replace(/\.$/, '')
        .trim();
    const text = fold(label);
    if (/exceto|todas as|integrada|sequencia/.test(text))
        return {
            label,
            keys: null,
            mode: null,
        };
    const keys = ACTIONS.filter(([, re]) => re.test(text)).map(([key]) => key);
    if (!keys.length)
        return {
            label,
            keys: null,
            mode: null,
        };
    return {
        label,
        keys,
        mode: keys.length === 1 ? 'one' : /\bou\b|\//.test(text) ? 'or' : 'and',
    };
}

function parseBody(lines) {
    const blocks = parseLevels(lines);
    const firstRow = lines.findIndex((l) => levelLine(l.trim().replace(/^\|\s*/, '')));
    const intro = firstRow < 0 ? lines : lines.slice(0, firstRow);
    const outside = lines.filter((l) => !levelLine(l.trim()) && !/^\s*\|/.test(l));
    const fixed = intro.find((l) => /custo/i.test(l) && parseCost(l) != null);
    const text = fold(lines.join(' . '));
    const types = new Set(
        blocks.flatMap((b) =>
            Object.values(b.levels).flatMap((l) =>
                l.dice.filter((d) => d.cls === 'dano' && d.type).map((d) => d.type)
            )
        )
    );
    for (const m of text.matchAll(
        /(?:tipo de dano\s*:?\s*|\bdanos? (?:do tipo |de |por )?)([a-z]+)/g
    ))
        if (TYPE_WORDS.includes(m[1])) types.add(damageType(m[1]));
    return {
        action: parseAction(lines),
        fixedCost: fixed ? parseCost(fixed) : null,
        blocks,
        looseDice: parseDice(outside.join(' . ')),
        types: [...types].sort(),
        statuses: STATUS_WORDS.filter(([, re]) => re.test(norm(text))).map(([id]) => id),
        minLevel:
            Number(
                text.match(
                    /(?:disponivel|utilizavel|liberad[ao]|desbloquead[ao])[^.;]{0,20}?(?:a partir d[eo]|no|com) (?:o )?nivel (\d)/
                )?.[1] ?? 0
            ) || null,
        mentionsPdr: /\bpdr\b|cristais/.test(text),
    };
}
const FORM_HEADING =
    /^(?:\d+\.\s*)?(\d+)\s*[ºª°o]\s*(estilo|forma|presa|hora|pacto)\b\s*[-–—:]*\s*(.*)$/i;
/** Seções da ficha: `##` e as passivas em `###`. As numeradas são Formas; as demais ficam com `kind: "outra"`. */
export function parseSheet(source) {
    const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
    const heads = [];
    lines.forEach((line, i) => {
        const m = line.match(/^(#{1,3})\s+(.*)$/);
        if (m)
            heads.push({
                depth: m[1].length,
                title: plain(m[2]),
                start: i,
                passive: m[1].length === 3 && /^\W*passiva/i.test(m[2]),
            });
    });
    const endOf = (head, i, depth) =>
        heads.slice(i + 1).find((h) => h.depth <= depth)?.start ?? lines.length;
    // A passiva em `###` sai do corpo da Forma que a contém; as variações depois dela continuam na Forma.
    const passives = heads
        .map((h, i) => (h.passive ? [h.start, endOf(h, i, 3)] : null))
        .filter(Boolean);
    return heads.flatMap((head, i) => {
        if (head.depth === 3 && !head.passive) return [];
        const form = head.depth === 2 ? head.title.match(FORM_HEADING) : null;
        const end = endOf(head, i, head.depth);
        const body = lines.slice(head.start + 1, end).filter((_, n) => {
            const at = head.start + 1 + n;
            return head.passive || !passives.some(([from, to]) => at >= from && at < to);
        });
        return {
            kind: form ? 'forma' : 'outra',
            order: form ? Number(form[1]) : null,
            name: (form ? form[3] : head.title).replace(/^[\s"“]+|[\s"”]+$/g, ''),
            line: head.start + 1,
            ...parseBody(body),
        };
    });
}
/** Primeiro nível em que a Forma pode ser usada em algum bloco; `null` se a ficha não separa níveis. */
export function firstLevel(section) {
    const open = section.blocks.flatMap((b) =>
        Object.entries(b.levels)
            .filter(([, l]) => l.available)
            .map(([n]) => Number(n))
    );
    return open.length ? Math.min(...open) : section.minLevel;
}
/* ---------------------------------------------------------------- fichas x catálogo */
/** key do catálogo → { file, sections }. Casa pelo nome da Respiração, sem acento e sem artigo. */
export function readSheets(breathings) {
    const files = readdirSync(SHEETS_DIR).filter((f) => f.endsWith('.md'));
    const core = (name) =>
        norm(name.replace(/\.md$/, ''))
            .replace(/^respiracao d(?:a|o|as|os|e) /, '')
            .replace(/s$/, '');
    const byName = new Map(files.map((f) => [core(f), f]));
    return new Map(
        breathings.map(({ key, name }) => {
            const file = byName.get(core(name)) ?? byName.get(core(key));
            return [
                key,
                file
                    ? {
                          file,
                          sections: parseSheet(readFileSync(`${SHEETS_DIR}${file}`, 'utf8')),
                      }
                    : null,
            ];
        })
    );
}
// Mesma Forma com outro nome no catálogo: a romanização antiga do catálogo é a da ficha.
export const FORM_ALIASES = Object.freeze({
    chamas_01: 3,
    nevoa_04: 4,
    pedra_03: 3,
    pedra_05: 5,
    serpente_01: 1,
    serpente_02: 2,
    serpente_03: 3,
    som_04: 4,
    vento_04: 3,
    vento_07: 6,
});
// Nome parecido, conteúdo diferente: a seção da ficha é uma passiva ou regra do familiar, não esta Forma.
const NOT_THE_SAME = Object.freeze(['lobo_01', 'tigre_04']);
const bare = (name) =>
    norm(name)
        .replace(/\b(?:passivas?|especial|leia antes.*|d[aeo] (?:neve|luz))\b/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
/** Casa por nome (nunca por posição); o resto fica em `extra` (só catálogo) e `missing` (só ficha). */
export function matchForms(forms, sections) {
    const free = new Set(sections);
    const pairs = [];
    const extra = [];
    const take = (section) => (free.delete(section), section);
    for (const form of forms) {
        const alias = FORM_ALIASES[form.id];
        const wanted = bare(form.name);
        const section =
            !NOT_THE_SAME.includes(form.id) &&
            ((alias && [...free].find((s) => s.kind === 'forma' && s.order === alias)) ||
                [...free].find((s) => bare(s.name) === wanted) ||
                [...free].find(
                    (s) =>
                        wanted.length > 5 &&
                        bare(s.name).length > 5 &&
                        (bare(s.name).includes(wanted) || wanted.includes(bare(s.name)))
                ));
        if (section)
            pairs.push({
                form,
                section: take(section),
            });
        else extra.push(form);
    }
    return {
        pairs,
        extra,
        missing: [...free].filter((s) => s.kind === 'forma'),
        others: [...free].filter((s) => s.kind === 'outra'),
    };
}
/* ---------------------------------------------------------------- comparação */
/** Estados de cada campo e a marca de pendência; sem marca, não há o que corrigir. */
export const STATES = Object.freeze({
    igual: '',
    fichaOmissa: '',
    omisso: '?', // a ficha diz, o catálogo está vazio
    parcial: '+', // o catálogo traz um dos valores da ficha e perde os outros (variações, golpes extras)
    contradiz: '!', // os dois dizem, e diferem
    naoExtraido: '~', // o leitor não entendeu a ficha: conferir à mão
});
const diceKey = ({ die, attribute, times = 1, flat }) =>
    `${die}${flat ? `+${flat}` : ''}${attribute ? `+${times > 1 ? `${times}*` : ''}${attribute}` : ''}`;
const joined = (dice) => dice.map(diceKey).sort().join(' ');
/** Fórmula do catálogo ("2d10 + 2 * @dex") nas mesmas peças que o leitor tira da ficha. */
export function catalogDice(formula) {
    const text = String(formula ?? '').toLowerCase();
    const dice = [...text.matchAll(/(\d+)d(\d+)/g)].map((m) => ({
        die: m[0],
        attribute: null,
        times: 1,
        flat: 0,
    }));
    const attribute = text.match(/(?:(\d+)\s*\*\s*)?@(\w+)/);
    const flat = text.match(/(?:^|\+)\s*(\d+)\s*(?![\d d*])(?:$|\+)/);
    if (!dice.length)
        return text.trim()
            ? [
                  {
                      die: '',
                      attribute: attribute?.[2] ?? null,
                      times: Number(attribute?.[1] ?? 1),
                      flat: Number(flat?.[1] ?? 0),
                  },
              ]
            : [];
    const last = dice.at(-1);
    if (attribute)
        Object.assign(last, {
            attribute: attribute[2],
            times: Number(attribute[1] ?? 1),
        });
    if (flat) last.flat = Number(flat[1]);
    return dice;
}
const sameSet = (a, b) => a.length === b.length && a.every((x) => b.includes(x));
/** Dados do nível; sem dado escrito, a ficha só acrescenta efeito e valem os do nível anterior. */
function inherited(block, level) {
    for (let n = level; n >= 1; n--) {
        const { available, dice = [], text = '' } = block.levels[n] ?? {};
        if (!available || !dice.length) continue;
        // "Igual ao nível anterior, porém ... nos 4d6 de dano da técnica": só cita os dados que já valiam.
        const before = SAME_AS_BEFORE.test(fold(text)) ? inherited(block, n - 1) : [];
        return dice.every((d) => !d.attribute && before.some((b) => b.die === d.die))
            ? before
            : dice;
    }
    return [];
}
const every = (value) => [value, value, value, value];
/**
 * Lido à mão nas fichas, por nível, onde o texto não segue o padrão "Nível N - ... X PDR". Só vale quando o leitor
 * não extrai nada. Custo com vários números é ficha com variações de custo; `null` é ficha que não diz o custo.
 */
const HAND_READ = {
    agua_03: {
        dano: ['@int', '@int', '@int + 1', '@int + 2'],
    },
    agua_04: {
        custo: every(1),
    },
    besta_09: {
        custo: every([1, 2]),
    },
    chamas_01: {
        custo: every(0),
    },
    grama_05: {
        custo: every(null),
    },
    grama_08: {
        custo: every([0, 3]),
    },
    luz_01: {
        custo: every(1),
    },
    luz_09: {
        custo: every(0),
    },
    raposa_01: {
        custo: every(0),
    },
    serpente_06: {
        custo: every([0, 1]),
    },
    flores_01: {
        custo: every(1),
    },
    flores_04: {
        custo: every([1, 2]),
    },
    cristal_01: {
        custo: every(2),
    },
    cristal_07: {
        custo: every(0),
    },
    metal_03: {
        dano: ['+2', '+4', '+6', '+8'],
    },
    metal_05: {
        custo: every([0, 1]),
    },
    sangue_05: {
        custo: every(0),
    },
    tempo_08: {
        custo: [0, 0, [0, 2], [0, 2]],
    },
    vagalume_02: {
        dano: ['', '1d4', '1d4', '1d4 + @car'],
    },
    veneno_01: {
        custo: every(0),
        dano: ['1d6 + @car + 1d4', '2d6 + @car + 1d4', '2d8 + @car + 1d4', '2d10 + @car + 1d4'],
    },
    insetos_01: {
        custo: every(1),
    },
};
/** Dados de dano da ficha por bloco no nível pedido (sem texto por nível, valem os do corpo). */
function sheetDamage(section, level) {
    const all = section.blocks.length
        ? section.blocks.filter((b) => b.levels[level]?.available).map((b) => inherited(b, level))
        : [section.looseDice];
    return {
        options: all.map((dice) => dice.filter((d) => d.cls === 'dano')),
        every: all.flat(),
    };
}

function compareDamage(entry, section, hand) {
    const { options, every } = sheetDamage(section, entry.level);
    const loose = section.looseDice.filter((d) => d.cls === 'dano');
    const sheet = options.filter((o) => o.length);
    const catalog = catalogDice(entry.damage); // `wound` é a parte em Ferida, já somada em `damage`
    const shown = sheet.length
        ? [...new Set(sheet.map(joined))].join(' / ')
        : loose.length
          ? `${joined(loose)} (corpo)`
          : '';
    if (!catalog.length) {
        if (sheet.length)
            return {
                state: 'omisso',
                sheet: shown,
            };
        if (hand?.dano?.[entry.level - 1])
            return {
                state: 'omisso',
                sheet: hand.dano[entry.level - 1],
            };
        return every.some((d) => !d.cls)
            ? {
                  state: 'naoExtraido',
                  sheet: joined(every.filter((d) => !d.cls)),
              }
            : {
                  state: 'igual',
                  sheet: shown,
              };
    }
    const written = [...sheet.flat(), ...loose];
    const same = (dice) => {
        const open = dice.map((d) =>
            d.attribute === ANY_ATTRIBUTE
                ? {
                      ...d,
                      attribute: catalog.find((c) => c.die === d.die)?.attribute ?? null,
                  }
                : d
        );
        return joined(open) === joined(catalog);
    };
    const oneOf = (value) => written.some((d) => same(catalog.map((c) => (c === value ? d : c))));
    if (sheet.some((o) => same(o) || same([...o, ...loose])) || same(loose))
        return {
            state: new Set(sheet.map(joined)).size > 1 ? 'parcial' : 'igual',
            sheet: shown,
        };
    if (written.length && catalog.every(oneOf))
        return {
            state: 'parcial',
            sheet: shown,
        };
    if (written.length)
        return {
            state: 'contradiz',
            sheet: shown,
        };
    // Sem palavra que classifique o dado, só o mesmo valor do catálogo resolve; o resto fica para leitura à mão.
    const unclassified = every.filter((d) => !d.cls);
    if (same(unclassified))
        return {
            state: 'igual',
            sheet: joined(unclassified),
        };
    const read = hand?.dano?.[entry.level - 1];
    if (read != null)
        return {
            state: same(catalogDice(read)) ? 'igual' : 'contradiz',
            sheet: read || 'sem dado de dano',
        };
    const other = [...every, ...section.looseDice].find((d) =>
        catalog.some((c) => c.die === d.die)
    );
    if (other && !other.cls)
        return {
            state: 'naoExtraido',
            sheet: diceKey(other),
        };
    if (other)
        return {
            state: 'contradiz',
            sheet: `${diceKey(other)} é ${other.cls}`,
        };
    return {
        state: catalog.some((c) => c.die) ? 'contradiz' : 'naoExtraido',
        sheet: 'sem dado de dano',
    };
}

function compareCost(entry, section, hand) {
    const costs = section.blocks
        .map((b) => b.levels[entry.level])
        .filter((l) => l?.available)
        .map((l) => l.cost)
        .filter((c) => c != null);
    const values = section.fixedCost != null ? [section.fixedCost] : [...new Set(costs)];
    if (!values.length && hand?.custo) {
        const read = hand.custo[entry.level - 1];
        if (read == null)
            return {
                state: 'fichaOmissa',
                sheet: 'custo não especificado',
            };
        values.push(...[read].flat());
    }
    if (values.includes(entry.cost))
        return {
            state: values.length > 1 ? 'parcial' : 'igual',
            sheet: values.join(' / '),
        };
    if (values.length)
        return {
            state: 'contradiz',
            sheet: values.join(' / '),
        };
    if (!section.mentionsPdr)
        return {
            state: entry.cost ? 'contradiz' : 'fichaOmissa',
            sheet: 'sem custo',
        };
    return {
        state: 'naoExtraido',
        sheet: '?',
    };
}
const actionText = (action) => action.keys.join(action.mode === 'or' ? ' ou ' : ' + ');

function compareAction(form, section) {
    const { action } = section;
    if (!action)
        return {
            state: 'fichaOmissa',
            sheet: '',
        };
    if (!action.keys)
        return {
            state: 'naoExtraido',
            sheet: action.label,
        };
    if (!form.action.keys.length)
        return {
            state: 'omisso',
            sheet: actionText(action),
        };
    const equal =
        sameSet(action.keys, form.action.keys) &&
        (action.keys.length === 1 || action.mode === form.action.mode);
    return {
        state: equal ? 'igual' : 'contradiz',
        sheet: actionText(action),
    };
}

function compareTypes(form, section) {
    const catalog = [
        ...new Set(
            [form.baseDamageType, ...form.levels.flatMap((l) => l.damageTypes ?? [])]
                .filter(Boolean)
                .map(damageType)
        ),
    ].filter((t) => !['sangramento', 'envenenamento'].includes(t));
    const sheet = section.types;
    if (!sheet.length)
        return {
            state: 'fichaOmissa',
            sheet: 'sem tipo',
            catalog,
        };
    if (!catalog.length)
        return {
            state: 'omisso',
            sheet: sheet.join(', '),
            catalog,
        };
    return {
        state: sameSet(sheet, catalog)
            ? 'igual'
            : catalog.every((t) => sheet.includes(t))
              ? 'omisso'
              : 'contradiz',
        sheet: sheet.join(', '),
        catalog,
    };
}

function compareLevel(form, section) {
    const first = firstLevel(section);
    if (first == null)
        return {
            state: 'fichaOmissa',
            sheet: '',
            offered: [],
        };
    const offered = form.levels.map((l) => l.level).filter((n) => n >= form.requiredBreathingLevel);
    const wrong = offered.filter(
        (n) =>
            n < first ||
            (section.blocks.some((b) => b.levels[n]) &&
                !section.blocks.some((b) => b.levels[n]?.available))
    );
    const equal = form.requiredBreathingLevel === first && !wrong.length;
    return {
        state: equal ? 'igual' : 'contradiz',
        sheet: `N${first}`,
        offered,
    };
}

function compareStatus(form, section) {
    const catalog = [...new Set(form.levels.flatMap((l) => [l.status, l.buff]).filter(Boolean))];
    if (!section.statuses.length)
        return {
            state: 'fichaOmissa',
            sheet: '',
        };
    return {
        state: catalog.length ? 'igual' : 'omisso',
        sheet: section.statuses.join(', '),
    };
}
/** Campo → { state, sheet } e, para custo e dano, um resultado por nível do catálogo. */
export function compareForm(form, section) {
    const first = firstLevel(section) ?? 1;
    const usable = form.levels.filter(
        (l) => l.level >= first && l.level >= form.requiredBreathingLevel
    );
    const perLevel = (compare) =>
        Object.fromEntries(usable.map((l) => [l.level, compare(l, section)]));
    return {
        acao: compareAction(form, section),
        nivel: compareLevel(form, section),
        custo: perLevel((l) => compareCost(l, section, HAND_READ[form.id])),
        dano: perLevel((l) => compareDamage(l, section, HAND_READ[form.id])),
        tipo: compareTypes(form, section),
        status: compareStatus(form, section),
    };
}
/** Pendência da Forma em uma linha: "acao? custo!34 dano+1234 status?". Vazio = ficha e catálogo batem. */
export function pendingLine(result) {
    const out = [];
    for (const [field, value] of Object.entries(result)) {
        if ('state' in value) {
            if (STATES[value.state]) out.push(field + STATES[value.state]);
            continue;
        }
        for (const mark of ['?', '+', '!', '~']) {
            const levels = Object.keys(value).filter((n) => STATES[value[n].state] === mark);
            if (levels.length) out.push(field + mark + levels.join(''));
        }
    }
    return out.join(' ');
}
