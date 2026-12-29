/**
 * Respiração da Besta (lote 3): transcrição tipada conferida contra a ficha.
 *
 * - Contrato: cada Item passa em validateSystem; cada nível sem lacuna tem mecânica do enum e payload mínimo.
 * - Contagem: 10 Presas ("N ª Presa") em 11 Itens de Forma (a 9ª tem duas variações com o mesmo groupKey); sem passivas.
 * - Custo e dados: o PDR e os NdM fixos de cada nível batem com as linhas citadas.
 * - Origem: todo nível traz `source` (arquivo:Lnn); lacuna só onde a ficha diz "Não é possível utilizar".
 *
 * Pula quando a fonte (plans/docs-sistema, fora do Git) está ausente.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as BESTA from '../tools/lib/tipadas/besta.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { validateSystem, mechanicProblems, MECHANICS } from '../module/core/forms-item.mjs';
import { norm } from './helpers/norm.mjs';

const SRC = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    'plans',
    'docs-sistema',
    '03 - Respirações',
    BESTA.FILE
);
const HAS_SOURCE = existsSync(SRC);
const SKIP = HAS_SOURCE ? false : `fonte ausente: ${BESTA.FILE}`;
const source = HAS_SOURCE ? readFileSync(SRC, 'utf8') : '';
const lines = source.replace(/^\uFEFF/, '').split(/\r?\n/);
const built = HAS_SOURCE ? buildTyped(BESTA, source) : { items: [] };
const forms = built.items.filter((i) => i.type === 'form');
const byKey = (itemKey) => forms.find((i) => i.system.itemKey === itemKey);
const lvl = (itemKey, n) => byKey(itemKey).system.levels[n - 1];

/** Linhas da ficha citadas por um nível ("Respiração da Besta.md:L88; …"). */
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

/** Teto de dano escrito como limite ("limitado a 4d6"): não é dado a rolar. */
const TETO_DE_DADOS = /\blimit(?:ad[oa]s?\s+a|e)\b[^.\n;]*?\b\d+d\d+\b/gi;

/** NdM fixos que aparecem nas linhas citadas. */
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

describe('Besta: contrato do builder', { skip: SKIP }, () => {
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
                assert.match(l.source, /Respiração da Besta\.md:L\d+/, `${it.name} N${l.level}`);
            }
        }
    });

    test('Flexibilidade da Fera: duas variações com o mesmo groupKey e manobras distintas', () => {
        const ofensiva = byKey('besta.9.1');
        const defensiva = byKey('besta.9.2');
        assert.equal(ofensiva.system.groupKey, 'besta.9');
        assert.equal(defensiva.system.groupKey, 'besta.9');
        assert.equal(ofensiva.system.maneuver.label, 'Única');
        assert.equal(defensiva.system.maneuver.label, 'Reação');
    });
});

