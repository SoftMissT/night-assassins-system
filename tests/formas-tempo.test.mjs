/**
 * Respiração do Tempo: contrato do builder tipado (tools/lib/tipadas/tempo.mjs) contra a ficha.
 *
 * - Contagem: 12 Horas (não Formas: títulos "Nª Hora" da ficha), todas Itens de Forma; 2 passivas de regra
 *   (Contagem das 11 Horas e Regras Gerais). A 1ª e a 8ª Horas têm manobra Passiva na ficha (L25 e L195).
 * - Todo Item passa em validateSystem, o mesmo conferido por tools/build-formas-sources.mjs.
 * - Custo e dados seguem a regra do integrador (tests/formas-tipadas.test.mjs). O custo de 2 PDR da 4ª Hora vem de
 *   L93 ("Custo: 2 PDR"); o "+N PDR" de recuperação fica fora das citações.
 * - Tabelas literais de 4 níveis: 1ª Hora (Sonoro, custo 0), 2ª Hora (2d4/2d6/2d8/2d8 + atributo) e 5ª Hora (1d6 a 4d6
 *   devolvidos ao inimigo, só contra Kekkijutsu).
 * - Sentença de Cronos (12ª) exige o recurso horas-usadas com 11 Horas (L298) e nível 2 de Respiração.
 *
 * Pula quando plans/docs-sistema (fora do Git) não tem a ficha completa, como o restante da suíte de Formas.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as TEMPO from '../tools/lib/tipadas/tempo.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { DOCS_ROOT, sourceOpts } from './helpers/source-docs.mjs';

const FICHA = join(DOCS_ROOT, '03 - Respirações', TEMPO.FILE);
const ficha = () => readFileSync(FICHA, 'utf8');
const linhas = () => ficha().split(/\r?\n/);
let cache = null;
const built = () => (cache ??= buildTyped(TEMPO, ficha()));
const forms = () => built().items.filter((i) => i.type === 'form');
const passivas = () => built().items.filter((i) => i.type === 'breathing-passive');
const forma = (itemKey) => forms().find((i) => i.system.itemKey === itemKey).system;
const citadas = (source) => [...source.matchAll(/:L(\d+)/g)].map((m) => ({ n: Number(m[1]), raw: linhas()[Number(m[1]) - 1] ?? '' }));
function ultimoPdr(cited) {
    let last = null;
    for (const { raw } of [...cited].sort((a, b) => a.n - b.n)) {
        const custo = raw
            .replace(/recupera\w*[\s*]*\d+[\s*]*PDR\b/gi, '')
            .replace(/Custo de Manuten[^:\n]*:[\s*]*\d+\s*PDR[^.\n]*/gi, '')
            .replace(/\+\s*\d+\s*PDR por Contra-Impacto[^.\n]*/gi, '');
        for (const m of custo.matchAll(/(\d+)\s*PDR\b/g)) last = Number(m[1]);
    }
    return last;
}
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;
const dadosDasLinhas = (cited) => [...new Set(cited.flatMap(({ raw }) => [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])))].sort();
/** Exceções declaradas de custo: tempo.4 (L102-L108) cita o "+N PDR" de recuperação da Respiração de Recuperação, que não é custo (o custo é L93); tempo.8 N3 e N4 citam o gasto opcional de 2 PDR (L203, L210, L217), sem custo fixo. */
const EXCECAO_CUSTO = new Map([['tempo.4', [1, 2, 3, 4]], ['tempo.8', [3, 4]]]);
/** Sem exceção de dados nesta Respiração: todo dado citado está tipado (o 1d4 do PDV está em resource). */
const EXCECAO_DADOS = new Map();
const dadosTipados = (l) => [...new Set([...l.damage.map((d) => d.dice), ...l.apply.map((a) => a.dice), ...l.resource.map((r) => r.dice), ...l.buff.map((b) => b.dice)].filter(Boolean))].sort();

