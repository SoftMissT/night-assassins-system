/**
 * Contrato da Respiração do Amor (lote 6) contra a ficha: a transcrição tipada (tools/lib/tipadas/amor.mjs) passa no
 * schema, tem a mesma contagem de Formas e passivas da fonte, e custo, dados, lacunas e cobertura batem com as linhas
 * citadas. As regras de conferência são reescritas aqui (não importadas do gerador), como em formas-tipadas.test.mjs.
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente ou incompleta, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as SPEC from '../tools/lib/tipadas/amor.mjs';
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

/** Dado de L256 citado por manutenção no Nível 4 (Sangramento de 1d4 do Nível 3): exceção nominal. */
const DADOS_EXCECAO = new Map([
    ['amor.8 N4', { tipados: ['1d4', '5d8'], motivo: '4d8 de L256 (Nível 3) citado pela manutenção do Sangramento; o nível tem 5d8' }],
]);
const nivel = (itemKey, n) => FORMS.find((i) => i.system.itemKey === itemKey).system.levels[n - 1];

describe('Amor: transcrição tipada contra a ficha (lote 6)', sourceOpts(), () => {
    test('arquivo do Item bate com BATCH_ALL (a chave e a ficha de origem)', () => {
        assert.equal(SPEC.KEY, 'amor');
        assert.equal(SPEC.FILE, BATCH_ALL.find((b) => b.key === 'amor').file);
    });

    test('contagem: 8 Formas e 2 passivas (Devoção Absoluta e Regras Gerais), iguais aos títulos da fonte', () => {
        const titulosForma = [...TEXT.matchAll(/^## (\d+)º Estilo/gm)].map((m) => Number(m[1]));
        const titulosPassiva = [...TEXT.matchAll(/^## (Passiva Especial|Regras Gerais)/gm)];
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

    test('lacuna: só os níveis que a ficha diz "Não é possível utilizar"', () => {
        const ficha = [...LINES.entries()]
            .filter(([, raw]) => /Não é possível utilizar/.test(raw))
            .map(([i]) => i + 1);
        assert.deepEqual(ficha, [164, 228, 252, 254]);
        const gaps = FORMS.flatMap((i) =>
            i.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${i.system.itemKey} N${l.level}`)
        );
        assert.deepEqual(gaps, ['amor.5 N1', 'amor.7 N1', 'amor.8 N1', 'amor.8 N2']);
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

    test('Devoção Absoluta: recurso Fervor com teto 6, limite de 2 por rodada e patamares 2, 4 e 6', () => {
        const dev = PASSIVES.find((p) => p.system.name === 'Passiva Especial - Devoção Absoluta');
        assert.ok(dev);
        const fervor = dev.system.resources.find((r) => r.name === 'Fervor');
        assert.equal(fervor.cap, 6);
        assert.equal(fervor.clearsAt, 'combate');
        assert.deepEqual(
            fervor.tiers.map((t) => t.at),
            [2, 4, 6]
        );
        assert.equal(dev.system.limits.perRound, 2);
        assert.equal(fervor.spends[0].dice, '1d6');
    });

    test('casos com números da ficha: 1ª, 2ª, 3ª, 4ª, 5ª, 7ª e 8ª Formas', () => {
        // 1º Estilo N3: 1 PDR a mais que o Nível 2 (L72): 2 ataques extras e +1 em Acerto.
        const a3 = nivel('amor.1', 3);
        assert.equal(a3.cost.pdr, 4);
        assert.equal(a3.attack.extraAttacks, 2);
        assert.equal(a3.attack.bonus, 1);
        // 2º Estilo N2: alcance de 3 m (L94), Desequilibrado por teste de DEX CD 10 + DEX (falha); não é golpe.
        const b2 = nivel('amor.2', 2);
        assert.equal(b2.range.m, 3);
        assert.equal(b2.test.attr, 'DEX');
        assert.equal(b2.test.cd.base, 10);
        assert.equal(b2.apply[0].status, 'desequilibrado');
        // 3º Estilo N3: 4d6 + DEX (L118), VIT CD 10 + CAR, Desorientado na falha.
        const c3 = nivel('amor.3', 3);
        assert.equal(c3.damage[0].dice, '4d6');
        assert.equal(c3.test.attr, 'VIT');
        assert.deepEqual(c3.test.cd.attrs, ['CAR']);
        assert.equal(c3.apply[0].status, 'desorientado');
        // 4º Estilo N4: aliado +2 em Acerto e +2 de dano; praticante +1 em Acerto; 5 PDR (L146).
        const d4 = nivel('amor.4', 4);
        assert.equal(d4.cost.pdr, 5);
        assert.equal(d4.buff.find((b) => b.stat === 'dano-final').value, 2);
        assert.equal(d4.limits.perCombat, 1);
        // 5º Estilo N2–N4: dano-proximo-ataque com scope 'proximo-ataque' (L166-L170); N4 4d8 + CAR com teto +4 em pendência.
        for (const n of [2, 3, 4]) {
            const e = nivel('amor.5', n);
            assert.equal(e.mechanic, 'dano-proximo-ataque');
            assert.equal(e.damage[0].scope, 'proximo-ataque');
        }
        const e4 = nivel('amor.5', 4);
        assert.equal(e4.cost.pdr, 6);
        assert.equal(e4.damage[0].dice, '4d8');
        assert.deepEqual(e4.damage[0].attrs, ['CAR']);
        assert.ok(e4.unresolved.some((u) => u.includes('L170') && u.includes('+4')));
        assert.equal(e4.resource.length, 0);
        // 7º Estilo N4: 5d6 + DEX (L234), 7 PDR, teste de FOR CD 10 + CAR com Desequilibrado na falha.
        const g4 = nivel('amor.7', 4);
        assert.equal(g4.cost.pdr, 7);
        assert.equal(g4.test.attr, 'FOR');
        assert.equal(g4.apply[0].status, 'desequilibrado');
        // 8º Estilo N3: exige 6 Fervor (L248), consome os 6 (L270), 4d8 + DEX, Sangramento 1d4 por 2 turnos na falha.
        const h3 = nivel('amor.8', 3);
        assert.equal(h3.cost.pdr, 7);
        assert.equal(h3.requires[0].kind, 'recurso-minimo');
        assert.equal(h3.cost.extras[0].amount, 6);
        assert.equal(h3.cost.extras[0].all, true);
        assert.equal(h3.apply[0].status, 'sangramento');
        assert.equal(h3.apply[0].dice, '1d4');
        assert.equal(h3.limits.perCombat, 1);
        // 8º Estilo N4: 5d8 + DEX, mantém Sangramento 1d4 por 2 turnos do N3 (L256-L258) e acrescenta Desequilibrado.
        const h4 = nivel('amor.8', 4);
        assert.equal(h4.cost.pdr, 8);
        assert.equal(h4.damage[0].dice, '5d8');
        const sang4 = h4.apply.find((a) => a.status === 'sangramento');
        assert.ok(sang4, 'amor.8 N4 deve herdar Sangramento 1d4 do N3');
        assert.equal(sang4.dice, '1d4');
        assert.equal(sang4.perTurn, true);
        assert.equal(sang4.duration.turns, 2);
        assert.ok(h4.apply.some((a) => a.status === 'desequilibrado'));
    });
});