describe('Besta: contagem frente à ficha', { skip: SKIP }, () => {
    test('10 Presas ("N ª Presa") e 11 Itens de Forma (a 9ª em duas variações); sem passivas', () => {
        const titulos = lines.filter((l) => /^## \d+ª Presa/.test(l));
        assert.equal(titulos.length, 10);
        assert.equal(forms.length, titulos.length + 1);
        assert.equal(built.items.filter((i) => i.type === 'breathing-passive').length, 0);
        assert.equal(lines.filter((l) => /^## Passiva/.test(l)).length, 0);
    });

    test('ordinais 1 a 10, cada um com um itemKey único', () => {
        const ordinais = [...new Set(forms.map((i) => i.system.order))].sort((a, b) => a - b);
        assert.deepEqual(ordinais, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
        const chaves = forms.map((i) => i.system.itemKey);
        assert.equal(new Set(chaves).size, chaves.length);
    });

    test('lacunas só onde a ficha diz "Não é possível utilizar esta técnica"', () => {
        const reais = forms.flatMap((it) => it.system.levels.filter((l) => l.gap === 'intencional').map((l) => `${it.system.itemKey} N${l.level}`));
        assert.deepEqual(reais, ['besta.6 N1', 'besta.6 N2', 'besta.8 N1']);
        for (const key of ['besta.6 N1', 'besta.6 N2', 'besta.8 N1']) {
            const [itemKey, n] = key.split(' N');
            const cited = citadas(lvl(itemKey, Number(n)));
            assert.ok(norm(cited[0].raw).includes(norm('Não é possível utilizar esta técnica')), key);
        }
    });
});

describe('Besta: custo e dados por nível (linha da ficha citada)', { skip: SKIP }, () => {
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

    test('1ª Presa: PDR 1/2/3/4; N4 recupera 3 PDV só com acerto; bônus de FOR, FOR+2, FOR+FDV+2', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.1', n).cost.pdr), [1, 2, 3, 4]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.1', n).damage[0].flat), [0, 2, 2, 2]);
        assert.deepEqual(lvl('besta.1', 3).damage[0].attrs, ['FOR', 'FDV']);
        // Recuperação de 3 PDV só com acerto e PDR opcional: condição sem campo, então fica em pendência (sem resource no nível).
        assert.equal(lvl('besta.1', 4).resource.length, 0);
        assert.equal(lvl('besta.3', 2).test.who, 'self');
    });

    test('2ª Presa: Acerto Crítico automático em todos os níveis; Sangramento a partir do N2; VIT CD 9 + FOR no N4', () => {
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.2', n).attack.critical === 'automatico'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.2', n).apply.some((a) => a.status === 'sangramento')), [false, true, true, true]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.2', n).attack.bonus), [0, 0, 1, 1]);
        assert.deepEqual(lvl('besta.2', 4).test.cd.attrs, ['FOR']);
        assert.equal(lvl('besta.2', 4).test.cd.base, 9);
    });

    test('3ª Presa: SAB CD 16 no N2 e CD 14 do N3 em diante; PDR 1/2/2/3', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.3', n).cost.pdr), [1, 2, 2, 3]);
        assert.equal(lvl('besta.3', 2).test.cd.base, 16);
        assert.equal(lvl('besta.3', 3).test.cd.base, 14);
        assert.equal(lvl('besta.3', 4).choice.length, 2);
    });

    test('4ª Presa: 1 a 2 ataques adicionais; +2 em Acerto nos adicionais do N4; PDR 2/2/3/4', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.4', n).attack.extraAttacks), [1, 1, 2, 2]);
        assert.equal(lvl('besta.4', 4).buff[0].value, 2);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.4', n).cost.pdr), [2, 2, 3, 4]);
    });

    test('5ª Presa: dano 2d10/3d10/5d10/6d10 com FOR e DEX; CD 10/10/12/14; PDR 2/3/4/4; sem rolagem de Acerto', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.5', n).damage[0].dice), ['2d10', '3d10', '5d10', '6d10']);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.5', n).test.cd.base), [10, 10, 12, 14]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.5', n).cost.pdr), [2, 3, 4, 4]);
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.5', n).attack.roll === 'nenhum'));
        assert.deepEqual(lvl('besta.5', 4).damage[0].attrs, ['FOR', 'DEX']);
    });

    test('6ª Presa: N1 e N2 não são possíveis; N3 PDR 4 e N4 PDR 5; Cura por Sinergia com FDV + CAR', () => {
        assert.deepEqual([3, 4].map((n) => lvl('besta.6', n).cost.pdr), [4, 5]);
        // Cura por Sinergia só ao finalizar o inimigo: condição sem campo, então texto com pendência.
        assert.equal(lvl('besta.6', 3).mechanic, 'texto');
        assert.ok(lvl('besta.6', 3).unresolved.some((u) => u.includes('Cura por Sinergia')));
    });

    test('7ª Presa: custo fixo 5 PDR em todos os níveis; sem níveis na ficha, texto transcrito', () => {
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.7', n).cost.pdr === 5));
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.7', n).mechanic === 'texto'));
    });

    test('8ª Presa: +FDV no Acerto a partir do N2; PDR 2/3/4', () => {
        assert.deepEqual([2, 3, 4].map((n) => lvl('besta.8', n).cost.pdr), [2, 3, 4]);
        assert.ok([2, 3, 4].every((n) => lvl('besta.8', n).attack.attrs.includes('FDV')));
    });

    test('9ª Presa: variação ofensiva 1 PDR com +1 em Acerto; defensiva 2 PDR por crítico anulado', () => {
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.9.1', n).cost.pdr === 1));
        assert.equal(lvl('besta.9.1', 1).buff[0].value, 1);
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.9.2', n).cost.pdr === 2));
        assert.equal(lvl('besta.9.2', 1).requires[0].kind, 'ataque-recebido');
        assert.equal(lvl('besta.9.2', 1).resource.length, 0);
    });

    test('10ª Presa: 1d6/2d6/3d6/4d6 Perfurante; Esquiva ou Bloqueio +1 e depois +2; PDR 2/2/3/3', () => {
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.10', n).damage[0].dice), ['1d6', '2d6', '3d6', '4d6']);
        assert.ok([1, 2, 3, 4].every((n) => lvl('besta.10', n).damage[0].type === 'Perfurante'));
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.10', n).buff[0].value), [1, 1, 2, 2]);
        assert.deepEqual([1, 2, 3, 4].map((n) => lvl('besta.10', n).cost.pdr), [2, 2, 3, 3]);
    });
});
