/**
 * Contrato da Respiração dos Insetos (lote 5): transcrição tipada em tools/lib/tipadas/insetos.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 4 Estilos (com a Variação Usuários de Veneno da 1ª e da 3ª como Itens próprios, mesmo groupKey) e 2 passivas,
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
import * as SPEC from '../tools/lib/tipadas/insetos.mjs';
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

/** Linhas da ficha citadas por um nível ("L41;L37" → linhas 37 e 41, em ordem de documento). */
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

/* Títulos: as Formas da ficha e as variações (Item próprio com o mesmo groupKey). */
const FORMAS_ESPERADAS = [
    '1º Estilo - Dança das Borboletas: Gracejar',
    '1º Estilo - Dança das Borboletas: Gracejar - Variação Usuários de Veneno',
    '2º Estilo - Dança da Ferroada: Mera Vibração',
    '3º Estilo - Dança da Libélula: Olho Hexagonal',
    '3º Estilo - Dança da Libélula: Olho Hexagonal - Variação Usuários de Veneno',
    '4º Estilo - Dança da Centopeia: Zigue-Zague de Cem Pernas',
];
const PASSIVAS_ESPERADAS = [
    'Passiva Especial - Ferrão Venenoso',
    'Passiva Especial - Dano de Veneno / Ferida por Ataque Padrão',
];
/* Cabeçalhos da fonte, como estão escritos (sem hífen depois de "Estilo"). */
const TITULOS_FONTE = [
    '## 1º Estilo Dança das Borboletas: Gracejar',
    '## 2º Estilo Dança da Ferroada: Mera Vibração',
    '## 3º Estilo Dança da Libélula: Olho Hexagonal',
    '## 4º Estilo Dança da Centopeia: Zigue-Zague de Cem Pernas',
    '## Passiva Especial Ferrão Venenoso',
    '> [!success] Passiva Dano de Veneno / Ferida por Ataque Padrão',
];

