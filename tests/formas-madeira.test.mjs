/**
 * Contrato da Respiração da Madeira (lote 5): transcrição tipada em tools/lib/tipadas/madeira.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 6 Formas e 1 passiva, com os títulos da ficha.
 * - Custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas (4ª Forma: custo variável, fora da regra).
 * - Dados: os NdM das linhas citadas batem, como conjunto, com os dados tipados do nível.
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por um Item, por pendência ou pelo lore.
 * - Casos: níveis com números reais, comparados à linha da fonte (texto normalizado, sem depender da formatação).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/madeira.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { RESPIRACOES_FOLDER } from '../tools/lib/livros.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { resolveLevel } from '../module/core/forms-exec.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const SRC_PATH = join(DOCS_ROOT, RESPIRACOES_FOLDER, SPEC.FILE);
const SRC = existsSync(SRC_PATH) ? readFileSync(SRC_PATH, 'utf8') : '';
const LINES = SRC.replace(/^\uFEFF/, '').split(/\r?\n/);
const rawLine = (n) => LINES[n - 1] ?? '';
const plain = (n) => rawLine(n).replace(/\*+/g, '');

const R = SRC ? buildTyped(SPEC, SRC) : { items: [] };
const ITEMS = R.items;
const FORMS = ITEMS.filter((i) => i.type === 'form');
const PASSIVAS = ITEMS.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => FORMS.find((f) => f.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("L32;L30" → linhas 30 e 32, em ordem de documento). */
function linesOfLevel(level) {
    const refs = [...String(level.source).matchAll(/:L(\d+)/g)].map((m) => Number(m[1]));
    return [...new Set(refs)].sort((a, b) => a - b).map((n) => ({ n, raw: rawLine(n) }));
}

/** Última menção "N PDR" das linhas citadas (a regra do contrato; "Recupera N PDR" é efeito, não custo). */
function lastPdrMention(lines) {
    let last = null;
    for (const { raw } of lines) {
        const custo = raw
            .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
            .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '');
        for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    }
    return last;
}

/** Teto de dano escrito como limite ("limitado a 4d6"): não é dado a rolar, sai da comparação. */
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;
/** Dados NdM que aparecem nas linhas citadas (regex própria, independente do gerador). */
const diceInLines = (lines) =>
    [
        ...new Set(
            lines.flatMap(({ raw }) =>
                [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])
            )
        ),
    ].sort();
/** Dados tipados do nível: dano, status, buff e recurso com dado. */
const diceTyped = (level) =>
    [
        ...new Set(
            [
                ...level.damage.map((d) => d.dice),
                ...level.apply.map((a) => a.dice),
                ...level.resource.map((r) => r.dice),
                ...level.buff.map((b) => b.dice),
            ].filter(Boolean)
        ),
    ].sort();

/** Linha da ficha citada por um Item, pendência ou lore (intervalos "Lnn-Lmm" cobrem o trecho). */
function coveredLines() {
    const out = new Set();
    const addRefs = (text) => {
        for (const m of String(text ?? '').matchAll(/L(\d+)(?:-L(\d+))?/g)) {
            for (let n = Number(m[1]); n <= Number(m[2] ?? m[1]); n++) out.add(n);
        }
    };
    const addPendencias = (sys) => {
        for (const field of ['unresolved', 'uncertain']) for (const t of sys[field] ?? []) addRefs(t);
    };
    for (const it of ITEMS) {
        addRefs(it.system.source);
        addPendencias(it.system);
        for (const l of it.system.levels ?? []) {
            addRefs(l.source);
            addPendencias(l);
        }
    }
    for (const r of SPEC.LORE) for (let n = r.from; n <= r.to; n++) out.add(n);
    return out;
}

/* Variável (sem PDR fixo): o custo vem da pendência, não da última menção. */
const CUSTO_VARIAVEL = new Set(['madeira.4']);
/* Títulos da ficha, na ordem do documento. */
const FORMAS_ESPERADAS = [
    '1ª Forma - Energia da Natureza',
    '2ª Forma - Cedro da Alvorada',
    '3ª Forma - Escudo de Carvalho',
    '4ª Forma - Na Mira das Estacas',
    '5ª Forma - Árvore de Glicínia',
    '6ª Forma - Fonte de Equilíbrio',
];
const PASSIVAS_ESPERADAS = ['Passiva Especial - Sexto Sentido Natural'];

