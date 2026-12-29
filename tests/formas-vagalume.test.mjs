/**
 * Contrato da Respiração do Vagalume (lote 5): transcrição tipada em tools/lib/tipadas/vagalume.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 8 Estilos com a Variação Brilho da Luz do Dia da 3ª como Item próprio (mesmo groupKey) e 1 passiva,
 *   com os títulos da ficha.
 * - Custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas.
 * - Dados: os NdM das linhas citadas batem com os dados tipados do nível.
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por Item, pendência ou lore.
 * - Casos: níveis com números reais, comparados à linha da fonte (texto normalizado).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/vagalume.mjs';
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

/** Linhas da ficha citadas por um nível ("L68;L62" → linhas 62 e 68, em ordem de documento). */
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

/* Títulos: 8 Estilos e a variação da 3ª (Item próprio com o mesmo groupKey). */
const FORMAS_ESPERADAS = [
    '1º Estilo - Brilho Incógnito',
    '2º Estilo - Vagalumes do Céu Noturno',
    '3º Estilo - Brilho da Meia-Noite',
    '3º Estilo - Brilho da Meia-Noite - Variação Brilho da Luz do Dia',
    '4º Estilo - Dança do Vagalume',
    '5º Estilo - Universo Brilhante',
    '6º Estilo - Serenidade dos Vagalumes Brilhantes',
    '7º Estilo - Cem Vagalumes',
    '8º Estilo - Campo de Vagalumes',
];
const PASSIVAS_ESPERADAS = ['Passiva Especial - Acúmulo de Centelha'];
/* Cabeçalhos da fonte, como estão escritos. */
const TITULOS_FONTE = [
    '## 1º Estilo Brilho Incógnito',
    '## 2º Estilo Vagalumes do Céu Noturno',
    '## 3º Estilo Brilho da Meia-Noite',
    '### Variação Brilho da Luz do Dia',
    '## 4º Estilo Dança do Vagalume',
    '## 5º Estilo Universo Brilhante',
    '## 6º Estilo Serenidade dos Vagalumes Brilhantes',
    '## 7º Estilo Cem Vagalumes',
    '## 8º Estilo Campo de Vagalumes',
    '## Passiva Acúmulo de Centelha',
];

