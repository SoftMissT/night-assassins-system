/**
 * Contrato das Formas como Itens (fase 2): as 43 Respirações das fichas, o pacote commitado e a integração de
 * pack/schema. Os testes que leem as fichas são pulados quando plans/docs-sistema não existe (a pasta é local,
 * fora do Git). O pacote commitado e o schema rodam sempre.
 *
 * A cobertura de texto é feita aqui, com normalização própria (não usa o plainLine do gerador).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll, sheetsAvailable, SHEETS_DIR, OUT_DIR, writeFormasSources } from '../tools/build-formas-sources.mjs';
import { BATCH_ALL } from '../tools/lib/formas.mjs';
import { diffCatalogItems } from '../tools/diff-catalogo-itens.mjs';
import { checkLevel, checkComboSteps, validateSystem, MECHANICS, LEVEL_NUMBERS, FORM_ITEM_LABELS } from '../module/core/forms-item.mjs';
import { formsSchemas } from '../module/data/forms.mjs';
import { TYPED } from '../tools/lib/tipadas/index.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HAS_SHEETS = sheetsAvailable();
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/** Normalização própria dos testes: só letras e dígitos, minúsculas. Igual dos dois lados, sem markdown. */
const key = (s) => String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

/** Respirações com transcrição tipada (fase 3): o contrato delas está em tests/formas-tipadas.test.mjs. */
const legacyOnly = (f) => !Object.hasOwn(TYPED, f.system.breathing);

/** Linhas da ficha citadas por Itens (campo `sheet` ou `source`, "arquivo:Lnn-Lmm;Lkk"). */
function citedLines(items) {
    const out = new Set();
    for (const it of items) {
        for (const part of String(it.system.sheet ?? '').split(';')) {
            const m = /L(\d+)(?:-L(\d+))?/.exec(part);
            if (!m) continue;
            for (let n = Number(m[1]); n <= Number(m[2] ?? m[1]); n++) out.add(n);
        }
    }
    return out;
}

/** Todas as strings de um valor, recursivamente. */
function strings(value, out = []) {
    if (typeof value === 'string') out.push(value);
    else if (Array.isArray(value)) value.forEach((v) => strings(v, out));
    else if (value && typeof value === 'object') Object.values(value).forEach((v) => strings(v, out));
    return out;
}

/* ------------------------------------------------------------------ pacote commitado (sempre roda) */

const PACK_FILES = readdirSync(OUT_DIR).filter((f) => f.endsWith('.json'));
const PACK = PACK_FILES.map((f) => JSON.parse(readFileSync(join(OUT_DIR, f), 'utf8')));
const PACK_FOLDERS = PACK.filter((d) => d._key.startsWith('!folders!'));
const PACK_ITEMS = PACK.filter((d) => d._key.startsWith('!items!'));

describe('Formas como Itens: pacote commitado (sempre roda)', () => {
    test('43 pastas e 497 Itens, um por documento, sem IDs repetidos', () => {
        assert.equal(PACK_FOLDERS.length, 43);
        // Fase 3: Vento vira 14 Formas (variações são Itens) + 1 combo (Impulso Aéreo): +5 e +1 sobre 477.
        assert.equal(PACK_ITEMS.length, 497);
        const ids = PACK.map((d) => d._id);
        assert.equal(new Set(ids).size, ids.length);
        for (const id of ids) assert.match(id, /^[0-9a-f]{16}$/);
    });

    test('cada Item passa no schema, pertence a uma pasta existente e tem ícone', () => {
        const folderIds = new Set(PACK_FOLDERS.map((f) => f._id));
        for (const it of PACK_ITEMS) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
            assert.ok(folderIds.has(it.folder), `${it.name}: pasta ausente`);
            assert.equal(typeof it.img, 'string', it.name);
        }
    });

    test('combos do pacote resolvem cada passo para um Item de Forma do pacote', () => {
        const keys = new Set(PACK_ITEMS.filter((i) => i.type === 'form').map((i) => i.system.itemKey));
        for (const it of PACK_ITEMS.filter((i) => i.type === 'form-combo')) {
            assert.deepEqual(checkComboSteps(it.system, keys), [], it.name);
        }
    });

    test('nenhum texto do pacote traz markdown, separador ou frontmatter', () => {
        for (const s of strings(PACK_ITEMS)) {
            assert.ok(!s.includes('*'), `asterisco em: ${s.slice(0, 60)}`);
            assert.notEqual(s.trim(), '---');
            assert.ok(!/^(title|aliases|tags|date_created):/m.test(s), `frontmatter em: ${s.slice(0, 60)}`);
        }
    });
});

/* ------------------------------------------------------------------ fichas (pula sem plans/) */

