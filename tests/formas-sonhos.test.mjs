/**
 * Contrato da Respiração dos Sonhos (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/sonhos.mjs) passa
 * no schema, tem a mesma contagem de Formas e passivas da fonte, e custo, dados, lacunas e cobertura batem com as linhas
 * citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/sonhos.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { BATCH_ALL } from '../tools/lib/formas.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { DOCS_ROOT, SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

const SHEETS = join(DOCS_ROOT, '03 - Respirações');
const TEXT = SOURCE_OK ? readFileSync(join(SHEETS, SPEC.FILE), 'utf8') : '';
const LINES = TEXT.split(/\r?\n/);
const BUILT = SOURCE_OK ? buildTyped(SPEC, TEXT) : null;
const FORMS = BUILT ? BUILT.items.filter((i) => i.type === 'form') : [];
const PASSIVES = BUILT ? BUILT.items.filter((i) => i.type === 'breathing-passive') : [];
const NUMERIC_LINE = /\b\d+d\d+\b|\b\d+\s*PDR\b/;
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;

/** Última menção "N PDR" das linhas citadas, na ordem do documento (mesma regra do contrato). */
function lastPdrMention(lineNumbers) {
    let last = null;
    for (const n of [...lineNumbers].sort((a, b) => a - b)) {
        const raw = LINES[n - 1] ?? '';
        const custo = raw
            .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
            .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '');
        for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    }
    return last;
}

/** Dados NdM das linhas citadas, sem os tetos escritos como limite. */
function diceInLines(lineNumbers) {
    const out = new Set();
    for (const n of lineNumbers) {
        for (const m of (LINES[n - 1] ?? '').replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)) out.add(m[0]);
    }
    return [...out].sort();
}

/** Dados tipados de um nível: dano, status, recurso e buff com dado. */
function diceTyped(level) {
    return [
        ...new Set(
            [
                ...level.damage.map((d) => d.dice),
                ...level.apply.map((a) => a.dice),
                ...level.resource.map((r) => r.dice),
                ...level.buff.map((b) => b.dice),
            ].filter(Boolean)
        ),
    ].sort();
}

/** Linhas citadas por um nível ("L142;L145" → [142, 145]). */
const refsOf = (src) => src.split(';').map((s) => Number(s.replace(/\D/g, ''))).filter(Boolean);

/** Linhas da ficha já cobertas por algum Item, pendência ou lore. */
function coveredLines() {
    const out = new Set();
    const add = (src) => refsOf(src ?? '').forEach((n) => out.add(n));
    const addPendencias = (x) => {
        for (const t of [...(x.unresolved ?? []), ...(x.uncertain ?? [])]) {
            const m = /^L(\d+)/.exec(t);
            if (m) out.add(Number(m[1]));
        }
    };
    for (const it of BUILT.items) {
        add(it.system.source);
        addPendencias(it.system);
        for (const l of it.system.levels ?? []) {
            add(l.source);
            addPendencias(l);
        }
    }
    for (const r of SPEC.LORE) for (let n = r.from; n <= r.to; n++) out.add(n);
    return out;
}

const nivel = (itemKey, n) => FORMS.find((i) => i.system.itemKey === itemKey).system.levels[n - 1];

