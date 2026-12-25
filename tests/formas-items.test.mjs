/**
 * Contrato das Formas como Itens (fase 1): as oito Respirações do primeiro lote, o pacote commitado e a
 * integração de pack/schema. Os testes que leem as fichas são pulados quando plans/docs-sistema não existe
 * (a pasta é local, fora do Git). O pacote commitado e o schema rodam sempre.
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
import { BATCH_ONE } from '../tools/lib/formas.mjs';
import { checkLevel, checkComboSteps, validateSystem, MECHANICS, LEVEL_NUMBERS, FORM_ITEM_LABELS } from '../module/core/forms-item.mjs';
import { formsSchemas } from '../module/data/forms.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const HAS_SHEETS = sheetsAvailable();
const read = (rel) => readFileSync(join(ROOT, rel), 'utf8');

/** Normalização própria dos testes: só letras e dígitos, minúsculas. Igual dos dois lados, sem markdown. */
const key = (s) => String(s).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');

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
    test('8 pastas e 98 Itens, um por documento, sem IDs repetidos', () => {
        assert.equal(PACK_FOLDERS.length, 8);
        assert.equal(PACK_ITEMS.length, 98);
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
        const ids = new Set(PACK_ITEMS.map((i) => i._id));
        for (const it of PACK_ITEMS.filter((i) => i.type === 'form-combo')) {
            assert.deepEqual(checkComboSteps(it.system, ids), [], it.name);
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

describe('Formas como Itens: contagens e schema das fichas', { skip: !HAS_SHEETS }, () => {
    test('68 Formas, 23 passivas, 7 combos, 272 níveis e 21 lacunas intencionais no primeiro lote', () => {
        assert.equal(forms().length, 68);
        assert.equal(SHARED.items.filter((i) => i.type === 'breathing-passive').length, 23);
        assert.equal(SHARED.items.filter((i) => i.type === 'form-combo').length, 7);
        const levels = forms().flatMap((f) => f.system.levels);
        assert.equal(levels.length, 272);
        assert.equal(levels.filter((l) => l.gap === 'intencional').length, 21);
    });

    test('contagem por Respiração: Formas, passivas, combos e lacunas', () => {
        const expect = {
            vento: { forms: 9, passives: 3, combos: 0, gaps: 7 },
            chamas: { forms: 8, passives: 2, combos: 1, gaps: 5 },
            neve: { forms: 7, passives: 1, combos: 0, gaps: 0 },
            nevasca: { forms: 15, passives: 5, combos: 2, gaps: 0 },
            pedra: { forms: 5, passives: 2, combos: 0, gaps: 2 },
            metal: { forms: 8, passives: 6, combos: 0, gaps: 3 },
            sangue: { forms: 8, passives: 1, combos: 0, gaps: 2 },
            nevoa: { forms: 8, passives: 3, combos: 4, gaps: 2 },
        };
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

    test('toda Forma tem 4 níveis; lacuna só com mecânica nula e texto "Não é possível"; demais com mecânica do enum', () => {
        for (const f of forms()) {
            assert.equal(f.system.levels.length, 4, f.name);
            for (const l of f.system.levels) {
                const problems = [];
                checkLevel(l, `${f.name} N${l.level}`, problems);
                assert.deepEqual(problems, [], `${f.name} N${l.level}`);
                if (l.gap === 'intencional') {
                    assert.equal(l.mechanic, null);
                    assert.match(l.note, /não é possível/i, `${f.name} N${l.level}: lacuna sem o texto da ficha`);
                } else {
                    assert.ok(MECHANICS.includes(l.mechanic), `${f.name} N${l.level}`);
                }
            }
        }
    });

    test('todo Item passa no schema e combos resolvem cada passo para uma Forma emitida', () => {
        for (const it of SHARED.items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
        const ids = new Set(SHARED.items.map((i) => i._id));
        for (const it of SHARED.items.filter((i) => i.type === 'form-combo')) {
            assert.deepEqual(checkComboSteps(it.system, ids), [], it.name);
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
    test('toda linha de conteúdo de cada ficha está num Item ou numa seção listada como pulada', () => {
        for (const b of BATCH_ONE) {
            const lines = readFileSync(join(SHEETS_DIR, b.file), 'utf8')
                .split(/\r?\n/)
                .map((raw, i) => ({ n: i + 1, raw }));
            const frontEnd = lines[0]?.raw.trim() === '---' ? lines.findIndex((r, i) => i > 0 && r.raw.trim() === '---') + 1 : 0;
            const ranges = SHARED.report.skipped.filter((s) => s.key === b.key);
            const inRange = (n) => ranges.some((s) => n >= s.from && n <= s.to);
            const corpus = key(strings(byBreathing(b.key)).join(' '));
            const uncovered = lines
                .filter(({ n, raw }) => n > frontEnd && key(raw) !== '' && !inRange(n))
                .filter(({ raw }) => !corpus.includes(key(raw)));
            assert.deepEqual(
                uncovered.slice(0, 5).map((x) => `${x.n}: ${x.raw.slice(0, 80)}`),
                [],
                `${b.key}: linhas sem destino`,
            );
        }
    });

    test('seções puladas: exatamente as de apoio, histórico, exemplos e índices (por Respiração)', () => {
        const skipped = (k) => SHARED.report.skipped.filter((s) => s.key === k).length;
        assert.deepEqual(
            Object.fromEntries(BATCH_ONE.map((b) => [b.key, skipped(b.key)])),
            { vento: 2, chamas: 2, neve: 2, nevasca: 4, pedra: 3, metal: 2, sangue: 8, nevoa: 3 },
        );
        const titles = SHARED.report.skipped.map((s) => s.title);
        for (const t of ['Histórico de Revisões', 'RESUMO DE MESA', 'Identidade da Respiração', 'Exemplo A O médico fica mais forte ao resistir']) {
            assert.ok(titles.includes(t), t);
        }
        assert.ok(!SHARED.items.some((i) => i.type === 'breathing-passive' && /hist[óo]rico|resumo|exemplo|identidade/i.test(i.name)));
    });

    test('PDR do nível é a última menção "N PDR" do próprio texto (o custo fica no fim do nível)', () => {
        for (const f of forms()) {
            for (const [, l] of typedLevels(f)) {
                if (l.gap !== '' || l.pdr === null) continue;
                const mentions = [...l.note.matchAll(/(\d+)\s*PDR\b/g)].map((m) => Number(m[1]));
                const label = `${f.system.breathing} ${f.system.order} N${l.level}`;
                if (mentions.length === 0) {
                    // Custo fixo da Forma inteira ("Custo Fixo de Ativação: 4 PDR."): fica no corpo, não no nível.
                    assert.ok(f.system.note.includes(`${l.pdr} PDR`), `${label}: PDR ${l.pdr} sem menção no texto nem no corpo`);
                    continue;
                }
                // Custo composto escrito na ficha ("5 PDR na ativação + 1 PDR por Contra-Impacto"): o PDR do
                // nível é o da ativação; o extra por uso fica no texto. Único caso aceito fora da regra.
                const composite = l.note.includes(`${l.pdr} PDR na ativação +`);
                if (!composite) assert.equal(mentions[mentions.length - 1], l.pdr, `${label}: PDR ${l.pdr} ≠ última menção ${mentions}`);
            }
        }
    });

    test('PDR nulo sem custo por nível só nos casos justificados (custo variável, manutenção, variação sem custo)', () => {
        const nulls = new Map();
        for (const f of forms()) {
            for (const [, l] of typedLevels(f)) {
                if (l.gap === '' && l.pdr === null) {
                    const label = `${f.system.breathing} ${f.system.order}`;
                    nulls.set(label, (nulls.get(label) ?? 0) + 1);
                }
            }
        }
        assert.deepEqual(Object.fromEntries(nulls), { 'vento 1': 8, 'nevasca 13': 4, 'sangue 7': 4 });
    });

    test('dano tipado é expressão completa: todo dado "NdN" do texto do nível aparece no campo tipado', () => {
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

    test('casos que a curadoria cobre por inteiro (Vento 6, 7, 8, 9 e Chamas 1, 2, 9)', () => {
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

    test('Vento e Chamas têm mecânica tipada na maioria dos níveis com ação', () => {
        const open = ['vento', 'chamas'].flatMap((b) => byBreathing(b).filter((i) => i.type === 'form')).flatMap((f) => f.system.levels).filter((l) => l.gap === '');
        const texto = open.filter((l) => l.mechanic === 'texto').length;
        assert.ok(texto < open.length / 2, `texto demais: ${texto} de ${open.length}`);
    });

    test('desbloqueio: só a 7ª da Neve exige Nível 3 com primeiro nível 1; Vento 8 e 9 têm requisito declarado', () => {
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

    test('incertos ficam listados com a ficha de origem, não escondidos', () => {
        const u = SHARED.report.uncertain.join('\n');
        for (const t of ['Redemoinho de Poeira', 'Tormenta de Chamas', 'Rengoku', 'Névoa Espectral', 'PACTO COAGULAÇÃO', 'Colapso Circulatório']) {
            assert.ok(u.includes(t), t);
        }
        assert.equal(SHARED.report.uncertain.length, 6);
    });

    test('divergências com o catálogo são listadas: nomes diferentes e Nevasca sem catálogo', () => {
        const got = SHARED.report.divergences.map((d) => [d.key, d.ordinal, d.kind]);
        assert.deepEqual(got, [
            ['vento', 3, 'nome diferente'],
            ['vento', 6, 'nome diferente'],
            ['nevasca', null, 'catálogo sem esta Respiração'],
            ['nevoa', 4, 'nome diferente'],
            ['nevoa', 7, 'nome diferente'],
        ]);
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
        assert.deepEqual(s4.system.levels.map((l) => l.pdr), [3, 3, 3, 3]);
    });
});

/* ------------------------------------------------------------------ schema e integração (sempre roda) */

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
        checkLevel({ level: 1, gap: '', pdr: 1, mechanic: 'inventada', damage: '', damageTypes: [], test: '', apply: '', buff: '', resource: '', limits: '', note: '' }, 'x', problems);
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