const SHARED = HAS_SHEETS ? buildAll() : null;
const forms = () => SHARED.items.filter((i) => i.type === 'form');
const byBreathing = (k) => SHARED.items.filter((i) => i.system.breathing === k);
const typedLevels = (f) => [
    ...f.system.levels.map((l) => [f, l]),
    ...f.system.variants.flatMap((v) => v.levels.map((l) => [f, l])),
];

/**
 * Exceções nominais da regra "PDR do nível é a última menção do texto". Cada uma explica por que o texto do
 * nível escreve outro PDR depois do custo (ou o custo é fixo da Forma e o nível só escreve ganho).
 */
const PDR_EXCEPTIONS = new Map([
    ['insetos 1 N3', 'duas variações com custo próprio na mesma linha de nível (V1 3 PDR, V2 2 PDR)'],
    ['corvo 6 N2', 'segundo conjunto de níveis na mesma Forma (modo), com outro custo ("Nível 2 - 1 PDR"); incerto'],
    ['corvo 6 N3', 'segundo conjunto de níveis na mesma Forma ("Nível 3 - 2 PDR"); incerto'],
    ['corvo 6 N4', 'segundo conjunto de níveis na mesma Forma (modo); incerto'],
    ['insetos 3 N2', 'segundo conjunto de níveis na mesma Forma (7 PDR e 6 PDR no mesmo nível 2); incerto'],
    ['tempo 4', 'custo fixo de 2 PDR no corpo; cada nível escreve o PDR recuperado (+1 a +4)'],
    ['tinta 7 N1', 'sem custo em PDR; o nível escreve a recuperação de 3 PDR'],
    ['tinta 7 N2', 'custo em PDV, sem PDR; o nível escreve a recuperação de 6 PDR'],
]);
const excepted = (label) => PDR_EXCEPTIONS.has(label) || PDR_EXCEPTIONS.has(label.split(' N')[0]);

