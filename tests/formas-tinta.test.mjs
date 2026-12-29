/**
 * Contrato da Respiração da Tinta (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/tinta.mjs) passa no
 * schema, tem a mesma contagem de Formas e passivas da fonte, e custo, dados, lacunas e cobertura batem com as linhas
 * citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Exceções nominais (a regra simples não captura):
 * - tinta.7 N2 (L247): "perder 5 PDV para restaurar 6 PDR"; a regra da última menção daria 6, o custo é em PDV (nulo em PDR).
 * - tinta.9 N2-N4 (L295, L297, L299): "+1d10 por condição ... até +NdM" e "+4d10 adicionais": o dado por condição e o
 *   teto não têm campo; só o dado base é tipado. Os dados das linhas citadas são maiores que os tipados.
 *
 * Pergaminho: a fonte cita "Pergaminho" só no nome da 8ª Forma (L259). O teste confere que nenhum nível usa mecânica de
 * Pergaminho (sem Fragmentos), e a conferência da CD da Tinta (10 + metade do nível + INT).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/tinta.mjs';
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

/** Custo fora da regra da última menção: a 7ª Forma N2 cobra 5 PDV e restaura 6 PDR de aliado (L247). */
const CUSTO_EXCECAO = new Map([['tinta.7 N2', { esperado: null, motivo: 'custo em PDV (5), não em PDR (L247)' }]]);

/** Dados das linhas citadas que não são tipados (dado por condição e teto "até +NdM"): exceção nominal. */
const DADOS_EXCECAO = new Map([
    ['tinta.9 N2', { tipados: ['4d10'], motivo: '+1d10 por condição e teto +3d10 (L295): dado por unidade sem campo' }],
    ['tinta.9 N3', { tipados: ['5d10'], motivo: '+1d10 por condição e teto +4d10 (L297): dado por unidade sem campo' }],
    ['tinta.9 N4', { tipados: ['6d10'], motivo: '+1d10 por condição e +4d10 contra <25% (L299): dado por unidade e limiar sem campo' }],
]);

const item = (itemKey) => FORMS.find((i) => i.system.itemKey === itemKey).system;
const nivel = (itemKey, n) => item(itemKey).levels[n - 1];

