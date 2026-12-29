/**
 * Contrato da Respiração da Areia (lote 5): transcrição tipada em tools/lib/tipadas/areia.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 9 Estilos e nenhuma passiva (o Status Mumificação não é Item), com os títulos da ficha.
 * - Custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas.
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
import * as SPEC from '../tools/lib/tipadas/areia.mjs';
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

/** Linhas da ficha citadas por um nível ("L36;L34" → linhas 34 e 36, em ordem de documento). */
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

/* Títulos da ficha, na ordem do documento. */
const FORMAS_ESPERADAS = [
    '1º Estilo - Areia Movediça',
    '2º Estilo - Caixão de Areia',
    '3º Estilo - Poeira de Hórus',
    '4º Estilo - Tempestade de Areia',
    '5º Estilo - Ira do Deserto',
    '6º Estilo - Clima Rarefeito',
    '7º Estilo - Portal de Anúbis',
    '8º Estilo - Ampulheta do Caos',
    '9º Estilo - A Calamidade do Faraó',
];

describe('Areia: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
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

    test('títulos: 9 Estilos e nenhuma passiva, com os títulos da ficha', () => {
        assert.deepEqual(
            FORMS.map((f) => f.name),
            FORMAS_ESPERADAS
        );
        assert.deepEqual(
            PASSIVAS.map((p) => p.name),
            ['Passiva Especial - Mumificação']
        );
        assert.ok(hasNorm(SRC, '### Status - Mumificação'), 'título da Mumificação na ficha');
        for (const t of FORMAS_ESPERADAS) {
            assert.ok(hasNorm(SRC, `## ${t}`), `título ausente na ficha: ${t}`);
        }
    });

    test('custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas', () => {
        for (const it of FORMS) {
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
        const ids = new Set((cat.forms.areia ?? []).map((f) => f.id));
        for (const it of FORMS) {
            if (!it.system.catalogId) continue;
            assert.ok(ids.has(it.system.catalogId), `${it.name}: ${it.system.catalogId}`);
        }
    });
});