describe('Formas como Itens: contagens e schema das fichas', { skip: !HAS_SHEETS }, () => {
    test('370 Formas, 118 passivas, 9 combos nas 43 Respirações (fase 3b: Vento, Chamas, Neve, Nevasca, Pedra, Metal, Sangue, Névoa e Trovão tipadas)', () => {
        // Vento: variações viram Itens (+5 Formas). Chamas: 9 Formas (Proteção de Aliados vira Item) e Esquentar como passiva única (-1).
        // Neve: 9 Formas (+2: intensificações da 4ª e da 6ª como Itens irmãos) e 3 passivas (Congelar, Estado, Ressonância) no lugar de 1.
        // Trovão: 11 Formas (Padrão, Seis e Oito Dobras; 4º e 6º com dois usos cada) e as 6 passivas da ficha.
        assert.equal(forms().length, 370);
        assert.equal(SHARED.items.filter((i) => i.type === 'breathing-passive').length, 118);
        assert.equal(SHARED.items.filter((i) => i.type === 'form-combo').length, 9);
        const levels = forms().flatMap((f) => f.system.levels);
        // Vento: 9 Formas + 5 variações viram 14 Itens de Forma (56 níveis); a conta conta Itens de Forma, não variações.
        assert.equal(levels.length, 1480);
        assert.equal(levels.filter((l) => l.gap === 'intencional').length, 142);
    });

    test('contagem por Respiração (43): Formas, passivas, combos e lacunas', () => {
        const expect = {
            vento: { forms: 14, passives: 3, combos: 1, gaps: 9 },
            chamas: { forms: 9, passives: 1, combos: 1, gaps: 5 },
            neve: { forms: 9, passives: 3, combos: 0, gaps: 4 },
            nevasca: { forms: 15, passives: 5, combos: 2, gaps: 0 },
            pedra: { forms: 6, passives: 2, combos: 0, gaps: 2 },
            metal: { forms: 8, passives: 6, combos: 0, gaps: 3 },
            sangue: { forms: 12, passives: 2, combos: 0, gaps: 4 },
            nevoa: { forms: 8, passives: 3, combos: 4, gaps: 2 },
            agua: { forms: 11, passives: 0, combos: 0, gaps: 3 },
            aranha: { forms: 6, passives: 1, combos: 0, gaps: 0 },
            corvo: { forms: 6, passives: 4, combos: 0, gaps: 2 },
            eclipse: { forms: 5, passives: 2, combos: 0, gaps: 0 },
            grama: { forms: 7, passives: 2, combos: 0, gaps: 1 },
            insetos: { forms: 4, passives: 1, combos: 0, gaps: 3 },
            luz: { forms: 7, passives: 2, combos: 0, gaps: 3 },
            magma: { forms: 8, passives: 2, combos: 0, gaps: 3 },
            raposa: { forms: 8, passives: 4, combos: 0, gaps: 6 },
            sonhos: { forms: 9, passives: 4, combos: 0, gaps: 3 },
            tempo: { forms: 10, passives: 4, combos: 0, gaps: 2 },
            vagalume: { forms: 8, passives: 1, combos: 0, gaps: 5 },
            dragao: { forms: 8, passives: 2, combos: 0, gaps: 5 },
            cristal: { forms: 8, passives: 2, combos: 0, gaps: 3 },
            lua: { forms: 16, passives: 2, combos: 0, gaps: 17 },
            serpente: { forms: 5, passives: 2, combos: 0, gaps: 0 },
            veneno: { forms: 10, passives: 5, combos: 0, gaps: 5 },
            tormenta: { forms: 8, passives: 3, combos: 0, gaps: 3 },
            macaco: { forms: 9, passives: 4, combos: 0, gaps: 8 },
            tartaruga: { forms: 9, passives: 2, combos: 0, gaps: 3 },
            estrelas: { forms: 10, passives: 3, combos: 0, gaps: 0 },
            tinta: { forms: 10, passives: 4, combos: 0, gaps: 0 },
            ameixeira: { forms: 12, passives: 5, combos: 0, gaps: 3 },
            amor: { forms: 8, passives: 2, combos: 0, gaps: 4 },
            tigre: { forms: 10, passives: 3, combos: 0, gaps: 1 },
            sol: { forms: 12, passives: 2, combos: 1, gaps: 6 },
            som: { forms: 8, passives: 4, combos: 0, gaps: 4 },
            cerejeira: { forms: 6, passives: 1, combos: 0, gaps: 1 },
            sombras: { forms: 7, passives: 2, combos: 0, gaps: 2 },
            trovao: { forms: 11, passives: 6, combos: 0, gaps: 6 },
            besta: { forms: 10, passives: 0, combos: 0, gaps: 3 },
            madeira: { forms: 6, passives: 1, combos: 0, gaps: 1 },
            flores: { forms: 7, passives: 3, combos: 0, gaps: 2 },
            areia: { forms: 9, passives: 0, combos: 0, gaps: 5 },
            lobo: { forms: 1, passives: 8, combos: 0, gaps: 0 },
        };
        assert.equal(Object.keys(expect).length, 43);
        assert.deepEqual(Object.keys(expect).sort(), BATCH_ALL.map((b) => b.key).sort());
        for (const [k, want] of Object.entries(expect)) {
            const own = byBreathing(k);
            const f = own.filter((i) => i.type === 'form');
            const got = {
                forms: f.length,
                passives: own.filter((i) => i.type === 'breathing-passive').length,
                combos: own.filter((i) => i.type === 'form-combo').length,
                gaps: f.flatMap((x) => x.system.levels).filter((l) => l.gap === 'intencional').length,
            };
            assert.deepEqual(got, want, k);
        }
    });

    test('toda Forma tem 4 níveis; lacuna só com mecânica nula e texto da ficha ("Não é possível", "Indisponível" ou sem linha); demais com mecânica do enum', () => {
        for (const f of forms()) {
            assert.equal(f.system.levels.length, 4, f.name);
            for (const l of f.system.levels) {
                const problems = [];
                checkLevel(l, `${f.name} N${l.level}`, problems);
                assert.deepEqual(problems, [], `${f.name} N${l.level}`);
                if (l.gap === 'intencional') {
                    assert.equal(l.mechanic, null);
                    assert.match(l.note, /não é possível|indispon[ií]vel|sem linha na ficha/i, `${f.name} N${l.level}: lacuna sem o texto da ficha`);
                } else {
                    assert.ok(MECHANICS.includes(l.mechanic), `${f.name} N${l.level}`);
                }
            }
        }
    });

    test('todo Item passa no schema e combos resolvem cada passo para uma Forma emitida', () => {
        for (const it of SHARED.items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
        const keys = new Set(SHARED.items.filter((i) => i.type === 'form').map((i) => i.system.itemKey));
        for (const it of SHARED.items.filter((i) => i.type === 'form-combo')) {
            assert.deepEqual(checkComboSteps(it.system, keys), [], it.name);
        }
    });

    test('IDs são estáveis entre duas gerações, únicos e batem com o pacote commitado', () => {
        const again = buildAll();
        assert.deepEqual(again.items.map((i) => i._id), SHARED.items.map((i) => i._id));
        const ids = [...SHARED.folders, ...SHARED.items].map((d) => d._id);
        assert.equal(new Set(ids).size, ids.length);
        for (const d of [...SHARED.folders, ...SHARED.items]) {
            const committed = JSON.parse(readFileSync(join(OUT_DIR, `${d._id}.json`), 'utf8'));
            assert.deepEqual(JSON.parse(JSON.stringify(d)), committed, d.name);
        }
    });
});

describe('Formas como Itens: cobertura da ficha (texto)', { skip: !HAS_SHEETS }, () => {
    test('toda linha de conteúdo de cada uma das 43 fichas está num Item ou numa seção listada como pulada', () => {
        for (const b of BATCH_ALL) {
            const lines = readFileSync(join(SHEETS_DIR, b.file), 'utf8')
                .split(/\r?\n/)
                .map((raw, i) => ({ n: i + 1, raw }));
            const frontEnd = lines[0]?.raw.trim() === '---' ? lines.findIndex((r, i) => i > 0 && r.raw.trim() === '---') + 1 : 0;
            const ranges = SHARED.report.skipped.filter((s) => s.key === b.key);
            const inRange = (n) => ranges.some((s) => n >= s.from && n <= s.to);
            const corpus = key(strings(byBreathing(b.key)).join(' '));
            const cited = citedLines(byBreathing(b.key));
            const uncovered = lines
                .filter(({ n, raw }) => n > frontEnd && key(raw) !== '' && !inRange(n) && !cited.has(n))
                .filter(({ raw }) => !corpus.includes(key(raw)));
            assert.deepEqual(
                uncovered.slice(0, 5).map((x) => `${x.n}: ${x.raw.slice(0, 80)}`),
                [],
                `${b.key}: linhas sem destino`,
            );
        }
    });

    test('seções puladas (43 Respirações): exatamente as de apoio, histórico, exemplos, índices e títulos sem texto', () => {
        const skipped = (k) => SHARED.report.skipped.filter((s) => s.key === k).length;
        assert.deepEqual(
            Object.fromEntries(BATCH_ALL.map((b) => [b.key, skipped(b.key)])),
            {
                vento: 3, chamas: 3, neve: 2, nevasca: 4, pedra: 3, metal: 2, sangue: 7, nevoa: 3,
                agua: 2, aranha: 2, corvo: 3, eclipse: 3, grama: 2, insetos: 2, luz: 2, magma: 2, raposa: 3,
                sonhos: 2, tempo: 2, vagalume: 2, dragao: 3, cristal: 3, lua: 3, serpente: 2, veneno: 2,
                tormenta: 1, macaco: 1, tartaruga: 1, estrelas: 2, tinta: 2, ameixeira: 2, amor: 3, tigre: 2,
                sol: 2, som: 2, cerejeira: 2, sombras: 2, trovao: 4, besta: 2, madeira: 2, flores: 3, areia: 2, lobo: 3,
            },
        );
        const titles = SHARED.report.skipped.map((s) => s.title);
        for (const t of ['Histórico de Revisões', 'RESUMO DE MESA', 'Identidade da Respiração', 'Exemplo A O médico fica mais forte ao resistir']) {
            assert.ok(titles.includes(t), t);
        }
        assert.ok(!SHARED.items.some((i) => i.type === 'breathing-passive' && /hist[óo]rico|resumo|exemplo|identidade/i.test(i.name)));
    });

    test('PDR do nível é a última menção "N PDR" do próprio texto (o custo fica no fim do nível); exceções são nominais', () => {
        const violations = [];
        for (const f of forms().filter(legacyOnly)) {
            const sets = [
                { owner: f.system.note, levels: f.system.levels, tag: '' },
                ...f.system.variants.map((v, i) => ({ owner: v.note, levels: v.levels, tag: ` V${i + 1}` })),
            ];
            for (const { owner, levels, tag } of sets) {
                for (const l of levels) {
                    if (l.gap !== '' || l.cost.pdr === null) continue;
                    const label = `${f.system.breathing} ${f.system.order}${tag} N${l.level}`;
                    const mentions = [...l.note.matchAll(/(\d+)\s*PDR\b/g)].map((m) => Number(m[1]));
                    if (mentions.length === 0) {
                        // Custo fixo da Forma ou da variação: fica no texto do dono, não no nível.
                        if (!owner.includes(`${l.cost.pdr} PDR`)) violations.push(`${label}: PDR ${l.cost.pdr} sem menção no texto nem no corpo`);
                        continue;
                    }
                    // Custo composto escrito na ficha ("2 PDR para ativar + 1 PDR por turno"): o PDR do nível é o da ativação.
                    const composite = new RegExp(`${l.cost.pdr} PDR (?:para ativar|na ativação) \\+`).test(l.note);
                    if (!composite && mentions[mentions.length - 1] !== l.cost.pdr && !excepted(label)) {
                        violations.push(`${label}: PDR ${l.cost.pdr} ≠ última menção ${mentions}`);
                    }
                }
            }
        }
        assert.deepEqual(violations, []);
    });

    test('PDR nulo só em Formas com custo variável, sem custo por nível ou por variação; cada uma com incerto citando a linha', () => {
        const nulls = new Map();
        for (const f of forms().filter(legacyOnly)) {
            const n = typedLevels(f).filter(([, l]) => l.gap === '' && l.cost.pdr === null).length;
            if (n) nulls.set(`${f.system.breathing} ${f.system.order}`, n);
        }
        assert.deepEqual(Object.fromEntries(nulls), {
            'eclipse 5': 8,
            'grama 5': 4,
            'lua 12': 4,
            'madeira 4': 4,
            'flores 1': 4,
            'flores 4': 4,
        });
        for (const label of nulls.keys()) {
            const [b, o] = label.split(' ');
            const f = forms().find((i) => i.system.breathing === b && i.system.order === Number(o));
            assert.ok(f.system.uncertain.length > 0, `${label}: PDR nulo sem incerto`);
        }
    });

    test.skip('(movido para tests/formas-tipadas.test.mjs) dados NdM do Vento e Chamas batem com a ficha', () => {
        const dice = (s) => [...s.matchAll(/\d+d\d+/g)].map((m) => m[0]);
        for (const b of ['vento', 'chamas']) {
            for (const f of byBreathing(b).filter((i) => i.type === 'form')) {
                for (const [, l] of typedLevels(f)) {
                    if (l.gap !== '' || l.mechanic === 'texto') continue;
                    const typed = [l.damage, l.buff, l.test].join(' ');
                    for (const d of dice(l.note)) {
                        assert.ok(typed.includes(d), `${b} ${f.name} N${l.level}: ${d} fora do campo tipado`);
                    }
                }
            }
        }
    });

    test.skip('(movido para tests/formas-tipadas.test.mjs) casos tipados de Vento e Chamas', () => {
        const lvl = (b, o, n, v) => {
            const f = forms().find((i) => i.system.breathing === b && i.system.order === o);
            return v === undefined ? f.system.levels[n - 1] : f.system.variants[v].levels[n - 1];
        };
        assert.match(lvl('vento', 6, 3).damage, /2d6.*Perfurante/);
        assert.match(lvl('vento', 6, 4).damage, /4d6.*Perfurante/);
        assert.ok(lvl('vento', 7, 1).test.length > 0);
        assert.equal(lvl('vento', 8, 3).damage, '4d12 de Dano Cortante por Cicatriz permanente (mínimo 4d12)');
        assert.match(lvl('vento', 9, 4).damage, /2d10 por Cicatriz.*2d10 por ponto de DEX/);
        assert.match(lvl('chamas', 1, 3).damage, /1d4/);
        assert.match(lvl('chamas', 2, 4).damage, /FOR.*FDV/);
        assert.match(lvl('chamas', 9, 4).damage, /1d12 de Fogo/);
    });

    test.skip('(movido para tests/formas-tipadas.test.mjs) mecânica tipada de Vento e Chamas', () => {
        const open = ['vento', 'chamas'].flatMap((b) => byBreathing(b).filter((i) => i.type === 'form')).flatMap((f) => f.system.levels).filter((l) => l.gap === '');
        const texto = open.filter((l) => l.mechanic === 'texto').length;
        assert.ok(texto < open.length / 2, `texto demais: ${texto} de ${open.length}`);
    });

    test('desbloqueio: diferenças entre "Nível N de Respiração" da ficha e o primeiro nível disponível são listadas', () => {
        const diffs = SHARED.report.breathings.flatMap((b) => b.unlockDiffers.map((u) => `${b.key} ${u.ordinal} ${u.required}/${u.firstAvailable}`));
        assert.deepEqual(diffs, ['neve 7 3/1']);
        assert.equal(forms().find((f) => f.system.breathing === 'vento' && f.system.order === 8).system.requiredBreathingLevel, 3);
        assert.equal(forms().find((f) => f.system.breathing === 'vento' && f.system.order === 9).system.requiredBreathingLevel, 4);
    });

    test('maneuver lê a palavra certa ("Única" não vira "nica") e a chave de Sangue 2 é Ataque ou Única', () => {
        const v2 = forms().find((f) => f.system.breathing === 'vento' && f.system.order === 2);
        assert.equal(v2.system.maneuver.label, 'Única');
        assert.deepEqual(v2.system.maneuver.keys, ['única']);
        const s2 = forms().find((f) => f.system.breathing === 'sangue' && f.system.order === 2);
        assert.deepEqual(s2.system.maneuver.keys, ['ataque', 'única']);
        assert.equal(s2.system.maneuver.mode, 'or');
    });

    test('incertos ficam listados com a ficha de origem (arquivo:linha), não escondidos', () => {
        const u = SHARED.report.uncertain.join('\n');
        for (const t of [
            'Redemoinho de Poeira', 'Rengoku', 'Névoa Espectral', 'Coagulação Sanguínea', 'Colapso Circulatório',
            'Dança das Borboletas', 'Nostalgia', 'Íris do Céu Noturno', 'Maré Impressionante', 'Eclipse Verdadeiro',
            'Na Mira das Estacas', 'Sementes Acopladas', 'Manto de Cártamo', 'Raio Distante', 'Interação com as Formas',
        ]) {
            assert.ok(u.includes(t), t);
        }
        // Fase 3: Vento tipado (pendências únicas com arquivo:linha); a contagem muda a cada Respiração transcrita.
        assert.equal(SHARED.report.uncertain.length, 302);
        for (const line of SHARED.report.uncertain) assert.match(line, /\.md:\d+\)/, line);
    });

    test('divergências com o catálogo: 8 trocas de nome (vale a ficha), 7 Respirações sem Formas no catálogo', () => {
        const kinds = {};
        for (const d of SHARED.report.divergences) kinds[d.kind] = (kinds[d.kind] ?? 0) + 1;
        assert.deepEqual(kinds, { 'nome diferente': 8, 'catálogo sem esta Respiração': 7, 'só na ficha': 29, 'só no catálogo': 24 });
        const names = SHARED.report.divergences.filter((d) => d.kind === 'nome diferente').map((d) => [d.key, d.ordinal]);
        assert.deepEqual(names, [['vento', 3], ['vento', 6], ['nevoa', 4], ['nevoa', 7], ['serpente', 1], ['serpente', 2], ['serpente', 3], ['som', 4]]);
        const noCatalog = SHARED.report.divergences.filter((d) => d.kind === 'catálogo sem esta Respiração').map((d) => d.key);
        assert.deepEqual(noCatalog, ['nevasca', 'tormenta', 'macaco', 'tartaruga', 'estrelas', 'tinta', 'ameixeira']);
    });

    test('passivas reais: Congelar, Aura, Dança, Dobro ou Nada, Magnetismo, Rajada e Esquentar entram como passiva', () => {
        const pass = (k) => byBreathing(k).filter((i) => i.type === 'breathing-passive').map((i) => i.name);
        assert.ok(pass('neve').some((n) => /Congelar/.test(n)));
        assert.ok(pass('sangue').some((n) => /Aura de Sangue/.test(n)));
        assert.ok(pass('nevasca').some((n) => /Dança das Lâminas/.test(n)));
        assert.ok(pass('nevasca').some((n) => /Rajada da Nevasca/.test(n)));
        assert.ok(pass('metal').some((n) => /O Dobro ou Nada/.test(n)));
        assert.ok(pass('metal').some((n) => /Magnetismo/.test(n)));
        assert.ok(pass('chamas').some((n) => /Esquentar/.test(n)));
        const kinds = SHARED.items.filter((i) => i.type === 'breathing-passive').map((i) => i.system.kind);
        for (const k of ['introducao', 'notas', 'exemplo', 'indice', 'resumo', 'referencia']) assert.ok(!kinds.includes(k), k);
    });

    test('combos da Nevasca têm custo fixo de 2 Cristais; Névoa tem 4 combos da regra geral', () => {
        const fluxos = byBreathing('nevasca').filter((i) => i.type === 'form-combo');
        assert.deepEqual(fluxos.map((f) => [f.name, f.system.fixedCost, f.system.costUnit]), [
            ['Fluxo - Dezembro', 2, 'Cristais'],
            ['Fluxo - Corrida do Luar', 2, 'Cristais'],
        ]);
        assert.equal(byBreathing('nevoa').filter((i) => i.type === 'form-combo').length, 4);
    });

    test('Sangue 4 é Forma sem níveis por linha: custo fixo de 3 PDR vale para os quatro', () => {
        const s4 = forms().find((f) => f.system.breathing === 'sangue' && f.system.order === 4);
        assert.equal(s4.system.levelsShared, true);
        assert.deepEqual(s4.system.levels.map((l) => l.cost.pdr), [3, 3, 3, 3]);
    });
});