describe('Madeira: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
    test('cada Item passa em validateSystem e em mechanicProblems; nenhum nível de Forma sem mecânica', () => {
        for (const it of ITEMS) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
            if (it.type !== 'form') continue;
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
                assert.deepEqual(mechanicProblems(l), [], `${it.name} N${l.level}`);
            }
        }
    });

    test('"texto" só com pendência listada', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.mechanic !== 'texto') continue;
                assert.ok(l.unresolved.length > 0, `${it.name} N${l.level}: texto sem pendência`);
            }
        }
    });

    test('títulos: 6 Formas e 1 passiva, com os títulos da ficha', () => {
        assert.deepEqual(
            FORMS.map((f) => f.name),
            FORMAS_ESPERADAS
        );
        assert.deepEqual(
            PASSIVAS.map((p) => p.name),
            PASSIVAS_ESPERADAS
        );
        for (const t of FORMAS_ESPERADAS) {
            assert.ok(hasNorm(SRC, `## ${t}`), `título ausente na ficha: ${t}`);
        }
    });

    test('custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas', () => {
        for (const it of FORMS) {
            if (CUSTO_VARIAVEL.has(it.system.itemKey)) continue;
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(
                    l.cost.pdr,
                    lastPdrMention(linesOfLevel(l)),
                    `${it.name} N${l.level} (${l.source})`
                );
            }
        }
    });

    test('dados: os NdM das linhas citadas batem com os dados tipados do nível', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.deepEqual(
                    diceTyped(l),
                    diceInLines(linesOfLevel(l)),
                    `${it.name} N${l.level}: dados tipados x ficha`
                );
            }
        }
    });

    test('cobertura: toda linha da ficha com NdM ou "N PDR" é citada por Item, pendência ou lore', () => {
        const numerica = /\b\d+d\d+\b|\b\d+\s*PDR\b/;
        const covered = coveredLines();
        const missing = LINES.map((raw, i) => ({ n: i + 1, raw }))
            .filter(({ n, raw }) => numerica.test(raw) && !covered.has(n))
            .map(({ n, raw }) => `L${n}: ${raw.trim().slice(0, 90)}`);
        assert.deepEqual(missing, []);
    });

    test('cada nível não-lacuna cita linhas da ficha que existem', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const cited = linesOfLevel(l);
                assert.ok(cited.length > 0, `${it.name} N${l.level}: sem source`);
                for (const { n, raw } of cited)
                    assert.ok(raw.trim() !== '', `${it.name} N${l.level}: L${n} vazia`);
            }
        }
    });

    test('catalogId, quando preenchido, existe em module/catalogs/breathings.json', () => {
        const cat = JSON.parse(
            readFileSync(new URL('../module/catalogs/breathings.json', import.meta.url), 'utf8')
        );
        const ids = new Set((cat.forms.madeira ?? []).map((f) => f.id));
        for (const it of FORMS) {
            if (!it.system.catalogId) continue;
            assert.ok(ids.has(it.system.catalogId), `${it.name}: ${it.system.catalogId}`);
        }
    });
});

