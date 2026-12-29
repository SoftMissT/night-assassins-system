/**
 * Contrato da Respiração da Cerejeira (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/cerejeira.mjs)
 * passa no schema, tem a mesma contagem de Formas e passivas da fonte, e custo, dados, lacunas e cobertura batem com as
 * linhas citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Exceção nominal: cerejeira.3 N1-N4 ("2 PDR para ativar + 1 PDR por turno"). A regra da última menção "N PDR" daria 1
 * (o custo por turno), mas o custo de ativação é 2, 2, 3 e 3; o custo por turno vai para `upkeep`.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/cerejeira.mjs';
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

/** Custo de ativação que a regra da última menção não dá: "2 PDR para ativar + 1 PDR por turno". */
const CUSTO_ATIVACAO = new Map([
    ['cerejeira.3 N1', 2],
    ['cerejeira.3 N2', 2],
    ['cerejeira.3 N3', 3],
    ['cerejeira.3 N4', 3],
]);

const nivel = (itemKey, n) => FORMS.find((i) => i.system.itemKey === itemKey).system.levels[n - 1];

describe('Cerejeira: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'cerejeira');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'cerejeira').file);
    });

    test('contagem: Formas 1, 2, 3, 4, 5 e 7; o 6º Estilo é passiva (Tipo de Manobra Passiva); mais o Enfeite de Cabelo', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulosForma, [1, 2, 3, 4, 5, 6, 7]);
        const secao6 = TEXT.slice(TEXT.indexOf('## 6º Estilo'), TEXT.indexOf('## 7º Estilo'));
        assert.match(secao6, /Tipo de Manobra:\*\* Passiva/);
        assert.deepEqual(
            [...new Set(FORMS.map((i) => i.system.order))],
            titulosForma.filter((n) => n !== 6)
        );
        assert.deepEqual(
            FORMS.filter((i) => i.system.order === 1).map((i) => i.system.variantLabel),
            ['Círculo de Rosas', 'Prisão de Rosas']
        );
        const titulosPassiva = [...TEXT.matchAll(/^#{2,3} (Enfeite de Cabelo|6º Estilo)/gm)];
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

    test('custo: cost.pdr é a última menção "N PDR" das linhas citadas, salvo a exceção de ativação da 3ª Forma', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const chave = `${it.system.itemKey} N${l.level}`;
                const esperado = CUSTO_ATIVACAO.has(chave) ? CUSTO_ATIVACAO.get(chave) : lastPdrMention(refsOf(l.source));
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
        const ficha = [...LINES.entries()]
            .filter(([, raw]) => /Não é possível utilizar/.test(raw))
            .map(([i]) => i + 1);
        assert.deepEqual(ficha, [216]);
        const gaps = FORMS.flatMap((i) =>
            i.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${i.system.itemKey} N${l.level}`)
        );
        assert.deepEqual(gaps, ['cerejeira.7 N1']);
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

    test('Renovação Total!: passiva com 5 patamares (20, 40, 60, 80 e 100 m) que substituem os anteriores', () => {
        const ren = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Renovação Total!');
        assert.ok(ren);
        const distancia = ren.system.resources.find((r) => r.name === 'Distância percorrida');
        assert.deepEqual(
            distancia.tiers.map((t) => t.at),
            [20, 40, 60, 80, 100]
        );
        for (const t of distancia.tiers) for (const b of t.buff) assert.equal(b.stacking, 'substitui');
        assert.equal(distancia.clearsAt, 'combate');
        assert.equal(ren.system.source, `${SPEC.FILE}:L170;L172;L174;L176;L178;L180;L182;L184;L186;L188;L190;L192;L194;L196;L198;L200;L202`);
    });

    test('casos com números da ficha: 1ª, 2ª, 3ª, 4ª, 5ª e 7ª Formas', () => {
        // 1º Estilo N2: aliado recupera 2 PDR por turno e inimigo perde 2 (L46); custo 2.
        const c2 = nivel('cerejeira.1.1', 2);
        assert.equal(c2.cost.pdr, 2);
        assert.equal(c2.resource[0].target, 'aliado');
        assert.equal(c2.resource[0].gain, 2);
        const p2 = nivel('cerejeira.1.2', 2);
        assert.equal(p2.resource[0].target, 'inimigo');
        assert.equal(p2.resource[0].spend, 2);
        // 3º Estilo N4: 2d6 Perfurante + 2d4 Cortante, alcance de 10 m (L94); 3 PDR de ativação e 1 PDR por turno.
        const p4 = nivel('cerejeira.3', 4);
        assert.equal(p4.cost.pdr, 3);
        assert.equal(p4.cost.upkeep.amount, 1);
        assert.equal(p4.cost.upkeep.per, 'turno');
        assert.equal(p4.range.m, 10);
        assert.deepEqual(
            p4.damage.map((d) => [d.dice, d.type]),
            [
                ['2d6', 'Perfurante'],
                ['2d4', 'Cortante'],
            ]
        );
        // 4º Estilo N3: CD 15 com 4d6 de Concussão (L130), 6 PDR; Supressão por comparação de atributos (pendência).
        const m3 = nivel('cerejeira.4', 3);
        assert.equal(m3.cost.pdr, 6);
        assert.equal(m3.test.cd.base, 15);
        assert.equal(m3.test.onFail, 'dano-e-status');
        assert.equal(m3.apply[0].status, 'supressao_kekkijutsu');
        // 5º Estilo N4: 4d4 no contra-ataque, 2 PDR, requisito de alcance da arma (L158).
        const b4 = nivel('cerejeira.5', 4);
        assert.equal(b4.cost.pdr, 2);
        assert.equal(b4.attack.roll, 'acerto');
        assert.equal(b4.damage.find((d) => d.dice === '4d4').scope, 'contra-ataque');
        assert.equal(b4.damage.find((d) => d.type === 'da-arma').scope, 'contra-ataque');
        assert.equal(b4.requires[0].kind, 'aliado-proximo');
        // 7º Estilo N3: 2d6 PDV e 1d6 PDR, alcance de 9 m, 3 PDR (L220); N1 é lacuna.
        const n3 = nivel('cerejeira.7', 3);
        assert.equal(n3.cost.pdr, 3);
        assert.equal(n3.range.m, 9);
        assert.equal(n3.resource.find((r) => r.name === 'PDV').dice, '2d6');
        assert.equal(n3.resource.find((r) => r.name === 'PDR').dice, '1d6');
        assert.equal(nivel('cerejeira.7', 1).gap, 'intencional');
    });
});
