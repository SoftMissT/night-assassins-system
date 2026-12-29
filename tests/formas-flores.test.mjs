/**
 * Contrato da Respiração das Flores (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/flores.mjs) passa no
 * schema, tem a contagem de Formas (com variações) e passivas da fonte, e custo, dados, lacunas e cobertura batem com as
 * linhas citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Decisões que o teste respeita: a 1ª Forma tem três variações (Tipos) e a 4ª tem quatro, cada uma com groupKey; o custo
 * das sementes é por semente (cost.pdr nulo, pendência); Estilo Final e Pétalas Caindo são técnicas de 4 níveis (form-combo, steps vazio).
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/flores.mjs';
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

/** Dado 1d6 do Nível 1 (L92) citado pela manutenção do Sangramento de 1d4 nos Níveis 2 e 3: exceção nominal. */
const DADOS_EXCECAO = new Map([
    ['flores.1.2 N2', { tipados: ['1d4', '2d6'], motivo: '1d6 de L92 (Nível 1) citado pela manutenção do Sangramento; o nível tem 2d6' }],
    ['flores.1.2 N3', { tipados: ['1d4', '3d6'], motivo: '1d6 de L92 (Nível 1) citado pela manutenção do Sangramento; o nível tem 3d6' }],
]);
const item = (itemKey) => FORMS.find((i) => i.system.itemKey === itemKey).system;
const nivel = (itemKey, n) => item(itemKey).levels[n - 1];