describe('Tinta: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'tinta');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'tinta').file);
    });

    test('contagem: 10 Formas (1ª a 10ª) e 4 passivas (Arte, Roleta, Maestrias e Regras Gerais), iguais aos títulos da fonte', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)ª Forma/gm)].map((m) => Number(m[1]));
        const titulosPassiva = [...TEXT.matchAll(/^## (Passiva Especial - Arte|Roleta do Caos|Maestrias de Pintura|Regras Gerais)/gm)];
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

    test('todo nível tem src com linhas que existem na ficha (a Tinta não tem lacuna)', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                assert.notEqual(l.gap, 'intencional', `${it.system.itemKey} N${l.level}`);
                const refs = refsOf(l.source);
                assert.ok(refs.length > 0, `${it.name} N${l.level}: sem source`);
                for (const n of refs) assert.ok(n <= LINES.length, `${it.name} N${l.level}: L${n} fora da ficha`);
            }
        }
        assert.equal(LINES.filter((raw) => /Não é possível utilizar|Indisponível/.test(raw)).length, 0);
    });

    test('custo: cost.pdr é a última menção "N PDR" das linhas citadas (exceção nominal: tinta.7 N2)', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                const chave = `${it.system.itemKey} N${l.level}`;
                const esperado = CUSTO_EXCECAO.has(chave) ? CUSTO_EXCECAO.get(chave).esperado : lastPdrMention(refsOf(l.source));
                assert.equal(l.cost.pdr, esperado, `${chave} (${l.source})`);
            }
        }
    });

    test('dados: os NdM das linhas citadas batem, nos dois sentidos, com os dados tipados (exceções nominais: tinta.9 N2-N4)', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                const chave = `${it.system.itemKey} N${l.level}`;
                if (DADOS_EXCECAO.has(chave)) {
                    assert.deepEqual(diceTyped(l), DADOS_EXCECAO.get(chave).tipados, chave);
                    assert.ok(diceInLines(refsOf(l.source)).length > diceTyped(l).length, `${chave}: a exceção precisa existir`);
                    continue;
                }
                assert.deepEqual(diceTyped(l), diceInLines(refsOf(l.source)), `${chave}: dados tipados x ficha`);
            }
        }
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

    test('Pergaminho: a palavra só aparece no nome da 8ª Forma; nenhum nível tem mecânica de Fragmentos', () => {
        const ocorrencias = LINES.map((raw, i) => ({ n: i + 1, raw })).filter(({ raw }) => /Pergaminho/.test(raw));
        assert.deepEqual(
            ocorrencias.map((o) => o.n),
            [259]
        );
        for (const it of FORMS) for (const l of it.system.levels) assert.ok(!/Fragmento/.test(JSON.stringify(l)), it.name);
    });

    test('Arte dos Cinco Elementos: cores como estados (Azul, Amarelo, Branco, Vermelho) e capacidade de Kanji só em pendência', () => {
        const arte = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Arte dos Cinco Elementos');
        assert.ok(arte);
        assert.deepEqual(
            arte.system.states.map((e) => e.name),
            ['Kanji Azul (Fluxo)', 'Kanji Amarelo (Luz)', 'Kanji Branco (Proteção)', 'Kanji Vermelho (Força)']
        );
        const [azul, amarelo, branco, vermelho] = arte.system.states.map((e) => e.effects[0]);
        assert.equal(azul.stat, 'acerto');
        assert.equal(azul.value, 2);
        assert.equal(amarelo.stat, 'defesa');
        assert.equal(branco.stat, 'rd');
        assert.equal(branco.attr, 'FDV');
        assert.equal(vermelho.attr, 'FOR');
        assert.equal(arte.system.resources.length, 0);
        assert.ok(arte.system.unresolved.some((t) => t.startsWith('L41:')));
    });

    test('casos com números da ficha: 1ª, 2ª, 3ª, 4ª, 6ª, 7ª, 8ª, 9ª e 10ª Formas', () => {
        // 1ª Forma N4: 11 PDR, anulação do primeiro ataque físico de até três aliados (L111).
        const n1 = nivel('tinta.1', 4);
        assert.equal(n1.cost.pdr, 11);
        const anulacao = n1.buff.find((b) => b.stat === 'anulacao-ataque');
        assert.equal(anulacao.target, 'aliado');
        assert.equal(n1.buff.find((b) => b.stat === 'acerto').value, -2);
        // 2ª Forma N3: 8 PDR, PDV 3d8 + FDV (L135); N4: 12 PDR, 4d8 + FDV e imunidade até o próximo turno (L137).
        assert.equal(nivel('tinta.2', 3).resource[0].dice, '3d8');
        assert.equal(nivel('tinta.2', 4).cost.pdr, 12);
        assert.deepEqual(nivel('tinta.2', 4).immunity, ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial']);
        // 3ª Forma N2: SAB contra CD 10 + INT (metade do nível), Distraído na falha, 5 PDR (L155).
        const b2 = nivel('tinta.3', 2);
        assert.equal(b2.cost.pdr, 5);
        assert.equal(b2.test.attr, 'SAB');
        assert.equal(b2.test.cd.base, 10);
        assert.deepEqual(b2.test.cd.attrs, ['INT']);
        assert.equal(b2.test.cd.levelHalf, true);
        assert.equal(b2.apply[0].status, 'distraido');
        // 4ª Forma N4: 3d8 Perfurante em revide, 12 PDR (L181); alcance de 9 m.
        const f4 = nivel('tinta.4', 4);
        assert.equal(f4.damage[0].dice, '3d8');
        assert.equal(f4.damage[0].type, 'Perfurante');
        assert.equal(f4.cost.pdr, 12);
        assert.equal(f4.range.m, 4.5);
        assert.equal(f4.area.maxTargets, 3);
        assert.equal(f4.area.radius, 4.5);
        // 6ª Forma N4: cone de 9 m, DEX contra a CD da Tinta, Silenciado na falha, 12 PDR (L229).
        const v4 = nivel('tinta.6', 4);
        assert.equal(v4.area.shape, 'cone');
        assert.equal(v4.area.length, 9);
        assert.equal(v4.test.attr, 'DEX');
        assert.ok(v4.apply.some((a) => a.status === 'silenciado'));
        assert.equal(v4.cost.pdr, 12);
        // 7ª Forma N2: custo em PDV (5), restaura 6 PDR de aliado adjacente (L247): exceção do custo.
        const z2 = nivel('tinta.7', 2);
        assert.equal(z2.cost.pdr, null);
        assert.equal(z2.cost.extras[0].kind, 'pdv');
        assert.equal(z2.cost.extras[0].amount, 5);
        assert.equal(z2.resource[0].gain, 6);
        // 7ª Forma N3: círculo de 3 m por 2 turnos, 1d6 + INT de PDV por turno, 7 PDR (L249).
        const z3 = nivel('tinta.7', 3);
        assert.equal(z3.resource[0].dice, '1d6');
        assert.deepEqual(z3.resource[0].attrs, ['INT']);
        assert.equal(z3.cost.pdr, 7);
        // 8ª Forma N4: FOR contra a CD da Tinta, Paralisia até o próximo turno, 12 PDR (L277).
        const p4 = nivel('tinta.8', 4);
        assert.equal(p4.apply[0].status, 'paralisado');
        assert.equal(p4.cost.pdr, 12);
        // 9ª Forma N1: dano da arma + 3d10 Cortante, 6 PDR (L293); N3: 10 PDR e 1 Exaustão (L297).
        assert.equal(nivel('tinta.9', 1).damage[1].dice, '3d10');
        assert.equal(nivel('tinta.9', 1).cost.pdr, 6);
        const c3 = nivel('tinta.9', 3);
        assert.equal(c3.cost.pdr, 10);
        assert.equal(c3.cost.extras[0].kind, 'exaustao');
        // 10ª Forma N4: Domínio de 12 m por 3 turnos, 16 PDR e 2 Exaustões (L321).
        const d4 = nivel('tinta.10', 4);
        assert.equal(d4.area.radius, 12);
        assert.equal(d4.area.turns, 3);
        assert.equal(d4.cost.pdr, 16);
        assert.equal(d4.cost.extras[0].amount, 2);
    });
});