describe('Formas como Itens: regras do gerador da fase 2 (fichas)', { skip: !HAS_SHEETS }, () => {
    const get = (b, o) => forms().find((f) => f.system.breathing === b && f.system.order === o);
    const levelsOf = (b, o) => get(b, o).system.levels;

    test('tabela de níveis vira níveis: Vagalume 1 lê o PDR da coluna Custo (2/3/3/4)', () => {
        assert.deepEqual(levelsOf('vagalume', 1).map((l) => l.cost.pdr), [2, 3, 3, 4]);
    });

    test('"Indisponível" conta como lacuna: Macaco tem 8 lacunas, como na auditoria', () => {
        const gaps = byBreathing('macaco').filter((i) => i.type === 'form').flatMap((f) => f.system.levels).filter((l) => l.gap);
        assert.equal(gaps.length, 8);
    });

    test('"Tipo de Manobra" só vale como rótulo: nenhuma manobra vira prosa (Grama, Sonhos, Névoa)', () => {
        for (const f of forms()) assert.ok(!/utilizada|respeita/i.test(f.system.maneuver.label), f.name);
    });

    test('Lobo: a 4ª Forma ("9. 4ª Forma") é Forma com PDR 3/3/4/5; a seção 7 fica como texto ("regra") com 7 incertos', () => {
        assert.deepEqual(levelsOf('lobo', 4).map((l) => l.cost.pdr), [3, 3, 4, 5]);
        const s7 = byBreathing('lobo').find((i) => i.type === 'breathing-passive' && /Interação com as Formas/.test(i.name));
        assert.equal(s7.system.kind, 'regra');
        assert.equal(s7.system.uncertain.length, 7);
    });

    test('níveis em H3 (levelsFrom): Eclipse 5 usa a Progressão (PDR 6/7/8/9); Dragão 8 usa a H3 e mantém as lacunas do corpo', () => {
        assert.deepEqual(levelsOf('eclipse', 5).map((l) => l.cost.pdr), [6, 7, 8, 9]);
        const d8 = levelsOf('dragao', 8);
        assert.deepEqual(d8.map((l) => (l.gap ? 'x' : l.cost.pdr)), ['x', 'x', 8, 10]);
        assert.match(d8[0].note, /não é possível/i);
    });

    test('nível que a ficha não traz é lacuna: Som 8 só tem o Nível 4 (requisito); Tempo 7 tem os 4 níveis com custo fixo 3', () => {
        assert.deepEqual(levelsOf('som', 8).map((l) => (l.gap ? 'x' : l.cost.pdr)), ['x', 'x', 'x', 9]);
        assert.equal(levelsOf('som', 8)[0].note, 'Sem linha na ficha para este nível.');
        assert.deepEqual(levelsOf('tempo', 7).map((l) => (l.gap ? 'x' : l.cost.pdr)), [3, 3, 3, 3]);
    });

    test('passiva em H3 dentro de Forma numerada vira Item próprio (Aranha, Eclipse, Som, Trovão e Veneno)', () => {
        const pass = (k) => byBreathing(k).filter((i) => i.type === 'breathing-passive').map((i) => i.name);
        assert.ok(pass('aranha').some((n) => /Sensação de Queda/.test(n)));
        assert.ok(pass('eclipse').some((n) => /Conceptáculo Penumbral/.test(n)));
        assert.ok(pass('som').some((n) => /Canto dos Pássaros/.test(n)));
        assert.ok(pass('veneno').some((n) => /Ninja Assassino/.test(n)));
        assert.equal(pass('trovao').length, 6);
    });

    test('Sol 13 "A Valsa Completa" é combo, não Forma: 3 passos (Formas 1, 5 e 9) e custo fixo de 12 PDR', () => {
        assert.equal(get('sol', 13), undefined);
        const c = byBreathing('sol').find((i) => i.type === 'form-combo');
        assert.equal(c.name, '13ª Forma - A Valsa Completa');
        const firstOfEachTurn = byBreathing('sol').filter((i) => i.type === 'form' && [1, 5, 9].includes(i.system.order)).map((i) => i.system.itemKey);
        assert.deepEqual(c.system.steps.map((s) => s.form), firstOfEachTurn);
        assert.equal(c.system.fixedCost, 12);
        assert.equal(c.system.limit, 'Uma utilização por combate.');
    });

    test('Pacto Supressão (fase 1, corrigido): a variante Colapso Circulatório não oferece o Nível 1', () => {
        const v = SHARED.items.find((i) => i.type === 'form' && i.system.itemKey === 'sangue.7.2');
        assert.equal(v.system.levels[0].gap, 'intencional');
        assert.equal(v.system.levels[1].gap, '');
        assert.deepEqual(v.system.variants, []);
    });
});

