/**
 * Respiração do Dragão (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 9 Formas ("N ª Forma") e 4 passivas/estados (Marca do Dragão, Aura de Smaug, Ilusão de Voo, Regras Gerais).
 * - Custo e dados: o PDR e os NdM fixos de cada nível batem com as linhas citadas. Exceções declaradas, fora da comparação:
 *   dado por unidade ("1d4 de Dano … por Marca consumida", "+1d8 para cada 2 Marcas") e teto ("máximo de +2d8").
 *   Marca não está em PER_UNITS, então esses dados ficam em pendência.
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Não é possível utilizar".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as DRAGAO from '../tools/lib/tipadas/dragao.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { norm } from './helpers/norm.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    DRAGAO.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${DRAGAO.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(DRAGAO, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const passives = built.items.filter((i) => i.type === 'breathing-passive');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração do Dragão.md:L88; …"). */
function citadas(level) {
    return [...level.source.matchAll(/:L(\d+)/g)].map((m) => ({
        n: Number(m[1]),
        raw: lines[Number(m[1]) - 1] ?? '',
    }));
}

/** Última menção "N PDR" das linhas citadas, em ordem de documento. "Recupera N PDR" é efeito, não custo. */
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

/** Teto de dano escrito como limite ("limitado a 4d6", "máximo de +2d8"): não é dado a rolar. */
const TETO_DE_DADOS = /\b(?:limit(?:ad[oa]s?\s+a|e)|máximo de)\s+\+?\d+d\d+\b[^.\n;]*/gi;

/** NdM que aparecem nas linhas citadas. */
function dadosNaFicha(cited) {
    return [
        ...new Set(
            cited.flatMap(({ raw }) =>
                [...raw.replace(TETO_DE_DADOS, '').matchAll(/\b\d+d\d+\b/g)].map((m) => m[0])
            )
        ),
    ].sort();
}

/** NdM tipados do nível: dano, status, buff e recurso. */
function dadosTipados(level) {
    return [
        ...new Set(
            [
                ...level.damage.map((d) => d.dice),
                ...level.apply.map((a) => a.dice),
                ...level.buff.map((b) => b.dice),
                ...level.resource.map((r) => r.dice),
            ].filter(Boolean)
        ),
    ].sort();
}

describe('Dragão: contrato do builder', { skip: SKIP }, () => {
    test('todo Item passa em validateSystem', () => {
        for (const it of built.items) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
        }
    });

    test('todo nível sem lacuna tem mecânica do enum e payload mínimo', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
                assert.deepEqual(mechanicProblems(l), [], `${it.name} N${l.level}`);
            }
        }
    });

    test('todo nível traz source (arquivo:Lnn), inclusive as lacunas', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                assert.match(l.source, /Respiração do Dragão\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Marca do Dragão: recurso com teto de 6 por alvo, limpo no fim do combate', () => {
        const marca = passives.find((p) => p.name.endsWith('Marca do Dragão'));
        assert.ok(marca, 'passiva Marca do Dragão');
        assert.equal(marca.system.resources[0].cap, 6);
        assert.equal(marca.system.resources[0].clearsAt, 'combate');
    });
});