describe('Flores: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'flores');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'flores').file);
    });

    test('contagem: Formas 1 a 7 (1ª com 3 variações, 2ª com 2, 4ª com 4); passivas: Dança e Regras Gerais; técnicas: Pétalas Caindo e Estilo Final', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulosForma, [1, 2, 3, 4, 5, 6, 7]);
        const porOrdem = {};
        for (const f of FORMS) porOrdem[f.system.order] = (porOrdem[f.system.order] ?? 0) + 1;
        assert.deepEqual(porOrdem, { 1: 3, 2: 2, 3: 1, 4: 4, 5: 1, 6: 1, 7: 1 });
        const titulosPassiva = [...TEXT.matchAll(/^(?:## Passiva Especial - |### Pétalas Caindo|## Estilo Final - |## Regras Gerais)/gm)];
        const combos = BUILT.items.filter((i) => i.type === 'form-combo');
        assert.equal(PASSIVES.length + combos.length, titulosPassiva.length);
        assert.equal(combos.length, 2);
    });

    test('variações: 1ª Forma com groupKey flores.1 e 4ª com flores.4; cada variação tem variantLabel', () => {
        assert.deepEqual(
            FORMS.filter((i) => i.system.order === 1).map((i) => [i.system.groupKey, i.system.variantLabel]),
            [
                ['flores.1', 'Cipó Florido'],
                ['flores.1', 'Espinhos Sufocantes'],
                ['flores.1', 'Girassol Atordoante'],
            ]
        );
        assert.deepEqual(
            FORMS.filter((i) => i.system.order === 4).map((i) => i.system.variantLabel),
            ['Corpo a Corpo - 1ª Variação', 'Corpo a Corpo - 2ª Variação', 'À Distância - 1ª Variação', 'À Distância - 2ª Variação']
        );
        assert.deepEqual(
            FORMS.filter((i) => i.system.order === 2).map((i) => i.system.variantLabel),
            ['Padrão', 'Variação de Reação']
        );
        for (const i of FORMS.filter((x) => x.system.order === 4 || x.system.order === 6)) assert.equal(i.system.levelsShared, true);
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

    test('custo: cost.pdr é a última menção "N PDR" das linhas citadas; sementes (1ª Forma) pagam 1 PDR por semente (N PDR no nível N, L72)', () => {
        for (const it of FORMS) {
            if (it.system.niveisSaoQuantidade) continue;
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, lastPdrMention(refsOf(l.source)), `${it.system.itemKey} N${l.level} (${l.source})`);
            }
        }
        for (const id of ['flores.1.1', 'flores.1.2', 'flores.1.3']) {
            const sys = item(id);
            assert.equal(sys.niveisSaoQuantidade, true, `${id}: nível é quantidade de sementes`);
            for (const l of sys.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, l.level, `${id} N${l.level}: ${l.level} semente(s) = ${l.level} PDR (L72)`);
            }
        }
    });

    test('dados: os NdM das linhas citadas batem, nos dois sentidos, com os dados tipados do nível', () => {
        for (const it of FORMS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                const chave = `${it.system.itemKey} N${l.level}`;
                if (DADOS_EXCECAO.has(chave)) {
                    assert.deepEqual(diceTyped(l), DADOS_EXCECAO.get(chave).tipados, chave);
                    assert.ok(diceInLines(refsOf(l.source)).length > diceTyped(l).length, `${chave}: a exceção precisa existir`);
                    continue;
                }
                assert.deepEqual(
                    diceTyped(l),
                    diceInLines(refsOf(l.source)),
                    `${it.system.itemKey} N${l.level}: dados tipados x ficha`
                );
            }
        }
    });

    test('lacuna: só os níveis que a ficha diz "Não é possível utilizar" (5ª Forma, Níveis 1 e 2)', () => {
        const ficha = [...LINES.entries()]
            .filter(([, raw]) => /Não é possível utilizar/.test(raw))
            .map(([i]) => i + 1);
        assert.deepEqual(ficha, [214, 216]);
        const gaps = FORMS.flatMap((i) =>
            i.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${i.system.itemKey} N${l.level}`)
        );
        assert.deepEqual(gaps, ['flores.5 N1', 'flores.5 N2']);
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

    test('Dança das Mil Pétalas: recurso Pétalas Rubras com teto 6, limite de 2 por rodada e patamares 2, 4 e 6', () => {
        const danca = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Dança das Mil Pétalas');
        assert.ok(danca);
        const petalas = danca.system.resources.find((r) => r.name === 'Pétalas Rubras');
        assert.equal(petalas.cap, 6);
        assert.equal(petalas.clearsAt, 'combate');
        assert.deepEqual(
            petalas.tiers.map((t) => t.at),
            [2, 4, 6]
        );
        assert.equal(danca.system.limits.perRound, 2);
        assert.equal(petalas.tiers[2].damage[0].dice, '1d6');
    });

    test('Estilo Final e Pétalas Caindo: técnicas de 4 níveis (form-combo), com uma ativação por combate e custo tipado', () => {
        const combos = BUILT.items.filter((i) => i.type === 'form-combo');
        const estilo = combos.find((c) => c.system.name === 'Olhos de Lírios Escarlates Equinociais');
        const caindo = combos.find((c) => c.system.name === 'Pétalas Caindo');
        assert.ok(estilo && caindo);
        assert.equal(estilo.system.limits.perCombat, 1);
        assert.equal(caindo.system.limits.perCombat, 1);
        assert.equal(estilo.system.levels.length, 4);
        assert.equal(estilo.system.levels[0].cost.pdr, 4);
        assert.equal(estilo.system.levels[0].buff.find((b) => b.stat === 'deslocamento').value, 3);
        assert.equal(caindo.system.levels[0].cost.extras[0].amount, 3);
        assert.equal(caindo.system.levels[0].damage[0].dice, '2d6');
        assert.deepEqual(estilo.system.steps, []);
    });

    test('casos com números da ficha: sementes, Espírito Divino, Farpas, Manto, Peônias, Pêssego e Fluxo', () => {
        // 1ª Forma, Cipó N4: −2 em Esquiva e Acerto (L80-L82), Restrição e Desequilibrado com FOR CD 12 + CAR (L84-L86).
        const cipo4 = nivel('flores.1.1', 4);
        assert.equal(cipo4.test.attr, 'FOR');
        assert.equal(cipo4.test.cd.base, 12);
        assert.deepEqual(cipo4.test.cd.attrs, ['CAR']);
        assert.deepEqual(
            cipo4.apply.map((a) => a.status),
            ['restricao', 'desequilibrado']
        );
        // 1ª Forma, Espinhos N4: 3d6 Perfurante e Sangramento 2d4 por 2 turnos (L98); VIT CD 12 + SAB, regeneração suprimida.
        const espinhos4 = nivel('flores.1.2', 4);
        assert.equal(espinhos4.damage[0].dice, '3d6');
        assert.equal(espinhos4.apply[0].dice, '2d4');
        assert.equal(espinhos4.apply[0].duration.turns, 2);
        assert.equal(espinhos4.apply[1].status, 'regeneracao_suprimida');
        // 1ª Forma, Girassol N4: VIT CD 12 + FDV; Atordoamento na falha, Desorientado no sucesso (L112).
        const girassol4 = nivel('flores.1.3', 4);
        assert.deepEqual(girassol4.test.cd.attrs, ['FDV']);
        assert.deepEqual(
            girassol4.apply.map((a) => [a.status, a.condition]),
            [
                ['atordoado', 'falha-no-teste'],
                ['desorientado', 'sucesso-no-teste'],
            ]
        );
        // 2ª Forma N3: −3 em Acerto e Defesa +4 (L140), 2 PDR.
        const espirito3 = nivel('flores.2.1', 3);
        assert.equal(espirito3.cost.pdr, 2);
        assert.equal(espirito3.buff.find((b) => b.stat === 'acerto').value, -3);
        assert.equal(espirito3.buff.find((b) => b.stat === 'bloqueio').value, 4);
        // 3ª Forma N4: 4d4 Perfurante ao próximo Ataque Padrão, alcance de 6 m (L166-L168), 1 PDR.
        const farpas4 = nivel('flores.3', 4);
        assert.equal(farpas4.damage[0].dice, '4d4');
        assert.equal(farpas4.damage[0].scope, 'proximo-ataque');
        assert.equal(farpas4.range.m, 6);
        assert.equal(farpas4.cost.pdr, 1);
        // 4ª Forma, 2ª variação do Corpo a Corpo: FOR CD 8 + DEX + SAB; Derrubado na falha (L192), 2 PDR.
        const manto2 = item('flores.4.2').levels[0];
        assert.equal(manto2.cost.pdr, 2);
        assert.deepEqual(manto2.test.cd.attrs, ['DEX', 'SAB']);
        assert.equal(manto2.apply[0].status, 'derrubado');
        // 4ª Forma, 1ª variação À Distância: ESQUIVA CD 10 + DEX + SAB; 1d6 Concussão na falha (L198), 1 PDR.
        const manto3 = item('flores.4.3').levels[0];
        assert.equal(manto3.test.attr, 'ESQUIVA');
        assert.equal(manto3.test.cd.base, 10);
        assert.equal(manto3.damage[0].dice, '1d6');
        assert.equal(manto3.damage[0].type, 'Concussão');
        assert.equal(manto3.cost.pdr, 1);
        // 5ª Forma N4: 9 ataques com Vantagem nos 5 últimos (L220), 9 PDR; N1 e N2 são lacunas.
        const peonias = item('flores.5');
        assert.equal(peonias.levels[0].gap, 'intencional');
        assert.equal(peonias.levels[1].gap, 'intencional');
        assert.equal(peonias.levels[3].attack.count, 9);
        assert.equal(peonias.levels[3].cost.pdr, 9);
        // 6ª Forma: contra-ataque com a arma por 1 PDR; quatro níveis iguais.
        const pessego = item('flores.6');
        assert.equal(pessego.levels.length, 4);
        assert.equal(pessego.levels[3].cost.pdr, 1);
        assert.equal(pessego.levels[0].damage[0].scope, 'contra-ataque');
        // 7ª Forma N4: 2d8 Cortante e dano da arma, 5 PDR, Desequilibrado no acerto (L266-L270).
        const fluxo4 = nivel('flores.7', 4);
        assert.equal(fluxo4.damage[1].dice, '2d8');
        assert.equal(fluxo4.cost.pdr, 5);
        assert.equal(fluxo4.apply[0].status, 'desequilibrado');
    });
});
