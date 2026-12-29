/**
 * Contrato da Respiração da Tartaruga (lote 5): transcrição tipada em tools/lib/tipadas/tartaruga.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 9 Estilos e 3 passivas (Anéis, Genbu, Regras Gerais), com os títulos da ficha.
 * - Custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas.
 * - Dados: os NdM das linhas citadas batem com os dados tipados. Exceção declarada: o dano "por Anel" (1d6 a 1d10)
 *   da 4ª e da 8ª Formas não tem unidade "anel" em PER_UNITS; cada dado excluído precisa estar nas pendências do Item.
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por Item, pendência ou lore.
 * - Casos: níveis com números reais, comparados à linha da fonte (texto normalizado).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/tartaruga.mjs';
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

/** Linhas da ficha citadas por um nível ("L140;L136" → linhas 136 e 140, em ordem de documento). */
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

/**
 * Dado "por Anel" fora dos dados tipados (sem unidade "anel" em PER_UNITS). A exceção vale só para a Forma listada,
 * e cada dado precisa aparecer nas pendências desse Item (ver teste de exceção abaixo).
 */
const DADOS_POR_ANEL = Object.freeze({});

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
    '1º Estilo - Casco que Absorve o Mar',
    '2º Estilo - Barreira das Correntes Profundas',
    '3º Estilo - Braço que Sustenta o Céu',
    '4º Estilo - Corrente da Pedra que Ancora',
    '5º Estilo - Escudo que Devolve a Tempestade',
    '6º Estilo - Corrente Ancestral da Carapaça',
    '7º Estilo - A Pedra que Não Deixa Passar',
    '8º Estilo - Palma do Trovão Silencioso',
    '9º Estilo - A Tartaruga que Carrega o Mundo dos Caçadores',
];
const PASSIVAS_ESPERADAS = [
    'Passiva Especial - Anéis da Carapaça',
    'Passiva Especial - Estado Supremo - Genbu',
    'Passiva Especial - Regras Gerais',
];
const TITULOS_FONTE = [
    '## 1º Estilo - Casco que Absorve o Mar',
    '## 2º Estilo - Barreira das Correntes Profundas',
    '## 3º Estilo - Braço que Sustenta o Céu',
    '## 4º Estilo - Corrente da Pedra que Ancora',
    '## 5º Estilo - Escudo que Devolve a Tempestade',
    '## 6º Estilo - Corrente Ancestral da Carapaça',
    '## 7º Estilo - A Pedra que Não Deixa Passar',
    '## 8º Estilo - Palma do Trovão Silencioso',
    '## 9º Estilo - A Tartaruga que Carrega o Mundo dos Caçadores',
    '## Passiva - Anéis da Carapaça',
    '### Estado Supremo - Genbu',
    '## Regras Gerais',
];

