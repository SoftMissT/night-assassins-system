/**
 * Contrato da Respiração da Grama (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/grama.mjs) passa no
 * schema, tem a mesma contagem de Formas e passivas da fonte, e custo, dados, lacunas e cobertura batem com as linhas
 * citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Exceção nominal: grama.5 N2-N4 ("A recuperação aumenta para N PDR") é efeito, não custo; o custo fica nulo e a
 * regra da última menção "N PDR" não se aplica (ver plans/lotes/recursos-grama.md).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/grama.mjs';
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

/** Níveis com custo fora da regra da última menção (efeito de recuperação, não custo). */
const CUSTO_EXCECAO = new Map([
    ['grama.5 N2', { esperado: null, motivo: 'recuperação aumenta para 5 PDR (L134): efeito, não custo' }],
    ['grama.5 N3', { esperado: null, motivo: 'recuperação aumenta para 7 PDR (L136): efeito, não custo' }],
    ['grama.5 N4', { esperado: null, motivo: 'recuperação aumenta para 10 PDR (L138): efeito, não custo' }],
]);

describe('Grama: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'grama');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'grama').file);
    });

    test('contagem: 7 Formas e 2 passivas, iguais aos títulos da fonte; nenhum combo', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        const titulosPassiva = [...TEXT.matchAll(/^## Passiva Especial - /gm)];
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

    test('custo: cost.pdr é a última menção "N PDR" das linhas citadas (exceções nominais declaradas)', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const chave = `${it.system.itemKey} N${l.level}`;
                const esperado = CUSTO_EXCECAO.has(chave)
                    ? CUSTO_EXCECAO.get(chave).esperado
                    : lastPdrMention(refsOf(l.source));
                assert.equal(l.cost.pdr, esperado, `${chave} (${l.source})`);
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

    test('lacuna: só o nível que a ficha diz "Não é possível utilizar"', () => {
        const ficha = [...TEXT.split(/\r?\n/).entries()]
            .filter(([, raw]) => /Não é possível utilizar/.test(raw))
            .map(([i]) => i + 1);
        assert.deepEqual(ficha, [188]);
        const gaps = FORMS.flatMap((i) =>
            i.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${i.system.itemKey} N${l.level}`)
        );
        assert.deepEqual(gaps, ['grama.7 N1']);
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

    test('Terreno Natural e Planície da Tranquilidade: passivas com as linhas e pendências da ficha', () => {
        const terreno = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Terreno Natural');
        const planicie = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Planície da Tranquilidade');
        assert.ok(terreno && planicie);
        assert.equal(terreno.system.source, `${SPEC.FILE}:L208;L210;L212;L214;L216`);
        assert.equal(terreno.system.unresolved.length, 3);
        assert.equal(planicie.system.unresolved.length, 6);
    });

    test('casos com números da ficha: 1º, 2º, 5º, 6º e 7º Estilo (PDR, PDV, Acerto Crítico, dados e áreas)', () => {
        const forma = (n) => FORMS.find((i) => i.system.order === n).system;
        // 1º Estilo N1: PDR 1 (L36), PDV 1 (L36), Envenenamento 1d4 por 1 turno no Acerto.
        const f1n1 = forma(1).levels[0];
        assert.equal(f1n1.cost.pdr, 1);
        assert.equal(f1n1.resource.find((r) => r.name === 'PDV').gain, 1);
        assert.equal(f1n1.apply[0].status, 'envenenado');
        assert.equal(f1n1.apply[0].dice, '1d4');
        assert.equal(f1n1.apply[0].duration.turns, 1);
        // 2º Estilo N1: Acerto Crítico com 19 (L64), 2 PDR.
        assert.equal(forma(2).levels[0].attack.critMin, 19);
        assert.equal(forma(2).levels[0].cost.pdr, 2);
        // 5º Estilo N4: 10 PDR e 10 PDV ao concluir a meditação (L138).
        const f5n4 = forma(5).levels[3];
        assert.equal(f5n4.resource.find((r) => r.name === 'PDR').gain, 10);
        assert.equal(f5n4.resource.find((r) => r.name === 'PDV').gain, 10);
        assert.equal(f5n4.cost.pdr, null);
        // 6º Estilo N4: cinco espinhos, 2d6 + DEX por acerto, 4 PDR (L162).
        const f6n4 = forma(6).levels[3];
        assert.equal(f6n4.attack.count, 5);
        assert.equal(f6n4.damage[0].dice, '2d6');
        assert.deepEqual(f6n4.damage[0].attrs, ['DEX']);
        assert.equal(f6n4.cost.pdr, 4);
        // 7º Estilo N2: 8d4 por turno contra inimigos na área, 2 turnos, 5 PDR (L190); N1 é lacuna.
        const f7 = forma(7);
        assert.equal(f7.levels[0].gap, 'intencional');
        assert.equal(f7.levels[1].damage[0].dice, '8d4');
        assert.equal(f7.levels[1].area.turns, 2);
        assert.equal(f7.levels[1].cost.pdr, 5);
    });
});