describe('Areia: casos com números da ficha', sourceOpts(), () => {
    test('1º Estilo N4: 4 PDR, Restrição de Movimentos e Vulnerável (L42)', () => {
        const l = lvl('areia.1', 4);
        assert.equal(l.cost.pdr, 4);
        assert.deepEqual(
            l.apply.map((a) => a.status),
            ['restricao', 'vulneravel']
        );
        assert.ok(hasNorm(plain(42), 'Aplica Restrição de Movimentos e Vulnerável'));
    });

    test('1º Estilo N1: 3 PDR e Restrição com aumento de 30% do dano (L36)', () => {
        const l = lvl('areia.1', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.apply[0].status, 'restricao');
        assert.ok(hasNorm(plain(36), 'aumenta em 30% o dano'));
    });

    test('2º Estilo N4: 8d6 + FDV de Concussão e 4 PDR (L61)', () => {
        const l = lvl('areia.2', 4);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.damage[0].dice, '8d6');
        assert.equal(l.damage[0].type, 'Concussão');
        assert.deepEqual(l.damage[0].attrs, ['FDV']);
        assert.ok(hasNorm(plain(61), '8d6 + FDV'));
    });

    test('3º Estilo N2: 2d8 de dano ao próximo ataque da amputação e 3 PDR (L82)', () => {
        const l = lvl('areia.3', 2);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.damage[0].dice, '2d8');
        assert.equal(l.damage[0].scope, 'proximo-ataque');
        assert.ok(hasNorm(plain(82), 'O dano adicional aumenta para 2d8'));
    });

    test('4º Estilo: custo fixo 6 PDR; penalidade de 1d4 fica em pendência, não em dado tipado (L98; L102)', () => {
        const it = byKey('areia.4');
        assert.equal(it.system.levels[0].cost.pdr, 6);
        assert.equal(it.system.levels[0].mechanic, 'texto');
        assert.deepEqual(it.system.levels[0].damage, []);
        assert.match(it.system.unresolved.join(' '), /L102: .*1d4/);
        assert.ok(hasNorm(plain(98), 'Custo Fixo: 6 PDR'));
        assert.ok(hasNorm(plain(102), 'penalidade de 1d4 em Esquiva e Bloqueio'));
    });

    test('5º Estilo: Nível 1 é lacuna por requisito (L120) e o requisito sobe o nível mínimo para 2', () => {
        const it = byKey('areia.5');
        assert.equal(it.system.requiredBreathingLevel, 2);
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[0].source, 'Respiração da Areia.md:L120');
        assert.ok(hasNorm(plain(120), 'Requisito: Nível 2 de Respiração ou superior'));
    });

    test('5º Estilo N2: INT contra CD 12 + FDV e 5 PDR (L126; L122)', () => {
        const l = lvl('areia.5', 2);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.test.attr, 'INT');
        assert.equal(l.test.cd.base, 12);
        assert.deepEqual(l.test.cd.attrs, ['FDV']);
        assert.ok(hasNorm(plain(126), 'CD 12 + FDV'));
    });

    test('6º Estilo: custo fixo 3 PDR e pendência de 1 km (L146; L150)', () => {
        const it = byKey('areia.6');
        assert.equal(it.system.levels[0].cost.pdr, 3);
        assert.match(it.system.unresolved.join(' '), /L150: .*1 quilômetro/);
        assert.ok(hasNorm(plain(146), 'Custo Fixo: 3 PDR'));
    });

    test('7º Estilo: Nível 1 não é possível (L166); N4 recupera 1 PDR após anular, 1 PDR de custo (L169)', () => {
        assert.equal(lvl('areia.7', 1).gap, 'intencional');
        assert.ok(hasNorm(plain(166), 'Não é possível utilizar esta técnica'));
        const l = lvl('areia.7', 4);
        assert.equal(l.cost.pdr, 1);
        assert.equal(l.resource[0].name, 'PDR');
        assert.equal(l.resource[0].gain, 1);
        assert.equal(l.resource[0].when, 'sucesso-no-teste');
        assert.ok(hasNorm(plain(169), 'recupera 1 PDR após anular o Kekkijutsu'));
    });

    test('8º Estilo: Requisito Nível 2 (L181), custo fixo 6 PDR e dano extra de Concussão só dentro da área (L189)', () => {
        const it = byKey('areia.8');
        assert.equal(it.system.requiredBreathingLevel, 2);
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].cost.pdr, 6);
        assert.ok(hasNorm(plain(189), 'dano adicional de Concussão igual à DEX ou FOR'));
    });

    test('9º Estilo: N1 e N2 não são possíveis (L209; L210); N3 com +2 em Esquiva por 6 turnos e 6 PDR (L211)', () => {
        const it = byKey('areia.9');
        assert.equal(it.system.requiredBreathingLevel, 3);
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].gap, 'intencional');
        const l = it.system.levels[2];
        assert.equal(l.cost.pdr, 6);
        assert.equal(l.buff[0].stat, 'esquiva');
        assert.equal(l.buff[0].value, 2);
        assert.equal(l.buff[0].turns, 6);
        assert.ok(hasNorm(plain(211), '+2 em Esquiva'));
        const mumificacao = PASSIVAS[0].system.resources[0];
        assert.equal(mumificacao.name, 'Acúmulos de Mumificação');
        assert.deepEqual(
            mumificacao.tiers.map((t) => t.at),
            [2, 4, 6]
        );
        assert.equal(l.resource[0].gain, 1);
    });

    test('recursos da Areia: PDR ganho pela 7ª Forma no Nível 4 e Acúmulos de Mumificação no alvo pela 9ª (Níveis 3 e 4)', () => {
        const comRecurso = FORMS.flatMap((f) =>
            f.system.levels.filter((l) => l.resource.length > 0).map((l) => `${f.system.itemKey} N${l.level}:${l.resource[0].name}`)
        );
        assert.deepEqual(comRecurso, [
            'areia.7 N4:PDR',
            'areia.9 N3:Acúmulos de Mumificação',
            'areia.9 N4:Acúmulos de Mumificação',
        ]);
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

describe('Areia: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('8º N2: bônus de dano da arma por DEX ou FOR, à escolha (attrOpt), no plano', () => {
        const b = lvl('areia.8', 2).buff[0];
        assert.equal(b.stat, 'dano-arma');
        assert.deepEqual(b.attrOpt, ['DEX', 'FOR']);
        assert.equal(lvl('areia.8', 2).mechanic, 'utilidade');
    });

    test('5º N2: INT contra CD 12 + FDV no plano (teste do alvo, falha dá status)', () => {
        const r = resolveLevel(lvl('areia.5', 2), CTX);
        assert.equal(r.plan.test.attr, 'INT');
        assert.equal(r.plan.test.cd, 12 + CTX.attrs.FDV);
        assert.equal(r.plan.test.onFail, 'status');
    });

    test('9º N4: Acúmulos de Mumificação ganham 2 no alvo por ataque bem-sucedido (L212), 6 PDR e +2 em Esquiva por 6 turnos', () => {
        const l = lvl('areia.9', 4);
        assert.equal(l.resource[0].gain, 2);
        assert.equal(l.resource[0].target, 'inimigo');
        const r = resolveLevel(l, CTX);
        assert.equal(r.plan.cost.pdr, 6);
        assert.equal(r.plan.buff[0].value, 2);
    });
});