describe('Formas como Itens: relatório catálogo x Itens (fase 2)', { skip: !HAS_SHEETS }, () => {
    const catalog = JSON.parse(read('module/catalogs/breathings.json'));
    const sources = new Map(BATCH_ALL.map((b) => [b.key, readFileSync(join(SHEETS_DIR, b.file), 'utf8')]));
    const rows = diffCatalogItems(catalog, SHARED.items, sources);
    const sum = (f) => rows.reduce((n, r) => n + f(r), 0);

    test('reconcilia com a auditoria: 301 = 258 + 19 + 24 (277 pares); 102 Formas só na ficha; Itens = 252 + 102', () => {
        assert.equal(sum((r) => r.cat), 301);
        const numbered = sum((r) => r.pairedForm) + sum((r) => r.passiveNumbered.filter((x) => /pareada com/.test(x)).length) + sum((r) => r.combo.filter((x) => /pareada com/.test(x)).length);
        assert.equal(numbered, 258);
        assert.equal(sum((r) => r.paired.length), 19);
        assert.equal(sum((r) => r.onlyCat.length), 24);
        assert.equal(sum((r) => r.onlySheet.length), 102);
        assert.equal(sum((r) => r.items), 370);
        assert.equal(sum((r) => r.combo.length), 1);
    });

    test('troca de nome: 8 pares (a ficha vale); a diferença para a auditoria (7) é Névoa 7', () => {
        const names = rows.flatMap((r) => r.renamed);
        assert.equal(names.length, 8);
        assert.ok(names.some((n) => n.startsWith('nevoa_07:') && n.includes('"Neblina (Oboro)"')));
    });

    test('o catálogo não dá dano em nível que a ficha marca como lacuna (nível lido pelo campo "level")', () => {
        assert.deepEqual(rows.flatMap((r) => r.gapVsText), []);
    });
});

