/**
 * Contrato da Respiração do Veneno (lote 5): transcrição tipada em tools/lib/tipadas/veneno.mjs.
 *
 * - Contrato: cada Item passa em validateSystem e em mechanicProblems; nenhum "texto" sem pendência.
 * - Títulos: 10 Formas e 5 passivas (Reservatório, Arsenal, Artista, Ninja Assassino, Regras Gerais), com os títulos da ficha.
 * - Custo: cost.pdr de cada nível é a última menção "N PDR" das linhas citadas.
 * - Dados: os NdM das linhas citadas batem com os dados tipados. Exceção declarada: o dado "por Dose" da 9ª Forma
 *   (1d8, 1d10 e 2d8) não tem unidade "dose" em PER_UNITS; cada dado excluído precisa estar nas pendências do Item.
 * - Cobertura: toda linha da ficha com NdM ou "N PDR" é citada por Item, pendência ou lore.
 * - Casos: níveis com números reais, comparados à linha da fonte (texto normalizado).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/veneno.mjs';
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

/** Linhas da ficha citadas por um nível ("L173;L171" → linhas 171 e 173, em ordem de documento). */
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
 * Dado "por Dose" fora dos dados tipados (sem unidade "dose" em PER_UNITS). A exceção vale só para a Forma listada,
 * e cada dado precisa aparecer nas pendências desse Item (ver teste de exceção abaixo).
 */
const DADOS_POR_DOSE = Object.freeze({});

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

/* Títulos: 10 Formas e 5 passivas da ficha (o nome de cada Item segue a ficha). */
const FORMAS_ESPERADAS = [
    '1ª Forma - Nuvem Tóxica',
    '2ª Forma - Espinhos Entrelaçados',
    '3ª Forma - Bomba de Gás',
    '4ª Forma - Infecção',
    '5ª Forma - Estocada Venenosa',
    '6ª Forma - Arte Corrosiva',
    '7ª Forma - Presas do Sofrimento',
    '8ª Forma - Cortina da Serpente',
    '9ª Forma - Ruptura Hemotóxica',
    '10ª Forma - Domínio da Morte Venenosa',
];
const PASSIVAS_ESPERADAS = [
    'Passiva Especial - Reservatório Venefício',
    'Passiva Especial - Arsenal de Venenos - Fórmulas do Reservatório',
    'Passiva Especial - Artista do Venefício',
    'Passiva Especial - Ninja Assassino',
    'Passiva Especial - Regras Gerais da Respiração do Veneno',
];
/* Cabeçalhos da fonte, como estão escritos. */
const TITULOS_FONTE = [
    '## 1ª Forma - Nuvem Tóxica',
    '## 2ª Forma - Espinhos Entrelaçados',
    '## 3ª Forma - Bomba de Gás',
    '## 4ª Forma - Infecção',
    '## 5ª Forma - Estocada Venenosa',
    '## 6ª Forma - Arte Corrosiva',
    '## 7ª Forma - Presas do Sofrimento',
    '## 8ª Forma - Cortina da Serpente',
    '## 9ª Forma - Ruptura Hemotóxica',
    '## 10ª Forma - Domínio da Morte Venenosa',
    '## Equipamento Especial - Reservatório Venefício',
    '## Arsenal de Venenos - Fórmulas do Reservatório',
    '## Passiva Especial - Artista do Venefício',
    '### Passiva - Ninja Assassino',
    '## Regras Gerais da Respiração do Veneno',
];