describe('Insetos: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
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

    test('títulos: 4 Estilos com 2 variações (groupKey), 2 passivas, com os títulos da ficha', () => {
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

    test('variações: 1ª e 3ª Formas têm Item-base e Item de variação com o mesmo groupKey (explícito, sem fallback)', () => {
        assert.equal(byKey('insetos.1').system.groupKey, 'insetos.1');
        assert.equal(byKey('insetos.1.2').system.groupKey, 'insetos.1');
        assert.equal(byKey('insetos.3').system.groupKey, 'insetos.3');
        assert.equal(byKey('insetos.3.2').system.groupKey, 'insetos.3');
        assert.equal(byKey('insetos.2').system.groupKey, '');
        assert.equal(byKey('insetos.4').system.groupKey, '');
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

describe('Insetos: casos com números da ficha', sourceOpts(), () => {
    test('1º Estilo N1: 2 PDR, +2 ataques adicionais e −2 de dano por acerto (L41)', () => {
        const l = lvl('insetos.1', 1);
        assert.equal(l.cost.pdr, 2);
        assert.equal(l.attack.extraAttacks, 2);
        assert.equal(l.damage[0].flat, -2);
        assert.ok(hasNorm(plain(41), '+2 | −2 por acerto'));
    });

    test('1º Estilo N3 (V1): 3 PDR; o teste de CAR contra o FDV do inimigo é do usuário e fica em pendência (L43)', () => {
        const l = lvl('insetos.1', 3);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.apply.length, 0);
        assert.match(l.unresolved.join(' '), /L43: .*teste de CAR contra o FDV do inimigo/);
        assert.ok(hasNorm(plain(43), 'Se acertar todos os ataques: teste de CAR vs. FDV do inimigo'));
    });

    test('1º Estilo Variação Usuários de Veneno: Nível 1 e 2 não existem, Nível 3 com 2 PDR (L44)', () => {
        const it = byKey('insetos.1.2');
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].gap, 'intencional');
        assert.equal(it.system.levels[2].cost.pdr, 2);
        assert.equal(it.system.requiredBreathingLevel, 3);
        assert.ok(hasNorm(plain(44), 'Dano de Veneno aumenta em CAR durante 2 turnos'));
    });

    test('2º Estilo N2: 5 PDR, 2d10 + 2× DEX e perda de turno por VIT CD 8 + FDV + CAR (L68)', () => {
        const l = lvl('insetos.2', 2);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.damage[0].dice, '2d10');
        assert.deepEqual(l.damage[0].attrs, ['DEX', 'DEX']);
        const atord = l.apply.find((a) => a.status === 'atordoado');
        assert.equal(atord.test.attr, 'VIT');
        assert.equal(atord.test.cd.base, 8);
        assert.deepEqual(atord.test.cd.attrs, ['FDV', 'CAR']);
        assert.ok(hasNorm(plain(68), 'VIT (C.D. 8 + FDV + CAR)'));
    });

    test('2º Estilo N4: 6 PDR, 3d10 + 2× DEX, Exaustão 1 por turno e pendência do dano assumido (L70; L69)', () => {
        const l = lvl('insetos.2', 4);
        assert.equal(l.cost.pdr, 6);
        assert.equal(l.damage[0].dice, '3d10');
        const exa = l.apply.find((a) => a.status === 'exaustao');
        assert.equal(exa.flat, 1);
        assert.equal(exa.perTurn, true);
        assert.match(byKey('insetos.2').system.levels[3].unresolved.join(' '), /inferência/);
        assert.equal(byKey('insetos.2').system.levels[2].unresolved.join(' ').includes('inferência'), false);
        assert.ok(hasNorm(plain(69), 'Dano do ataque passa a ser 3d10 + 2× DEX'));
    });

    test('3º Estilo: N1 não é possível (L85); N4 com +2 em acerto e +1 de dano por acerto (L88)', () => {
        const it = byKey('insetos.3');
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.levels[1].cost.pdr, 7);
        const l4 = it.system.levels[3];
        assert.equal(l4.cost.pdr, 7);
        assert.equal(l4.attack.count, 6);
        assert.equal(l4.damage[0].flat, 1);
        assert.equal(l4.buff[0].stat, 'acerto');
        assert.equal(l4.buff[0].value, 2);
        assert.ok(hasNorm(plain(85), 'Não é possível usar'));
        assert.ok(hasNorm(plain(88), '+1 de dano extra por acerto'));
    });

    test('3º Estilo Variação Usuários de Veneno: N4 com Tontura por 3 de 6 acertos em pendência (L97)', () => {
        const it = byKey('insetos.3.2');
        assert.equal(it.system.levels[3].cost.pdr, 7);
        assert.equal(it.system.levels[3].apply[0].status, 'tontura');
        assert.match(it.system.levels[3].unresolved.join(' '), /L97: .*3 dos 6/);
        assert.ok(hasNorm(plain(97), 'se acertar ao menos 3 dos 6 ataques'));
    });

    test('4º Estilo: requer DEX 4 (L107); N3 6 PDR, 4d10 no crítico final e 2 Exaustão após a execução (L115; L119)', () => {
        const it = byKey('insetos.4');
        assert.equal(it.system.requiredBreathingLevel, 3);
        const l3 = it.system.levels[2];
        assert.equal(l3.cost.pdr, 6);
        assert.deepEqual(l3.requires, [{ kind: 'dex-minima', value: '4' }]);
        assert.equal(l3.damage[0].dice, '4d10');
        assert.equal(l3.damage[0].when, 'acerto-critico');
        assert.equal(l3.cost.extras[0].kind, 'exaustao');
        assert.equal(l3.cost.extras[0].amount, 2);
        assert.equal(l3.cost.extras[0].when, 'apos-execucao');
        assert.ok(hasNorm(plain(115), 'Durante 3 turnos ao redor do alvo'));
        assert.ok(hasNorm(plain(119), '2 pontos de Exaustão'));
    });

    test('4º Estilo N4: 6d10 no crítico final (L116)', () => {
        const l = lvl('insetos.4', 4);
        assert.equal(l.cost.pdr, 6);
        assert.equal(l.damage[0].dice, '6d10');
        assert.ok(hasNorm(plain(116), 'dano adicional do ataque final passa a 6d10'));
    });

    test('passiva Ferrão Venenoso: 1 PDR para escolher um efeito, 2 PDR ao alvo em pendência (L23; L26)', () => {
        const p = PASSIVAS[0].system;
        assert.match(p.unresolved.join(' '), /L26: .*2 PDR/);
        assert.ok(hasNorm(plain(23), 'pode gastar 1 PDR'));
    });

    test('passiva Dano de Veneno / Ferida: +1 de Dano de Veneno até o Nível 2 e Ferida a partir do Nível 3 (L124; L125)', () => {
        const p = PASSIVAS[1].system;
        assert.match(p.unresolved.join(' '), /L124: .*\+1 de Dano de Veneno/);
        assert.match(p.unresolved.join(' '), /L125: .*Dano de Ferida/);
        assert.ok(hasNorm(plain(124), '+1 de Dano de Veneno por acerto'));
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
};

describe('Insetos: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('2º N4: a primeira linha citada é L70 (a nota mostra o texto do Nível 4) e o dano é 3d10 + 2× DEX', () => {
        const l = lvl('insetos.2', 4);
        assert.ok(l.source.startsWith('Respiração dos Insetos.md:L70'), l.source);
        assert.match(l.note, /Exaustão/);
        const r = resolveLevel(l, CTX);
        assert.equal(r.plan.damage[0].dice.count, 3);
        assert.deepEqual(r.plan.damage[0].attrs.map((a) => a.attr), ['DEX', 'DEX']);
    });

    test('2º N4: Exaustão com cancelamento por VIT (CD 8 + FDV + CAR) no teste do status', () => {
        const exa = lvl('insetos.2', 4).apply.find((a) => a.status === 'exaustao');
        assert.equal(exa.test.attr, 'VIT');
        assert.equal(exa.test.cd.base, 8);
        assert.deepEqual(exa.test.cd.attrs, ['FDV', 'CAR']);
        assert.equal(exa.test.onSuccess, 'evita');
    });

    test('3º N2 e variação: cada golpe leva o dano da arma (plano com weapon)', () => {
        for (const key of ['insetos.3', 'insetos.3.2']) {
            const r = resolveLevel(lvl(key, 2), CTX);
            assert.equal(r.plan.damage[0].weapon.base, 10, key);
        }
    });

    test('1º N2: +3 ataques e −2 de dano por acerto, com o da arma (plano)', () => {
        const r = resolveLevel(lvl('insetos.1', 2), CTX);
        assert.equal(r.plan.extraAttackRolls, 3);
        assert.equal(r.plan.damage[0].flat, -2);
        assert.equal(r.plan.damage[0].weapon.base, 10);
    });
});