/* ------------------------------------------------------------------ schema e integração (sempre roda) */

/** Nível válido do contrato (fase 3), para o validador recusar só o que o teste altera. */
const LEVEL_OK = {
    level: 1,
    gap: '',
    mechanic: 'ataque',
    source: 'Respiração do Vento.md:L142',
    cost: { pdr: 1, pdrVariable: null, pdrCondition: 'sempre', extras: [], upkeep: null, pdv: null },
    attack: { roll: 'acerto', bonus: 0, advantage: false, count: 1, perAttackRoll: false, vs: 'defesa', critical: 'nenhum', extraAttacks: 0, conditionalBonus: [] },
    damage: [{ dice: '1d6', flat: 0, attrs: [], weapon: null, perUnit: null, type: 'Cortante', scope: 'alvo', when: 'sempre', perTarget: false, ignoresResistance: false, afterMultiplier: false }],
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
    unresolved: [],
    note: '',
};

describe('Formas como Itens: schema e integração (sempre roda)', () => {
    test('formsSchemas alinha cada tipo com KEYS (fábrica falsa, sem Foundry)', () => {
        const fake = new Proxy({}, { get: () => class { constructor(...args) { this.args = args; } } });
        const schemas = formsSchemas(fake);
        assert.deepEqual(Object.keys(schemas).sort(), ['breathing-passive', 'form', 'form-combo']);
    });

    test('rótulos de tipo cobrem os três tipos', () => {
        assert.deepEqual(Object.keys(FORM_ITEM_LABELS).sort(), ['breathing-passive', 'form', 'form-combo']);
    });

    test('níveis são 1 a 4 e o validador recusa mecânica fora do enum', () => {
        assert.deepEqual(LEVEL_NUMBERS, [1, 2, 3, 4]);
        const problems = [];
        checkLevel({ ...LEVEL_OK, mechanic: 'inventada' }, 'x', problems);
        assert.ok(problems.some((p) => /mecânica fora do enum/.test(p)));
    });

    test('pack formas: manifesto, tipos, scripts, CI, release e check-packs', () => {
        const system = JSON.parse(read('system.json'));
        const pack = system.packs.find((p) => p.name === 'formas');
        assert.equal(pack?.type, 'Item');
        assert.equal(pack?.path, 'packs/formas');
        assert.deepEqual(pack?.ownership, { PLAYER: 'OBSERVER', TRUSTED: 'OBSERVER', ASSISTANT: 'OWNER' });
        for (const t of ['form', 'breathing-passive', 'form-combo']) {
            assert.ok(t in system.documentTypes.Item, t);
        }
        const pkg = JSON.parse(read('package.json'));
        assert.match(pkg.scripts['pack:formas'], /--compendiumName formas /);
        assert.ok(pkg.scripts['build:formas-src']);
        assert.match(read('.github/workflows/ci.yml'), /npm run pack:formas/);
        assert.match(read('.github/workflows/release.yml'), /dist\/system\/packs\/formas/);
        assert.match(read('tools/check-packs.mjs'), /name: 'formas'/);
    });

    test('rótulos em pt-BR para os três tipos', () => {
        const lang = JSON.parse(read('lang/pt-BR.json'));
        assert.equal(lang['TYPES.Item.form'], 'Forma');
        assert.equal(lang['TYPES.Item.form-combo'], 'Combinação de Formas');
    });

    test('escritor recusa diretório que não é formas (não grava fora do pack)', () => {
        const dir = mkdtempSync(join(tmpdir(), 'nas-formas-'));
        assert.throws(() => writeFormasSources(dir, { folders: [], items: [] }), /diretório de formas inesperado/);
        assert.ok(existsSync(dir));
    });
});