describe('Respiração do Tempo: contrato tipado', sourceOpts({}), () => {
    test('contagem de Horas e passivas bate com a ficha', () => {
        const titulos = [...ficha().matchAll(/^## (\d+)ª Hora/gm)].map((m) => Number(m[1]));
        assert.deepEqual(titulos, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
        assert.equal(forms().length, titulos.length);
        assert.equal(passivas().length, 2);
    });

    test('1ª e 8ª Horas são de manobra Passiva; as demais não', () => {
        for (const k of ['tempo.1', 'tempo.8']) assert.ok(forma(k).maneuver.keys.includes('passiva'), k);
        assert.ok(!forma('tempo.2').maneuver.keys.includes('passiva'));
    });

    test('todo Item passa em validateSystem', () => {
        for (const it of built().items) assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
    });

    test('todo nível tem source; custo e dados batem com as linhas citadas (regra do integrador)', () => {
        for (const it of forms()) {
            for (const l of it.system.levels) {
                assert.ok(l.source, `${it.name} nível ${l.level} sem source`);
                if (l.gap === 'intencional') continue;
                const cited = citadas(l.source);
                if (!(EXCECAO_CUSTO.get(it.system.itemKey) ?? []).includes(l.level))
                    assert.equal(l.cost.pdr, ultimoPdr(cited), `${it.name} N${l.level}: custo`);
                if (!(EXCECAO_DADOS.get(it.system.itemKey) ?? []).includes(l.level))
                    assert.deepEqual(dadosTipados(l), dadosDasLinhas(cited), `${it.name} N${l.level}: dados`);
            }
        }
    });

    test('1ª Hora (Tik Tak): custo 0 e dano Sonoro 1d4/2d4/3d4/4d4 no 4º acerto (ficha L29-L35)', () => {
        const t = forma('tempo.1');
        assert.deepEqual(t.levels.map((l) => l.cost.pdr), [0, 0, 0, 0]);
        assert.deepEqual(t.levels.map((l) => l.damage[0].dice), ['1d4', '2d4', '3d4', '4d4']);
        assert.ok(t.levels.every((l) => l.damage[0].type === 'Sonoro'));
        assert.ok(hasNorm(linhas()[28], '+1d4 Sonoro'));
    });

    test('2ª Hora (Estação do Limbo): PDR 3/4/5/6 e dois ataques de 2d4/2d6/2d8/2d8 + atributo (ficha L54-L60)', () => {
        const h = forma('tempo.2');
        assert.deepEqual(h.levels.map((l) => l.cost.pdr), [3, 4, 5, 6]);
        assert.deepEqual(h.levels.map((l) => l.damage[0].dice), ['2d4', '2d6', '2d8', '2d8']);
        assert.ok(hasNorm(linhas()[53], 'Dois ataques de 2d4 + atributo'));
    });

    test('5ª Hora (Efeito Borboleta): PDR 4/4/5/6 e devolução 1d6/2d6/3d6/4d6 ao inimigo, só contra Kekkijutsu (ficha L128-L134, L124)', () => {
        const b = forma('tempo.5');
        assert.deepEqual(b.levels.map((l) => l.cost.pdr), [4, 4, 5, 6]);
        assert.deepEqual(b.levels.map((l) => l.damage[0].dice), ['1d6', '2d6', '3d6', '4d6']);
        assert.ok(b.levels.every((l) => l.damage[0].scope === 'alvo'), 'a energia volta ao conjurador (o inimigo), não ao praticante');
        assert.ok(hasNorm(linhas()[127], 'Retorna 1d6 de dano'));
    });

    test('Sentença de Cronos exige 11 Horas no combate e nível 2 de Respiração', () => {
        const cronos = forma('tempo.12');
        assert.equal(cronos.levels[0].gap, 'intencional');
        for (const nivel of cronos.levels.slice(1)) {
            assert.ok(nivel.requires.some((r) => r.kind === 'recurso-minimo' && r.value === 'horas-usadas:11'));
            assert.ok(nivel.requires.some((r) => r.kind === 'nivel-respiracao' && r.value === '2'));
        }
    });

    test('4ª Hora: custo fixo de 2 PDR e recuperação de PDV (1d4, em pendência) e PDR por nível', () => {
        const recupera = forma('tempo.4');
        assert.deepEqual(recupera.levels.map((l) => l.cost.pdr), [2, 2, 2, 2]);
        assert.ok(recupera.levels[0].resource.some((r) => r.name === 'PDV'));
        assert.ok(recupera.levels.every((l) => l.resource.find((r) => r.name === 'PDV').dice === '1d4'));
    });

    test('7ª Hora: não cita a linha em branco L172 no source', () => {
        const atrasado = forma('tempo.7');
        assert.ok(atrasado.levels.every((l) => !citadas(l.source).some((c) => c.n === 172)));
    });
});