describe('Sonhos: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'sonhos');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'sonhos').file);
    });

    test('contagem: 9 Formas e 4 passivas (Mecânica, Passiva, Estado e Regras Gerais), iguais aos títulos da fonte', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        const titulosPassiva = [...TEXT.matchAll(/^## (Mecânica Especial|Passiva Especial|Estado Especial|Regras Gerais)/gm)];
        assert.deepEqual(
            FORMS.map((i) => i.system.order),
            titulosForma
        );
        assert.equal(PASSIVES.length, titulosPassiva.length);
        assert.equal(BUILT.items.filter((i) => i.type === 'form-combo').length, 0);
    });

    test('todo Item passa validateSystem', () => {
        for (const it of BUILT.items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
    });

    test('todo nível não-lacuna tem src com linhas que existem na ficha', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const refs = refsOf(l.source);
                assert.ok(refs.length > 0, `${it.name} N${l.level}: sem source`);
                for (const n of refs) assert.ok(n <= LINES.length, `${it.name} N${l.level}: L${n} fora da ficha`);
            }
        }
    });

    test('custo: cost.pdr é a última menção "N PDR" das linhas citadas (sem exceção nesta Respiração)', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, lastPdrMention(refsOf(l.source)), `${it.system.itemKey} N${l.level} (${l.source})`);
            }
        }
    });

    test('dados: os NdM das linhas citadas batem, nos dois sentidos, com os dados tipados do nível', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.deepEqual(
                    diceTyped(l),
                    diceInLines(refsOf(l.source)),
                    `${it.system.itemKey} N${l.level}: dados tipados x ficha`
                );
            }
        }
    });

    test('lacuna: só os níveis que a ficha diz "Não é possível utilizar" ou "Indisponível"', () => {
        const ficha = [...LINES.entries()]
            .filter(([, raw]) => /Não é possível utilizar|Indisponível/.test(raw))
            .map(([i]) => i + 1);
        assert.deepEqual(ficha, [218, 247, 310]);
        const gaps = FORMS.flatMap((i) =>
            i.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${i.system.itemKey} N${l.level}`)
        );
        assert.deepEqual(gaps, ['sonhos.6 N1', 'sonhos.7 N1', 'sonhos.9 N1']);
    });

    test('cobertura: toda linha da ficha com NdM ou "N PDR" é citada por um Item, pendência ou lore', () => {
        const covered = coveredLines();
        const missing = LINES.map((raw, i) => ({ n: i + 1, raw }))
            .filter(({ n, raw }) => NUMERIC_LINE.test(raw) && !covered.has(n))
            .map(({ n, raw }) => `L${n}: ${raw.trim().slice(0, 90)}`);
        assert.deepEqual(missing, []);
    });

    test('pendências começam com Lnnn e citam linha da ficha', () => {
        for (const it of BUILT.items) {
            const lista = [...(it.system.unresolved ?? []), ...((it.system.levels ?? []).flatMap((l) => l.unresolved))];
            for (const t of lista) assert.match(t, /^L\d+/, `${it.name}: ${t}`);
        }
    });

    test('Sonho Profundo: passiva kind estado, com 2 e 3 turnos de Esquiva por Nível e limite de 1 por combate', () => {
        const sonho = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Sonho Profundo');
        assert.ok(sonho);
        assert.equal(sonho.system.kind, 'estado');
        assert.deepEqual(sonho.system.limits, { perTurn: null, perCombat: 1, perRound: null, cooldown: null });
        const [nivel3, nivel4] = sonho.system.states[0].effects;
        assert.equal(nivel3.minBreathingLevel, 3);
        assert.equal(nivel3.duration, 'turno');
        assert.equal(nivel3.turns, 2);
        assert.equal(nivel4.minBreathingLevel, 4);
        assert.equal(nivel4.turns, 3);
    });

    test('casos com números da ficha: Hora de Dormir, Ilusão, Radar, Domínio, Raio, Fantasia', () => {
        // 1º Estilo N1: PDR 2 (L88), redução de 1d6 + 1 (sinal negativo), teste de VIT CD 10 + SAB (L93).
        const h1 = nivel('sonhos.1', 1);
        assert.equal(h1.cost.pdr, 2);
        assert.equal(h1.buff[0].stat, 'rd');
        assert.equal(h1.buff[0].value, 1);
        assert.equal(h1.buff[0].dice, '1d6');
        assert.equal(h1.test.attr, 'VIT');
        assert.equal(h1.test.cd.base, 10);
        // 2º Estilo N3: +1d4 Cortante (L113), PDR 4; o +1 em Acerto fica só no Nível 2 (a ficha não o repete).
        const i3 = nivel('sonhos.2', 3);
        assert.equal(i3.cost.pdr, 4);
        assert.equal(i3.damage[1].dice, '1d4');
        assert.equal(i3.attack.bonus, 0);
        // 5º Estilo N2: alcance de 150 m (L193), SAB contra CD 12 (texto), PDR 2.
        const r2 = nivel('sonhos.5', 2);
        assert.equal(r2.range.m, 150);
        assert.equal(r2.cost.pdr, 2);
        assert.equal(r2.test.cd.base, 12);
        // 6º Estilo N4: área de 5 m de raio (10 m de diâmetro), 3 turnos, 4d6 por turno (L224), 7 PDR.
        const d4 = nivel('sonhos.6', 4);
        assert.equal(d4.area.radius, 5);
        assert.equal(d4.area.turns, 3);
        assert.equal(d4.damage[0].dice, '4d6');
        assert.equal(d4.cost.pdr, 7);
        // 8º Estilo N1: 6 PDR (L272), 3d8 + CAR; 1d8 só com Desorientado no alvo (L289).
        const raio1 = nivel('sonhos.8', 1);
        assert.equal(raio1.cost.pdr, 6);
        assert.equal(raio1.damage[0].dice, '3d8');
        assert.equal(raio1.damage[1].dice, '1d8');
        assert.equal(raio1.damage[1].trigger.status, 'desorientado');
        // 9º Estilo N2: 4d4 por acerto, sem número fixo de ataques, 7 PDR (L311); N1 é lacuna.
        const f9 = FORMS.find((i) => i.system.order === 9).system;
        assert.equal(f9.levels[0].gap, 'intencional');
        assert.equal(f9.levels[1].damage[0].dice, '4d4');
        assert.equal(f9.levels[1].attack.perAttackRoll, true);
        assert.equal(f9.levels[1].cost.pdr, 7);
    });
});