describe('Madeira: casos com números da ficha', sourceOpts(), () => {
    test('1ª Forma N1: 3 PDR e recuperação de 1d4 + SAB de PDV (L32)', () => {
        const l = lvl('madeira.1', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.resource[0].name, 'PDV');
        assert.equal(l.resource[0].dice, '1d4');
        assert.deepEqual(l.resource[0].attrs, ['SAB']);
        assert.ok(l.source.includes('L32'));
        assert.ok(hasNorm(plain(32), '1d4 + SAB de PDV'));
        assert.ok(hasNorm(plain(32), '3 PDR'));
    });

    test('1ª Forma N4: 4 PDR e recuperação de 2d6 + SAB (L38)', () => {
        const l = lvl('madeira.1', 4);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.resource[0].dice, '2d6');
        assert.ok(hasNorm(plain(38), '2d6 + SAB de PDV'));
    });

    test('2ª Forma: custo fixo 3 PDR, CD 8 + SAB + FOR e Restrição de Movimentos no teste de DEX', () => {
        const l = lvl('madeira.2', 2);
        assert.equal(l.cost.pdr, 3);
        assert.ok(hasNorm(plain(56), 'CD = 8 + SAB + FOR'));
        const app = l.apply[0];
        assert.equal(app.status, 'restricao');
        assert.equal(app.test.attr, 'DEX');
        assert.equal(app.test.cd.base, 8);
        assert.deepEqual(app.test.cd.attrs, ['SAB', 'FOR']);
    });

    test('3ª Forma N4: +5 em Bloqueio para o protegido, 3 PDR (L84)', () => {
        const l = lvl('madeira.3', 4);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.mechanic, 'reacao-bloqueio');
        assert.equal(l.buff[0].stat, 'bloqueio');
        assert.equal(l.buff[0].value, 5);
        assert.ok(hasNorm(plain(84), '+5 em Bloqueio'));
    });

    test('6ª Forma N1: não é possível utilizar (lacuna intencional, L177)', () => {
        const l = lvl('madeira.6', 1);
        assert.equal(l.gap, 'intencional');
        assert.equal(l.mechanic, null);
        assert.equal(l.source, 'Respiração da Madeira.md:L177');
        assert.ok(hasNorm(plain(177), 'Não é possível utilizar esta técnica'));
    });

    test('6ª Forma N2: 4 PDR, 4d8 de Concussão no acerto e Derrubado (L179)', () => {
        const l = lvl('madeira.6', 2);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.damage[0].dice, '4d8');
        assert.equal(l.damage[0].type, 'Concussão');
        assert.equal(l.damage[0].when, 'acerto');
        assert.equal(l.apply[0].status, 'derrubado');
        assert.ok(hasNorm(plain(179), '4d8 de Dano de Concussão'));
        assert.ok(hasNorm(plain(179), 'aplica Derrubado'));
    });

    test('5ª Forma: custo fixo 10 PDR e Desvantagem enquanto a árvore estiver ativa (L140)', () => {
        const l = lvl('madeira.5', 1);
        assert.equal(l.cost.pdr, 10);
        assert.equal(l.apply[0].status, 'desvantagem');
        assert.ok(hasNorm(plain(140), 'Custo Fixo: 10 PDR'));
    });

    test('4ª Forma: custo variável (1 PDR por estaca) e tabela em pendência, sem dano falso (L100-L104)', () => {
        const it = byKey('madeira.4');
        assert.equal(it.system.levelsShared, true);
        assert.equal(it.system.levels[0].cost.pdr, null);
        assert.equal(it.system.levels[0].mechanic, 'texto');
        assert.deepEqual(it.system.levels[0].damage, []);
        const pend = it.system.unresolved.join(' ');
        assert.match(pend, /L100/);
        assert.match(pend, /L104/);
        assert.ok(hasNorm(plain(100), 'rolar 1d10'));
        assert.ok(hasNorm(plain(104), '1 PDR para cada estaca'));
    });

    test('único recurso da Madeira: o PDV recuperado pela 1ª Forma (sem PDR próprio)', () => {
        const comRecurso = FORMS.flatMap((f) => f.system.levels).filter(
            (l) => l.resource.length > 0
        );
        assert.equal(comRecurso.length, 4);
        assert.ok(comRecurso.every((l) => l.resource[0].name === 'PDV'));
    });

    test('passiva Sexto Sentido Natural: pendências citam linha da ficha', () => {
        const p = PASSIVAS[0];
        assert.equal(p.system.kind, 'passiva');
        assert.ok(p.system.unresolved.length >= 3);
        for (const t of p.system.unresolved) assert.match(t, /L\d+/, t);
    });
});

/** Contexto de exemplo para o executor: atributos, dano da arma e nível de Respiração do praticante. */
const CTX = {
    attrs: { FOR: 2, DEX: 3, VIT: 2, FDV: 2, CAR: 1, SAB: 2, INT: 1 },
    weapon: { damage: 10 },
    breathingLevel: 4,
    playerLevel: 10,
    resources: {},
    invest: 0,
    escolha: 'DEX',
};

describe('Madeira: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('2ª N2: CD do teste de DEX é 8 + SAB + FOR no plano (2 + 2 + 8 = 12) e Restrição de Movimentos na falha', () => {
        const r = resolveLevel(lvl('madeira.2', 2), CTX);
        assert.equal(r.plan.apply[0].test.cd, 8 + CTX.attrs.SAB + CTX.attrs.FOR);
        assert.equal(r.plan.apply[0].status, 'restricao');
    });

    test('6ª N2: 4d8 de Concussão no acerto (plano) e Derrubado aplicado por acerto', () => {
        const r = resolveLevel(lvl('madeira.6', 2), CTX);
        assert.equal(r.plan.damage[0].type, 'Concussão');
        assert.equal(r.plan.damage[0].dice.count, 4);
        assert.equal(r.plan.apply[0].status, 'derrubado');
    });

    test('1ª N1: recuperação de PDV com 1d4 + SAB no plano (sem ultrapassar o máximo, sem recurso próprio)', () => {
        const r = resolveLevel(lvl('madeira.1', 1), CTX);
        assert.equal(r.plan.resource[0].name, 'PDV');
        assert.equal(r.plan.cost.pdr, 3);
    });
});