describe('Veneno: contrato da transcrição tipada (lote 5)', sourceOpts(), () => {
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

    test('títulos: 10 Formas e 5 passivas, com os títulos da ficha', () => {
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

    test('dados: os NdM das linhas citadas batem com os dados tipados (exceção: dado por Dose)', () => {
        for (const it of FORMS) {
            const excecao = DADOS_POR_DOSE[it.system.itemKey] ?? [];
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const citados = diceInLines(linesOfLevel(l)).filter((d) => !excecao.includes(d));
                assert.deepEqual(diceTyped(l), citados, `${it.name} N${l.level}: dados tipados x ficha`);
            }
        }
    });

    test('exceção de dado por Dose: cada dado excluído aparece nas pendências do próprio Item', () => {
        for (const [key, dados] of Object.entries(DADOS_POR_DOSE)) {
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

describe('Veneno: casos com números da ficha', sourceOpts(), () => {
    test('1ª Forma N1: 2 PDR e +2d6 + metade de CAR de Envenenamento no primeiro acerto (L173)', () => {
        const l = lvl('veneno.1', 1);
        assert.equal(l.cost.pdr, 2);
        assert.equal(l.damage[0].dice, '2d6');
        assert.equal(l.damage[0].type, 'Envenenamento');
        assert.equal(l.damage[0].scope, 'proximo-ataque');
        assert.ok(hasNorm(plain(173), '+2d6 + metade de CAR, arredondada para cima'));
    });

    test('1ª Forma N3: metade de DEX fica em pendência (não soma DEX inteiro, L175)', () => {
        const l = lvl('veneno.1', 3);
        assert.deepEqual(l.damage[0].attrs, ['CAR']);
        assert.equal(l.damage[0].type, 'Envenenamento');
        assert.ok(l.unresolved.some((u) => u.includes('L175') && u.includes('metade de DEX')));
        assert.ok(hasNorm(plain(175), '3d8 + CAR + metade de DEX'));
    });

    test('1ª Forma N4: 4 PDR e 4d8 + CAR + DEX (L176)', () => {
        const l = lvl('veneno.1', 4);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.damage[0].dice, '4d8');
        assert.deepEqual(l.damage[0].attrs, ['CAR', 'DEX']);
        assert.ok(hasNorm(plain(176), '4d8 + CAR + DEX'));
    });

    test('2ª Forma N1: 3 PDR, 3d8 + DEX Perfurante e Restrição de Movimentos (L188; L186)', () => {
        const l = lvl('veneno.2', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.damage[0].type, 'Perfurante');
        assert.equal(l.damage[0].dice, '3d8');
        assert.equal(l.apply[0].status, 'restricao');
        assert.equal(l.apply[0].duration.turns, 2);
        assert.ok(hasNorm(plain(188), 'Causa 3d8 + DEX de Dano Perfurante'));
        assert.ok(hasNorm(plain(186), 'Restrição de Movimentos'));
    });

    test('3ª Forma: +2 de bônus no ataque (L205) e N4 com 8d10 + DEX de Concussão por 5 PDR (L210)', () => {
        const l = lvl('veneno.3', 4);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.attack.bonus, 2);
        assert.equal(l.damage[0].dice, '8d10');
        assert.equal(l.damage[0].type, 'Concussão');
        assert.ok(hasNorm(plain(205), 'com +2 de bônus'));
        assert.ok(hasNorm(plain(210), 'Causa 8d10 + DEX de Dano de Concussão'));
    });

    test('4ª Forma N1: 4 PDR, Envenenado com 4 + CAR por turno e VIT CD 12 + CAR para encerrar (L233)', () => {
        const l = lvl('veneno.4', 1);
        assert.equal(l.cost.pdr, 4);
        const app = l.apply[0];
        assert.equal(app.status, 'envenenado');
        assert.equal(app.flat, 4);
        assert.deepEqual(app.amountAttrs, ['CAR']);
        assert.equal(app.duration.turns, 4);
        assert.match(app.recover, /VIT \(CD 12 \+ CAR\) ao fim de cada turno/);
        assert.ok(hasNorm(plain(233), 'Primeiro turno: 4 + CAR'));
    });

    test('4ª Forma N3: 5 PDR e +3d6 a cada turno (L235)', () => {
        const l = lvl('veneno.4', 3);
        assert.equal(l.cost.pdr, 5);
        assert.equal(l.apply[0].dice, '3d6');
        assert.ok(hasNorm(plain(235), 'acrescenta +3d6 a cada turno'));
    });

    test('5ª Forma: Nível 1 não é possível (L248); N4 1d12 + DEX por 6 PDR e Desorientado com VIT CD 10 + CAR (L251)', () => {
        const it = byKey('veneno.5');
        assert.equal(it.system.levels[0].gap, 'intencional');
        assert.equal(it.system.requiredBreathingLevel, 2);
        const l = it.system.levels[3];
        assert.equal(l.cost.pdr, 6);
        assert.equal(l.damage[0].dice, '1d12');
        assert.equal(l.apply[0].status, 'desorientado');
        assert.equal(l.apply[0].test.cd.base, 10);
        assert.ok(hasNorm(plain(251), '1d12 + DEX de Dano Perfurante'));
    });

    test('6ª Forma N2: 4 PDR, Ácido, Corroído de 1d6 por turno (perTurn) e Cegueira Parcial de 2 turnos (L264)', () => {
        const l = lvl('veneno.6', 2);
        assert.equal(l.cost.pdr, 4);
        assert.equal(l.damage[0].dice, '4d10');
        assert.equal(l.damage[0].type, 'Ácido');
        const corroido = l.apply.find((a) => a.status === 'corroido');
        assert.equal(corroido.dice, '1d6');
        assert.equal(corroido.perTurn, true);
        assert.equal(l.apply.find((a) => a.status === 'cegueira_parcial').duration.turns, 2);
        assert.ok(hasNorm(plain(264), 'Corroído de 1d6 por turno'));
    });

    test('7ª Forma N2: exige ataque no turno anterior; Esquiva CD 13 + DEX; 6 PDR; Infecção Profunda 3d8 (L281; L276)', () => {
        const l = lvl('veneno.7', 2);
        assert.equal(l.cost.pdr, 6);
        assert.deepEqual(l.requires, [
            {
                kind: 'forma-anterior',
                value: 'ataque direto ou técnica ofensiva no inimigo no turno anterior (L276)',
            },
        ]);
        assert.equal(l.test.attr, 'ESQUIVA');
        assert.equal(l.test.cd.base, 13);
        assert.deepEqual(l.test.cd.attrs, ['DEX']);
        assert.equal(l.apply[0].dice, '3d8');
        assert.ok(hasNorm(plain(281), 'Causa 6d10 + CAR de Dano Perfurante'));
    });

    test('8ª Forma N1: cortina de 4,5 m, 1d6 de Envenenamento por exposição e 3 PDR (L302)', () => {
        const l = lvl('veneno.8', 1);
        assert.equal(l.cost.pdr, 3);
        assert.equal(l.area.shape, 'linha');
        assert.equal(l.area.length, 4.5);
        assert.equal(l.damage[0].dice, '1d6');
        assert.equal(l.damage[0].type, 'Envenenamento');
        assert.ok(hasNorm(plain(302), 'até 4,5 metros de comprimento'));
    });

    test('9ª Forma N4: consome até 8 Doses, 4d10 + CAR + 2d8/dose de Envenenamento, Desorientado e 8 PDR (L320)', () => {
        const l = lvl('veneno.9', 4);
        assert.equal(l.cost.pdr, 8);
        assert.equal(l.damage[0].dice, '4d10');
        assert.equal(l.damage[0].type, 'Envenenamento');
        assert.equal(l.damage[0].when, 'sempre');
        assert.equal(l.damage[1].dice, '2d8');
        assert.equal(l.damage[1].type, 'Envenenamento');
        assert.deepEqual(l.damage[1].perUnit, { unit: 'dose', attr: '', min: 0, max: 8 });
        assert.equal(l.apply[0].status, 'desorientado');
        assert.equal(l.resource[0].spend, 8);
        assert.ok(hasNorm(plain(320), 'Consome até 8 Doses'));
    });

    test('10ª Forma N3: uma vez por combate, área de 4,5 m, 6d10 + CAR e 2d8 de Envenenamento por 8 PDR (L336)', () => {
        const l = lvl('veneno.10', 3);
        assert.equal(l.cost.pdr, 8);
        assert.equal(l.limits.perCombat, 1);
        assert.equal(l.area.radius, 4.5);
        assert.equal(l.area.turns, 2);
        assert.deepEqual(
            l.damage.map((d) => d.dice),
            ['6d10', '2d8']
        );
        assert.deepEqual(
            l.damage.map((d) => d.type),
            ['Envenenamento', 'Envenenamento']
        );
        assert.equal(lvl('veneno.10', 1).gap, 'intencional');
        assert.ok(hasNorm(plain(336), 'área de 4,5 metros de raio'));
    });

    test('Regras Gerais registra aviso "Proposta experimental" do frontmatter (L15)', () => {
        const p = PASSIVAS.find((x) => x.name.includes('Regras Gerais')).system;
        assert.ok(p.effects.some((e) => /Proposta experimental/i.test(e.name)));
        assert.ok(p.unresolved.some((u) => /Proposta experimental/i.test(u) && u.includes('L15')));
        assert.ok(hasNorm(plain(15), 'proposta experimental'));
    });

    test('Artista do Venefício: Doses por inimigo sem teto fixo e Toxina recorrente em pendência (L129-L143)', () => {
        const p = PASSIVAS.find((x) => x.name === 'Passiva Especial - Artista do Venefício').system;
        const doses = p.resources[0];
        assert.equal(doses.name, 'Doses de Contaminação');
        assert.equal(doses.cap, null);
        assert.match(p.unresolved.join(' '), /L129-L132/);
        assert.ok(hasNorm(plain(140), '1d6 + CAR + 1d4 por Dose'));
    });

    test('Ninja Assassino: 1 PDR temporário em pendência (L197)', () => {
        const p = PASSIVAS.find((x) => x.name === 'Passiva Especial - Ninja Assassino').system;
        assert.equal(p.sheet, 'Respiração do Veneno.md:L195-L197');
        assert.match(p.unresolved.join(' '), /1 PDR temporário/);
        assert.ok(hasNorm(plain(197), 'recebe 1 PDR temporário'));
    });

    test('Arsenal: Corrosivo com +1d6 de Dano Ácido e redução de 1 na RD (L83)', () => {
        const p = PASSIVAS.find((x) => x.name.includes('Arsenal')).system;
        assert.match(p.unresolved.join(' '), /L83 \(Corrosivo\)/);
        assert.ok(hasNorm(plain(83), '+1d6 de Dano Ácido'));
    });
});

/** Contexto de exemplo para o executor: atributos, dano da arma e nível de Respiração do praticante. */
const CTX = {
    attrs: { FOR: 2, DEX: 3, VIT: 2, FDV: 2, CAR: 1, SAB: 2, INT: 1 },
    weapon: { damage: 10 },
    breathingLevel: 4,
    playerLevel: 10,
    resources: {},
    alvo: { 'doses-de-contaminacao': 4 },
    invest: 0,
};

describe('Veneno: execução com resolveLevel (plano de cada nível)', sourceOpts(), () => {
    test('resolveLevel roda sem problema em todo nível não-lacuna', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const r = resolveLevel(l, CTX);
                assert.deepEqual(r.problems, [], `${it.name} N${l.level}`);
            }
        }
    });

    test('1ª N3: CAR inteiro e metade de DEX fica em pendência (plano sem DEX no dano)', () => {
        const r = resolveLevel(lvl('veneno.1', 3), CTX);
        assert.deepEqual(
            r.plan.damage[0].attrs.map((a) => a.attr),
            ['CAR']
        );
    });

    test('3ª N1: crítico com 18 natural (plano com critMin 18) e Doses no recurso', () => {
        const r = resolveLevel(lvl('veneno.3', 1), CTX);
        assert.equal(r.plan.attack.critMin, 18);
        assert.equal(lvl('veneno.3', 1).resource[0].gain, 2);
    });

    test('4ª N1: a Infecção não tem teste de quem a sofre; o encerramento fica em recover', () => {
        const r = resolveLevel(lvl('veneno.4', 1), CTX);
        assert.equal(r.plan.apply[0].test, null);
        assert.equal(r.plan.apply[0].perTurn, true);
        assert.match(r.plan.apply[0].status, /envenenado/);
        assert.match(lvl('veneno.4', 1).apply[0].recover, /VIT/);
    });

    test('6ª N2: Corroído por turno (perTurn) com 1d6 e Doses no recurso', () => {
        const r = resolveLevel(lvl('veneno.6', 2), CTX);
        const corroido = r.plan.apply.find((a) => a.status === 'corroido');
        assert.equal(corroido.perTurn, true);
        assert.equal(corroido.dice, '1d6');
        assert.equal(lvl('veneno.6', 2).resource[0].gain, 2);
    });

    test('8ª N3: exposição no início do turno e −1,5 m de deslocamento do alvo se falhar', () => {
        const l = lvl('veneno.8', 3);
        assert.equal(l.damage[0].when, 'inicio-do-turno');
        const r = resolveLevel(l, CTX);
        const desl = r.plan.buff.find((b) => b.stat === 'deslocamento');
        assert.equal(desl.value, -1.5);
        assert.equal(desl.when, 'falha-no-teste');
        assert.equal(lvl('veneno.8', 1).buff.length, 0);
    });

    test('9ª N3: dano sempre, +1d10 por Dose (4 doses = 4d10), metade no acerto de VIT e Desorientado', () => {
        const r = resolveLevel(lvl('veneno.9', 3), CTX);
        assert.equal(r.plan.damage[0].when, 'sempre');
        assert.equal(r.plan.damage[1].dice.count, 4);
        assert.equal(r.plan.damage[1].dice.sides, 10);
        assert.equal(r.plan.test.onSuccess, 'metade');
        assert.equal(r.plan.test.onFail, 'dano-e-status');
        assert.equal(r.plan.apply[0].status, 'desorientado');
        assert.equal(lvl('veneno.9', 3).resource[0].spend, 6);
    });

    test('9ª N1: falha dá dano integral (onFail dano) e não aplica Desorientado', () => {
        const r = resolveLevel(lvl('veneno.9', 1), CTX);
        assert.equal(r.plan.test.onFail, 'dano');
        assert.equal(r.plan.apply.length, 0);
    });

    test('10ª N3: dano integral na falha, metade no sucesso; exposição no início do turno; 1 vez por combate', () => {
        const l = lvl('veneno.10', 3);
        const r = resolveLevel(l, CTX);
        assert.equal(r.plan.test.onFail, 'dano');
        assert.equal(r.plan.test.onSuccess, 'metade');
        assert.equal(l.damage[1].when, 'inicio-do-turno');
        assert.equal(r.plan.limits.perCombat, 1);
        assert.equal(l.resource[0].when, 'falha-no-teste');
    });

    test('nome do recurso de Doses é o mesmo na passiva e em todas as Formas que o usam', () => {
        const nomes = new Set([
            PASSIVAS.find((p) => p.name.includes('Artista')).system.resources[0].name,
            ...FORMS.flatMap((f) => f.system.levels.flatMap((l) => l.resource.map((r) => r.name))),
        ]);
        assert.deepEqual([...nomes], ['Doses de Contaminação']);
    });
});