describe('Tartaruga: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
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

    test('títulos: 9 Estilos e 3 passivas, com os títulos da ficha', () => {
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

    test('dados: os NdM das linhas citadas batem com os dados tipados (exceção: dado por Anel)', () => {
        for (const it of FORMS) {
            const excecao = DADOS_POR_ANEL[it.system.itemKey] ?? [];
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const citados = diceInLines(linesOfLevel(l)).filter((d) => !excecao.includes(d));
                assert.deepEqual(diceTyped(l), citados, `${it.name} N${l.level}: dados tipados x ficha`);
            }
        }
    });

    test('exceção de dado por Anel: cada dado excluído aparece nas pendências do próprio Item', () => {
        for (const [key, dados] of Object.entries(DADOS_POR_ANEL)) {
            const it = FORMS.find((f) => f.system.itemKey === key);
            assert.ok(it, key);
            for (const d of dados) {
                assert.ok(
                    it.system.unresolved.concat(...it.system.levels.map((l) => l.unresolved)).some((t) => t.includes(d)),
                    `${key}: ${d} sem pendência`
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

describe('Tartaruga: casos com números da ficha', sourceOpts(), () => {
    test('1º Estilo N1: 1 PDR e +2 + FDV em Bloqueio (L70)', () => {
        const l = lvl('tartaruga.1', 1);
        assert.equal(l.cost.pdr, 1);
        assert.equal(l.mechanic, 'reacao-bloqueio');
        assert.equal(l.buff[0].stat, 'bloqueio');
        assert.equal(l.buff[0].value, 2);
        assert.equal(l.buff[0].attr, 'FDV');
        assert.ok(hasNorm(plain(70), 'Recebe +2 + FDV em um Bloqueio'));
    });

    test('1º Estilo N4: 4 PDR, +5 + FDV e próximo Bloqueio +2 (L76)', () => {
        const l = lvl('tartaruga.1', 4);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.buff[0].value, 5);
        const proximo = l.buff.find((b) => b.duration === 'proximo-ataque');
        assert.equal(proximo.value, 2);
        assert.equal(proximo.stacking, 'substitui');
        assert.ok(hasNorm(plain(76), 'O bônus aumenta para +5 + FDV'));
    });

    test('2º Estilo N1: redireciona ataque de aliado a até 3 m, 2 PDR (L92)', () => {
        const l = lvl('tartaruga.2', 1);
        assert.equal(l.cost.pdr, 2);
        assert.equal(l.range.m, 3);
        assert.equal(l.range.target, 'aliado');
        assert.ok(hasNorm(plain(92), 'Redireciona o ataque para si e recebe +FDV no Bloqueio'));
    });

    test('3º Estilo N4: 5 PDR; RD em VIT e FDV em dobro e +4 fixo (L120)', () => {
        const l = lvl('tartaruga.3', 4);
        assert.equal(l.cost.pdr, 5);
        const rd = l.buff.filter((b) => b.stat === 'rd');
        assert.deepEqual(
            rd.map((b) => [b.attr, b.value]).sort(),
            [
                ['FDV', 0],
                ['FDV', 0],
                ['VIT', 0],
                ['VIT', 0],
                ['', 4],
            ].sort()
        );
        assert.ok(hasNorm(plain(120), '2 × (VIT + FDV) + 4'));
    });

    test('4º Estilo N2: 4 PDR; 2d8 + 1d8 por Anel (perUnit anel, max 3); área de 3 m (L142; L148)', () => {
        const l = lvl('tartaruga.4', 2);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.damage[0].dice, '2d8');
        assert.equal(l.damage[0].type, 'Concussão');
        assert.equal(l.damage[1].dice, '1d8');
        assert.deepEqual(l.damage[1].perUnit, { unit: 'anel', attr: '', min: 0, max: 3 });
        assert.equal(l.area.radius, 3);
        assert.ok(hasNorm(plain(142), '2d8 + 1d8 por Anel'));
    });

    test('4º Estilo N4: 7 PDR, 3d10 + 1d10 por Anel (perUnit anel, max 3), área de 4,5 m (L146; L148)', () => {
        const l = lvl('tartaruga.4', 4);
        assert.equal(l.cost.pdr, 7);
        assert.equal(l.damage[0].dice, '3d10');
        assert.equal(l.damage[1].dice, '1d10');
        assert.deepEqual(l.damage[1].perUnit, { unit: 'anel', attr: '', min: 0, max: 3 });
        assert.equal(l.area.radius, 4.5);
        assert.ok(hasNorm(plain(146), '3d10 + 1d10 por Anel'));
    });

    test('5º Estilo: Anéis apenas como requisito (requires), sem consumo em cost.extras (L174-L180)', () => {
        assert.deepEqual(lvl('tartaruga.5', 1).requires, [
            { kind: 'recurso-minimo', value: 'Anéis:1' },
        ]);
        assert.deepEqual(lvl('tartaruga.5', 4).requires, [
            { kind: 'recurso-minimo', value: 'Anéis:3' },
        ]);
        for (let n = 1; n <= 4; n++) {
            assert.deepEqual(lvl('tartaruga.5', n).cost.extras, [], `tartaruga.5 N${n} não consome Anéis`);
        }
        assert.equal(lvl('tartaruga.5', 4).cost.pdr, 6);
        assert.ok(hasNorm(plain(174), 'Requer 1 Anel'));
        assert.ok(hasNorm(plain(180), 'Requer 3 Anéis'));
    });

    test('6º Estilo: textos com custo por nível (3, 4, 5, 7 PDR) e condições elegíveis em pendência (L208)', () => {
        const it = byKey('tartaruga.6');
        assert.deepEqual(
            it.system.levels.map((l) => l.cost.pdr),
            [3, 4, 5, 7]
        );
        assert.match(it.system.unresolved.join(' '), /L208: .*Sangramento/);
    });

    test('8º Estilo: Nível 1 não é possível (L250), exige 2 de Respiração; N4 5d10 e 9 PDR (L256)', () => {
        const it = byKey('tartaruga.8');
        assert.equal(it.system.requiredBreathingLevel, 2);
        assert.equal(it.system.levels[0].gap, 'intencional');
        const l = it.system.levels[3];
        assert.equal(l.cost.pdr, 9);
        assert.equal(l.damage[0].dice, '5d10');
        assert.deepEqual(l.requires, [{ kind: 'recurso-minimo', value: 'Anéis:3' }]);
        assert.ok(hasNorm(plain(256), '5d10 + 1d10 por Anel consumido'));
        assert.ok(hasNorm(plain(250), 'Não é possível utilizar'));
    });

    test('9º Estilo: N1 e N2 não são possíveis; N3 exige 3 Anéis e custa 8 PDR; N4 +2 em Esquiva e Bloqueio (L286; L288)', () => {
        const it = byKey('tartaruga.9');
        assert.equal(it.system.requiredBreathingLevel, 3);
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].gap, 'intencional');
        assert.equal(it.system.levels[2].cost.pdr, 8);
        const l4 = it.system.levels[3];
        assert.equal(l4.cost.pdr, 9);
        assert.deepEqual(
            l4.buff.map((b) => b.stat).sort(),
            ['bloqueio', 'esquiva']
        );
        assert.ok(hasNorm(plain(288), 'O bônus de resistência aumenta para +2'));
    });

    test('passiva Anéis: teto 5, limite de 2 por rodada e patamares em 3 e 5 Anéis (L27-L31)', () => {
        const p = PASSIVAS[0].system;
        assert.equal(p.limits.perRound, 2);
        const anel = p.resources[0];
        assert.equal(anel.cap, 5);
        assert.deepEqual(
            anel.tiers.map((t) => t.at),
            [3, 5]
        );
        assert.equal(anel.clearsAt, 'combate');
        assert.ok(hasNorm(plain(29), '3 Anéis: Aliados em até 3m recebem +1 em Esquiva e Bloqueio'));
    });

    test('passiva Genbu: kind estado, RD com FDV e pendência para a recuperação de 2d6 PDR (L51; L58)', () => {
        const p = PASSIVAS[1].system;
        assert.equal(p.kind, 'estado');
        assert.equal(p.states[0].effects[0].attr, 'FDV');
        assert.match(p.unresolved.join(' '), /L58: .*2d6/);
        assert.ok(hasNorm(plain(58), 'recupera 2d6 de PDR'));
    });

    test('4ª e 8ª Formas: dano por Anel tipado via perUnit unit="anel" (L140-L148; L252-L256)', () => {
        for (const [n, die] of [
            [1, '1d6'],
            [2, '1d8'],
            [3, '1d8'],
            [4, '1d10'],
        ]) {
            const d = lvl('tartaruga.4', n).damage[1];
            assert.equal(d.dice, die);
            assert.deepEqual(d.perUnit, { unit: 'anel', attr: '', min: 0, max: 3 });
        }
        for (const [n, die, max] of [
            [2, '1d8', 3],
            [3, '1d10', 4],
            [4, '1d10', 5],
        ]) {
            const d = lvl('tartaruga.8', n).damage[1];
            assert.equal(d.dice, die);
            assert.deepEqual(d.perUnit, { unit: 'anel', attr: '', min: 1, max });
        }
    });
});

/** Contexto de exemplo para o executor: atributos, dano da arma e nível de Respiração do praticante. */
const CTX = {
    attrs: { FOR: 2, DEX: 3, VIT: 2, FDV: 2, CAR: 1, SAB: 2, INT: 1 },
    weapon: { damage: 10 },
    breathingLevel: 4,
    playerLevel: 10,
    resources: { aneis: 3 },
    invest: 0,
};

describe('Tartaruga: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('1º N1: ganho de 1 Anel ao impedir todo o dano com Bloqueio e limite de 1 por rodada (L78; L80)', () => {
        const l = lvl('tartaruga.1', 1);
        assert.equal(l.resource[0].name, 'Anéis');
        assert.equal(l.resource[0].gain, 1);
        assert.equal(l.resource[0].when, 'bloqueio');
        assert.equal(l.limits.perRound, 1);
        const r = resolveLevel(l, CTX);
        assert.equal(r.plan.resource[0].name, 'Anéis');
    });

    test('2º N2 e 3º N2: interposição concede 1 Anel (L102; L126)', () => {
        assert.equal(lvl('tartaruga.2', 2).resource[0].gain, 1);
        assert.equal(lvl('tartaruga.3', 2).resource[0].gain, 1);
        assert.ok(!byKey('tartaruga.2').system.unresolved.some((t) => /L102/.test(t)), 'L102 agora é campo');
    });

    test('4º N1: Desequilibrado até o próximo turno e −3 m de deslocamento na falha (L154); N3: Restrição até o próximo turno (L156)', () => {
        const r1 = resolveLevel(lvl('tartaruga.4', 1), CTX);
        assert.equal(r1.plan.apply[0].status, 'desequilibrado');
        assert.equal(r1.plan.apply[0].duration.until, 'proximo-turno');
        const desl = r1.plan.buff.find((b) => b.stat === 'deslocamento');
        assert.equal(desl.value, -3);
        assert.equal(desl.when, 'falha-no-teste');
        const r3 = resolveLevel(lvl('tartaruga.4', 3), CTX);
        assert.equal(r3.plan.apply[0].status, 'restricao');
        assert.equal(r3.plan.apply[0].duration.until, 'proximo-turno');
        assert.equal(lvl('tartaruga.4', 3).buff.length, 0);
    });

    test('4º: 1 Anel quando dois ou mais inimigos forem atingidos e falharem (L160)', () => {
        for (let n = 1; n <= 4; n++) {
            const g = lvl('tartaruga.4', n).resource[0];
            assert.equal(g.name, 'Anéis');
            assert.equal(g.when, 'falha-no-teste');
        }
    });

    test('6º N3: remove as condições elegíveis e as Fadigas; N1 não remove Fadiga (L200-L210)', () => {
        const n1 = lvl('tartaruga.6', 1);
        const n3 = lvl('tartaruga.6', 3);
        assert.ok(n1.remove.includes('derrubado'));
        assert.ok(!n1.remove.includes('fadiga_corporal'));
        assert.ok(n3.remove.includes('fadiga_corporal') && n3.remove.includes('fadiga_espiritual'));
        assert.equal(lvl('tartaruga.6', 1).resource[0].gain, 2);
        const r = resolveLevel(n3, CTX);
        assert.ok(r.plan.remove.includes('fadiga_mental'));
    });

    test('7º N2 e N4: imunidade a Restrição (N2) e a Paralisia (N4) do aliado; 1 Anel ao impedir (L236)', () => {
        assert.ok(lvl('tartaruga.7', 2).immunity.includes('restricao'));
        assert.ok(lvl('tartaruga.7', 4).immunity.includes('paralisado'));
        assert.equal(lvl('tartaruga.7', 1).resource[0].gain, 1);
        assert.equal(lvl('tartaruga.7', 1).mechanic, 'utilidade');
    });

    test('8º N2 a N4: gasta de 1 a 3, 4 ou 5 Anéis (extra de custo, max por nível); Atordoamento não é tipado (L264)', () => {
        const extras = [2, 3, 4].map((n) => lvl('tartaruga.8', n).cost.extras[0]);
        assert.deepEqual(
            extras.map((e) => [e.kind, e.amount, e.resource, e.max]),
            [
                ['recurso', 1, 'Anéis', 3],
                ['recurso', 1, 'Anéis', 4],
                ['recurso', 1, 'Anéis', 5],
            ]
        );
        assert.equal(lvl('tartaruga.8', 4).apply.length, 1);
        assert.match(byKey('tartaruga.8').system.unresolved.join(' '), /L264/);
    });

    test('nome do recurso de Anéis é o mesmo na passiva e em todas as Formas que o usam', () => {
        const passivaNome = PASSIVAS[0].system.resources[0].name;
        const usos = new Set([
            ...FORMS.flatMap((f) => f.system.levels.flatMap((l) => l.resource.map((r) => r.name))),
            ...FORMS.flatMap((f) => f.system.levels.flatMap((l) => l.cost.extras.map((e) => e.resource).filter(Boolean))),
        ]);
        assert.deepEqual([...usos], [passivaNome]);
    });
});