describe('Vagalume: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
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

    test('títulos: 8 Estilos com a variação da 3ª e 1 passiva, com os títulos da ficha', () => {
        assert.deepEqual(
            FORMS.map((f) => f.name),
            FORMAS_ESPERADAS
        );
        assert.deepEqual(
            PASSIVAS.map((p) => p.name),
            PASSIVAS_ESPERADAS
        );
        for (const t of TITULOS_FONTE) {
            assert.ok(hasNorm(SRC, t), `título ausente na ficha: ${t}`);
        }
    });

    test('variação: a 3ª tem Item-base e Item de variação com o mesmo groupKey', () => {
        const grupos = new Map();
        for (const f of FORMS) {
            const g = f.system.groupKey || f.system.itemKey;
            grupos.set(g, [...(grupos.get(g) ?? []), f.system.itemKey]);
        }
        assert.deepEqual(grupos.get('vagalume.3'), ['vagalume.3', 'vagalume.3.2']);
        assert.deepEqual(grupos.get('vagalume.1'), ['vagalume.1']);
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
});

describe('Vagalume: casos com números da ficha', sourceOpts(), () => {
    test('1º Estilo N2: 3 PDR, 2 ataques e 1d4 no dano (L69)', () => {
        const l = lvl('vagalume.1', 2);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.attack.count, 2);
        assert.equal(l.damage[0].dice, '1d4');
        assert.ok(hasNorm(plain(69), 'Metade do dano padrão + 1d4'));
    });

    test('1º Estilo N4: 4 PDR, 4 ataques e 1d4 + CAR (L71)', () => {
        const l = lvl('vagalume.1', 4);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.attack.count, 4);
        assert.deepEqual(l.damage[0].attrs, ['CAR']);
        assert.ok(hasNorm(plain(71), 'Metade do dano padrão + 1d4 + CAR'));
    });

    test('2º Estilo N1: 2d8, 3 PDR; mortal de 5 m sem Ataque de Oportunidade e DEX CD 14 (L84; L80)', () => {
        const l = lvl('vagalume.2', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.damage[0].dice, '2d8');
        assert.deepEqual(l.damage[0].attrs, []);
        assert.equal(l.move.distance, 5);
        assert.equal(l.move.noOA, true);
        assert.equal(l.test.attr, 'DEX');
        assert.equal(l.test.cd.base, 14);
        assert.ok(hasNorm(plain(84), 'Nível 1 | 2d8 | 2 | 3 PDR'));
        assert.ok(hasNorm(plain(80), 'teste de DEX (C.D. 14)'));
    });

    test('2º Estilo N4: 5 PDR, 3d12 + DEX (L87)', () => {
        const l = lvl('vagalume.2', 4);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.damage[0].dice, '3d12');
        assert.deepEqual(l.damage[0].attrs, ['DEX']);
        assert.ok(hasNorm(plain(87), 'Nível 4 | 3d12 + DEX | 4 | 5 PDR'));
    });

    test('3º Estilo N4: esquiva +3 contra 5 ataques, 5 PDR (L103)', () => {
        const l = lvl('vagalume.3', 4);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.buff[0].stat, 'esquiva');
        assert.equal(l.buff[0].value, 3);
        assert.ok(hasNorm(plain(103), 'Nível 4 | +3 | 5 ataques | 5 PDR'));
    });

    test('Variação Brilho da Luz do Dia: custo fixo 8 PDR e tabela de acertos em pendência (L111; L123-L127)', () => {
        const it = byKey('vagalume.3.2');
        assert.equal(it.system.levelsShared, true);
        assert.ok(it.system.levels.every((l) => l.cost.pdr === 8));
        assert.match(it.system.unresolved.join(' '), /L123-L127/);
        assert.ok(hasNorm(plain(111), 'Custo Fixo: 8 PDR'));
        assert.ok(hasNorm(plain(123), '1d4 + 1'));
    });

    test('4º Estilo N1: redução de 1 + metade de DEX (arredondada para cima) e 3 PDR (L140)', () => {
        const l = lvl('vagalume.4', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.buff[0].stat, 'rd');
        assert.equal(l.buff[0].value, 1);
        assert.equal(l.buff[0].attr, 'DEX');
        assert.equal(l.buff[0].attrHalf, true);
        assert.ok(hasNorm(plain(140), 'Nível 1 | 1 + metade de DEX (↑) | 1 | 3 PDR'));
    });

    test('5º Estilo: Nível 1 e 2 não são possíveis; requer 25 Acúmulos; N3 3d8 Necrótico e 5 PDR (L157; L161; L155)', () => {
        const it = byKey('vagalume.5');
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].gap, 'intencional');
        assert.equal(it.system.requiredBreathingLevel, 3);
        const l = it.system.levels[2];
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.damage[0].dice, '3d8');
        assert.equal(l.damage[0].type, 'Necrótico');
        assert.equal(it.system.levels[3].damage[0].type, 'Necrótico');
        assert.deepEqual(l.requires, [{ kind: 'recurso-minimo', value: 'Acúmulos de Centelha:25' }]);
        assert.ok(hasNorm(plain(157), 'Dano Necrótico'));
        assert.ok(hasNorm(plain(161), 'Nível 3 | 3d8 | 6 | 5 PDR'));
    });

    test('6º Estilo: CD de VIT 10, 12 e 14 + CAR nos Níveis 2, 3 e 4; 7 PDR no Nível 4 (L176-L178)', () => {
        const it = byKey('vagalume.6');
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.deepEqual(
            it.system.levels.slice(1).map((l) => l.test.cd.base),
            [10, 12, 14]
        );
        assert.deepEqual(it.system.levels[3].test.cd.attrs, ['CAR']);
        assert.equal(it.system.levels[3].cost.pdr, 7);
        assert.ok(hasNorm(plain(178), 'Nível 4 | 14 + CAR'));
    });

    test('7º Estilo: N1 e N2 não são possíveis; N3 10d8 e N4 10d10 + DEX + 1 por Acúmulo de Centelha (perUnit) (L199; L200)', () => {
        const it = byKey('vagalume.7');
        assert.equal(it.system.requiredBreathingLevel, 3);
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].gap, 'intencional');
        assert.equal(it.system.levels[2].damage[0].dice, '10d8');
        assert.equal(it.system.levels[3].damage[0].dice, '10d10');
        assert.deepEqual(it.system.levels[3].damage[0].attrs, ['DEX']);
        for (const n of [3, 4]) {
            const per = lvl('vagalume.7', n).damage[1];
            assert.equal(per.flatPerUnit, 1);
            assert.deepEqual(per.perUnit, { unit: 'acumulo-de-centelha', attr: '', min: 0, max: null });
        }
        assert.equal(it.system.levels[3].cost.pdr, 10);
        assert.deepEqual(it.system.levels[3].requires, [
            { kind: 'recurso-minimo', value: 'Acúmulos de Centelha:40' },
        ]);
        assert.ok(hasNorm(plain(200), 'Nível 4 | 10d10 + DEX + 1 por Acúmulo de Centelha'));
    });

    test('8º Estilo: N1 e N2 com metade da SAB do usuário e 2 PDR; N3 e N4 com SAB completa e 3 PDR (L213; L214)', () => {
        const it = byKey('vagalume.8');
        assert.equal(it.system.levels[0].cost.pdr, 2);
        assert.equal(it.system.levels[0].buff[0].attrHalf, true);
        assert.equal(it.system.levels[2].cost.pdr, 3);
        assert.equal(it.system.levels[2].buff[0].attrHalf, false);
        assert.ok(hasNorm(plain(213), 'Níveis 1–2 | Metade da SAB do usuário | 2 PDR'));
    });

    test('passiva Acúmulo de Centelha: patamares de 5 a 200 Centelhas e pendência das armas restritivas (L27-L29)', () => {
        const p = PASSIVAS[0].system;
        const anel = p.resources[0];
        assert.equal(anel.name, 'Acúmulos de Centelha');
        assert.equal(anel.cap, null);
        assert.deepEqual(
            anel.tiers.map((t) => t.at),
            [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 200]
        );
        assert.match(p.unresolved.join(' '), /L26-L29: .*Katana/);
        assert.match(p.unresolved.join(' '), /Kakushi/);
        assert.ok(hasNorm(plain(47), 'Inimigo tem −2 nas rolagens de acerto'));
    });
});