describe('Dragão: contagem frente à ficha', { skip: SKIP }, () => {
    test('9 Formas ("N ª Forma") e 4 passivas/estados (Marca, Aura, Ilusão, Regras Gerais)', () => {
        const titulos = lines.filter((l) => /^## \d+ª Forma/.test(l));
        assert.equal(titulos.length, 9);
        assert.equal(forms.length, titulos.length);
        const cabecalhos = lines.filter((l) => /^(### (Marca do Dragão|Aura de Smaug|Ilusão de Voo)|## Regras Gerais)/.test(l));
        assert.equal(cabecalhos.length, 4);
        assert.equal(passives.length, cabecalhos.length);
    });

    test('itemKey e ordem: dragao.1 a dragao.9, sem repetição', () => {
        assert.deepEqual(
            forms.map((i) => i.system.itemKey),
            Array.from({ length: 9 }, (_, i) => `dragao.${i + 1}`)
        );
    });

    test('lacunas só onde a ficha diz "Não é possível utilizar"', () => {
        const reais = forms.flatMap((it) => it.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${it.system.itemKey} N${l.level}`));
        assert.deepEqual(reais, ['dragao.7 N1', 'dragao.8 N1', 'dragao.8 N2', 'dragao.9 N1', 'dragao.9 N2']);
        for (const key of ['dragao.7 N1', 'dragao.8 N1', 'dragao.8 N2', 'dragao.9 N1', 'dragao.9 N2']) {
            const [itemKey, n] = key.split(' N');
            const cited = citadas(lvl(itemKey, Number(n)));
            assert.ok(norm(cited[0].raw).includes(norm('Não é possível utilizar')), key);
        }
    });
});

describe('Dragão: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
    test('cost.pdr de cada nível é a última menção "N PDR" das linhas citadas', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.equal(l.cost.pdr, ultimoPdr(citadas(l)), `${it.name} N${l.level} (${l.source})`);
            }
        }
    });

    test('NdM fixos das linhas citadas batem com os dados tipados do nível (nos dois sentidos)', () => {
        for (const it of forms) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.deepEqual(dadosTipados(l), dadosNaFicha(citadas(l)), `${it.name} N${l.level}`);
            }
        }
    });

    test('1ª Forma: consome até 3/4/5/6 Marcas, VIT CD 10 + FDV com metade; dano por Marca (perUnit marca) 1d4/1d4/1d6/1d6', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.1', n).cost.pdr), [2, 3, 4, 5]);
        // "consome até N Marcas do alvo": o executor só gasta recursos do próprio usuário, então spend fica 0 e o gasto vai para pendência.
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.1', n).resource[0].spend), [0, 0, 0, 0]);
        assert.ok([1, 2, 3, 4].every((n) => lvl('dragao.1', n).resource[0].condition.includes('pendência')));
        assert.deepEqual(lvl('dragao.1', 1).test.cd.attrs, ['FDV']);
        assert.equal(lvl('dragao.1', 1).test.cd.base, 10);
        assert.equal(lvl('dragao.1', 1).test.onSuccess, 'metade');
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.1', n).damage[0].dice), ['1d4', '1d4', '1d6', '1d6']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('dragao.1', n).damage[0].perUnit?.unit === 'marca'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.1', n).damage[0].perUnit?.max), [3, 4, 5, 6]);
    });

    test('2ª Forma: DEX CD 12 para a Ilusão de Voo; Acerto +1 e depois +2; Esquiva +1 a partir do N2', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.2', n).cost.pdr), [2, 3, 3, 4]);
        assert.equal(lvl('dragao.2', 1).test.cd.base, 12);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.2', n).buff.find((b) => b.stat === 'acerto').value), [1, 1, 2, 2]);
        assert.equal(lvl('dragao.2', 1).buff.some((b) => b.stat === 'esquiva'), false);
        assert.equal(lvl('dragao.2', 2).buff.find((b) => b.stat === 'esquiva').value, 1);
    });

    test('3ª Forma: FOR +1/+2/+3/+3 e dano +1/+2/+3/+4 (substitui a cada patamar); PDR 2/3/4/5', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.3', n).cost.pdr), [2, 3, 4, 5]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.3', n).buff.find((b) => b.stat === 'FOR').value), [1, 2, 3, 3]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.3', n).buff.find((b) => b.stat === 'dano-arma').value), [1, 2, 3, 4]);
    });

    test('4ª Forma: Regeneração 1d4/1d4/1d6/1d6 de PDV; VIT só no N4 (teto +3 sem campo); PDR 4/4/5/5', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.4', n).cost.pdr), [4, 4, 5, 5]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.4', n).resource[0].dice), ['1d4', '1d4', '1d6', '1d6']);
        assert.deepEqual(lvl('dragao.4', 4).resource[0].attrs, ['VIT']);
        // O limite de uma Regeneração por combate é da Regeneração, não da Forma: fica em pendência, sem limits no nível.
        assert.equal(lvl('dragao.4', 1).limits.perCombat, null);
        assert.ok([1, 2, 3, 4].every((n) => lvl('dragao.4', n).mechanic === 'ataque'));
    });

    test('5ª Forma: Desequilibrado no N1; Desorientado por 1 turno do N2 ao N4; PDR perdido 1 no N3 e até 2 no N4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.5', n).apply[0].status), ['desequilibrado', 'desorientado', 'desorientado', 'desorientado']);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.5', n).resource[0].spend), [1, 2]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.5', n).cost.pdr), [3, 4, 5, 6]);
    });

    test('6ª Forma: 1d4/2d4/3d4/4d4 + FDV de Fogo; Acerto +1 no N3 e +2 no N4; 1 por rodada', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('dragao.6', n).damage[0].dice), ['1d4', '2d4', '3d4', '4d4']);
        assert.equal(lvl('dragao.6', 1).damage[0].type, 'Fogo');
        assert.deepEqual([3, 4].map((n) => lvl('dragao.6', n).buff[0].value), [1, 2]);
        assert.equal(lvl('dragao.6', 1).limits.perRound, 1);
    });

    test('7ª Forma: N1 não é possível; N2 a N4 com +2/+3/+3 em Bloqueio e RD 3 no N4; PDR 4/5/6', () => {
        assert.deepEqual([2, 3, 4].map((n) => lvl('dragao.7', n).cost.pdr), [4, 5, 6]);
        assert.deepEqual([2, 3, 4].map((n) => lvl('dragao.7', n).buff.find((b) => b.stat === 'bloqueio').value), [2, 3, 3]);
        assert.equal(lvl('dragao.7', 4).buff.find((b) => b.stat === 'rd').value, 3);
    });

    test('8ª Forma: só N3 e N4; PDR total 8/10; golpe 5d8/7d8 com escolha Cortante ou Perfurante; segundo golpe 2d6/3d6; requisitos', () => {
        assert.deepEqual([3, 4].map((n) => lvl('dragao.8', n).cost.pdr), [8, 10]);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.8', n).damage[0].dice), ['5d8', '7d8']);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.8', n).damage[1].dice), ['2d6', '3d6']);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.8', n).apply[0].dice), ['1d4', '1d6']);
        assert.deepEqual(
            lvl('dragao.8', 3).requires.map((r) => r.kind),
            ['nivel-respiracao', 'estado-ativo']
        );
        assert.equal(byKey('dragao.8').system.requiredBreathingLevel, 3);
    });

    test('9ª Forma: N1 e N2 não são possíveis; 4d8 e 6d8 com FOR + 1d8 por Marca (teto 2/3); PDR 9/11; requisito de 3 Marcas', () => {
        assert.deepEqual([3, 4].map((n) => lvl('dragao.9', n).cost.pdr), [9, 11]);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.9', n).damage[0].dice), ['4d8', '6d8']);
        assert.deepEqual(lvl('dragao.9', 3).damage[0].attrs, ['FOR']);
        assert.deepEqual([3, 4].map((n) => lvl('dragao.9', n).damage[1].dice), ['1d8', '1d8']);
        assert.ok([3, 4].every((n) => lvl('dragao.9', n).damage[1].perUnit?.unit === 'marca'));
        assert.deepEqual([3, 4].map((n) => lvl('dragao.9', n).damage[1].perUnit?.max), [2, 3]);
        // Marcas do alvo: sem spendAll (o executor gasta só recursos do próprio usuário); o consumo vai para pendência.
        assert.equal(lvl('dragao.9', 3).resource[0].spendAll, false);
        assert.equal(lvl('dragao.9', 3).requires[0].kind, 'recurso-minimo');
    });
});
