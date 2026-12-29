/**
 * Diálogo de nível de uma Forma tipada (Item). Regressão de 2026-12-27: `askFormItemLevel` passava o objeto do nível a
 * `levelAvailability` (que espera o número), todas as opções saíam bloqueadas ("nível [object Object] não existe") e a
 * execução caía no nível 1. Os casos usam Itens reais de src-packs/formas, não um Item montado à mão.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buffLabel, levelOptions, mechanicLabel } from '../module/core/forms-exec.mjs';
const FORMAS_DIR = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const itens = readdirSync(FORMAS_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(join(FORMAS_DIR, f), 'utf8')));
const tipadas = itens.filter((i) => i.type === 'form' && (i.system?.levels ?? []).length);
const porNome = (nome) => {
    const item = tipadas.find((i) => i.name === nome);
    assert.ok(item, `Item tipado "${nome}" existe em src-packs/formas`);
    return item;
};
const OND = '4º Estilo - Ondulação da Chama Fluorescente - Proteção de Aliados';
test('Ondulação (Proteção de Aliados): com Nível de Respiração 4 e PDR de sobra, os quatro níveis são escolhíveis', () => {
    const opts = levelOptions(porNome(OND).system, {
        breathingLevel: 4,
        pdrAvail: 99,
    });
    assert.deepEqual(
        opts.map((o) => o.level),
        [1, 2, 3, 4]
    );
    assert.ok(
        opts.every((o) => o.enabled),
        JSON.stringify(opts.map((o) => [o.level, o.reasons]))
    );
    assert.ok(
        opts.every((o) => !o.reasons.some((r) => /object/.test(r))),
        'nenhum motivo cru de objeto'
    );
});
test('Ondulação: com Nível de Respiração 1, só o nível 1 é escolhível e os outros dizem por que', () => {
    const opts = levelOptions(porNome(OND).system, {
        breathingLevel: 1,
        pdrAvail: 99,
    });
    assert.equal(opts[0].enabled, true);
    assert.equal(opts[1].enabled, false);
    assert.match(opts[1].reasons[0], /Nível de Respiração 1 não alcança o nível 2/);
});
test('Ondulação: PDR insuficiente desabilita o nível caro e mostra o custo', () => {
    const opts = levelOptions(porNome(OND).system, {
        breathingLevel: 4,
        pdrAvail: 1,
    });
    assert.equal(opts[0].enabled, true, 'nível 1 custa 1 PDR');
    const caro = opts.find((o) => o.level === 3);
    assert.equal(caro.enabled, false);
    assert.equal(caro.cost, 2);
    assert.match(caro.reasons.at(-1), /PDR insuficiente \(2 necessário\)/);
});
test('Rótulo de mecânica: reacao-protecao sai como "Reação · Proteção", nunca cru', () => {
    assert.equal(mechanicLabel('reacao-protecao'), 'Reação · Proteção');
    const opts = levelOptions(porNome(OND).system, {
        breathingLevel: 4,
        pdrAvail: 99,
    });
    assert.ok(opts.every((o) => o.label === 'Reação · Proteção'));
});
test('Bônus do cartão diz o que é: "Bloqueio +1 (condição)" e não "Bônus: +1."', () => {
    const buff = porNome(OND).system.levels[0].buff[0];
    const texto = buffLabel({
        ...buff,
        value: 1,
    });
    assert.match(texto, /^Bloqueio \+1/);
    assert.ok(!/^\s*\+1\.?$/.test(texto));
    assert.equal(
        buffLabel({
            stat: 'bloqueio',
            dice: '1d4',
        }),
        'Bloqueio +1d4'
    );
});
test('Todas as Formas tipadas: com Nível de Respiração 4, todo nível não-lacuna com Forma liberada é escolhível', () => {
    let conferidos = 0;
    for (const item of tipadas) {
        const niveis = item.system.levels.filter((l) => l.gap !== 'intencional' && l.mechanic);
        const opts = levelOptions(item.system, {
            breathingLevel: 4,
            pdrAvail: 999,
        });
        assert.equal(opts.length, niveis.length, `${item.name}: mesmo número de níveis`);
        for (const o of opts) {
            if (item.system.requiredBreathingLevel > 4) continue;
            conferidos += 1;
            assert.equal(o.enabled, true, `${item.name} N${o.level}: ${o.reasons.join(' · ')}`);
        }
    }
    assert.ok(conferidos > 0, 'há níveis conferidos');
});
// Rótulo de bônus com o dado como o motor entrega (resolveBuff: {count, sides}) e em todas as Formas tipadas sem catálogo.
import { resolveLevel } from '../module/core/forms-exec.mjs';
import { buffLabel as rotulo } from '../module/core/forms-exec.mjs';
test('rótulo de buff com dado {count, sides} e valor: "Redução de Dano 1d6 + 3", sem "[object"', () => {
    assert.equal(
        rotulo({
            stat: 'rd',
            dice: {
                count: 1,
                sides: 6,
            },
            value: 3,
        }),
        'Redução de Dano 1d6 + 3'
    );
    assert.equal(
        rotulo({
            stat: 'anulacao',
            value: 0,
        }),
        'Anulação',
        'sem valor nem dado não sai +0'
    );
});
test('todas as Formas tipadas sem catalogId: nenhum bônus do plano vira "[object" ou "+0"', () => {
    const ctx = {
        attrs: {
            FOR: 2,
            DEX: 2,
            VIT: 2,
            FDV: 2,
            CAR: 2,
            SAB: 2,
            INT: 2,
        },
        playerLevel: 20,
        breathingLevel: 4,
        invest: 2,
        danoInicial: 0,
        escolha: 'DEX',
        resources: {},
        alvo: {},
        estados: [],
        weapon: {
            damage: 0,
        },
    };
    const ruins = [];
    let conferidos = 0;
    for (const item of tipadas.filter((i) => !i.system.catalogId)) {
        for (const l of item.system.levels.filter((x) => x.gap !== 'intencional' && x.mechanic)) {
            const plano = resolveLevel(l, ctx).plan;
            for (const b of plano?.buff ?? []) {
                conferidos += 1;
                const texto = rotulo(b);
                if (/\[object/.test(texto) || /\+0$/.test(texto))
                    ruins.push(`${item.name} N${l.level}: ${texto}`);
            }
        }
    }
    assert.deepEqual(ruins, []);
    assert.ok(conferidos > 0, 'há bônus conferidos');
});