/** Contexto de exemplo para o executor: atributos, dano da arma e nível de Respiração do praticante. */
const CTX = {
    attrs: { FOR: 2, DEX: 3, VIT: 2, FDV: 2, CAR: 1, SAB: 2, INT: 1 },
    weapon: { damage: 10 },
    breathingLevel: 4,
    playerLevel: 10,
    resources: {},
    alvo: { 'acumulos-de-centelha': 40 },
    invest: 0,
};

describe('Vagalume: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('Centelhas por Nível são o recurso do inimigo com o nome da passiva (1º: 3 a 5; 4º: 1 a 4; 5º: 6 e 7)', () => {
        assert.deepEqual(
            [1, 2, 3, 4].map((n) => lvl('vagalume.1', n).resource[0].gain),
            [3, 3, 4, 5]
        );
        assert.deepEqual(
            [1, 2, 3, 4].map((n) => lvl('vagalume.4', n).resource[0].gain),
            [1, 2, 3, 4]
        );
        assert.deepEqual(
            [3, 4].map((n) => lvl('vagalume.5', n).resource[0].gain),
            [6, 7]
        );
        assert.equal(lvl('vagalume.5', 3).resource[0].target, 'inimigo');
        assert.equal(lvl('vagalume.1', 1).resource[0].name, 'Acúmulos de Centelha');
    });

    test('2º: bônus de Acerto de metade do CAR (attrHalf) em todos os níveis (L80) e Centelhas 2, 2, 3, 4', () => {
        for (let n = 1; n <= 4; n++) {
            const b = lvl('vagalume.2', n).buff[0];
            assert.equal(b.stat, 'acerto');
            assert.equal(b.attr, 'CAR');
            assert.equal(b.attrHalf, true);
        }
        assert.deepEqual(
            [1, 2, 3, 4].map((n) => lvl('vagalume.2', n).resource[0].gain),
            [2, 2, 3, 4]
        );
    });

    test('5º N3: exige 25 Acúmulos e aplica 3d8 Necrótico e 6 Centelhas; a pendência de "por golpe ou total" está em uncertain (L161)', () => {
        const it = byKey('vagalume.5');
        assert.deepEqual(it.system.uncertain.length, 1);
        assert.match(it.system.uncertain[0], /L161/);
        const r = resolveLevel(lvl('vagalume.5', 3), CTX);
        assert.equal(r.plan.attacks, 6);
        assert.equal(r.plan.damage[0].dice.count, 3);
        assert.equal(r.plan.damage[0].type, 'Necrótico');
    });

    test('7º N3: resolve +1 por Acúmulo de Centelha (40 acúmulos = +40 flat)', () => {
        const r = resolveLevel(lvl('vagalume.7', 3), CTX);
        assert.deepEqual(r.problems, []);
        assert.equal(r.plan.damage[1].flat, 40);
    });
});
