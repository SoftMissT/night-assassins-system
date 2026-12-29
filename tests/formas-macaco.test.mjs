/**
 * Respiração do Macaco (lote 4 do Patch 2): transcrição tipada em tools/lib/tipadas/macaco.mjs.
 *
 * Confere, a partir da fonte (plans/docs-sistema/03 - Respirações/Respiração do Macaco.md): o contrato de cada Item
 * (validateSystem), a contagem de Formas (títulos "Nª Forma"), do combo da Forma do Conselho (sem número, por isso
 * combo) e das passivas ("Passiva" e "Estado Supremo"), o custo de PDR e o dado de dano por nível contra a linha citada
 * (lacunas "Indisponível" não têm custo), e que todo nível tem `src`. Pula sem a fonte.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SPEC from '../tools/lib/tipadas/macaco.mjs';
import { validateSystem, MECHANICS } from '../module/core/forms-item.mjs';
import { hasNorm } from './helpers/norm.mjs';
import { SOURCE_OK, sourceOpts } from './helpers/source-docs.mjs';

const FONTE = fileURLToPath(new URL('../plans/docs-sistema/03 - Respirações/', import.meta.url));
const TEXTO = SOURCE_OK ? readFileSync(join(FONTE, SPEC.FILE), 'utf8') : '';
const LINHAS = TEXTO.split(/\r?\n/);
const linha = (n) => LINHAS[n - 1] ?? '';
const OUT = SOURCE_OK ? buildTyped(SPEC, TEXTO) : null;
const ITENS = OUT ? OUT.items : [];
const FORMAS_ITENS = ITENS.filter((i) => i.type === 'form');
const COMBOS_ITENS = ITENS.filter((i) => i.type === 'form-combo');
const forma = (itemKey) => FORMAS_ITENS.find((i) => i.system.itemKey === itemKey);

/** Valores da ficha: PDR por nível (null = lacuna), dado de dano por nível (null = sem dado) e a linha de cada nível. */
const FICHA = {
    'macaco.1': { pdr: [2, 3, 4, 5], dado: ['2d6', '3d6', '3d8', '4d8'], linha: [58, 59, 60, 61] },
    'macaco.4': { pdr: [3, 4, 5, 6], dado: ['3d6', '4d6', '4d8', '5d8'], linha: [110, 111, 112, 113] },
    'macaco.9': { pdr: [null, null, null, 11], dado: [null, null, null, null], linha: [217, 217, 217, 219] },
};

describe('Macaco: contrato e transcrição (lote 4)', sourceOpts(), () => {
    test('todo Item passa em validateSystem e todo nível tem mecânica do enum ou é lacuna', () => {
        assert.ok(ITENS.length > 0);
        for (const it of ITENS) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
            if (it.type === 'breathing-passive') continue;
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
            }
        }
    });

    test('contagem: Formas, Forma do Conselho e passivas batem com os títulos da ficha', () => {
        const formas = [...TEXTO.matchAll(/^## \d+ª Forma/gm)].length;
        const conselho = [...TEXTO.matchAll(/^## Forma do Conselho/gm)].length;
        const passivas = [...TEXTO.matchAll(/^## (Passiva|Estado Supremo)/gm)].length;
        assert.equal(FORMAS_ITENS.length, formas);
        assert.equal(COMBOS_ITENS.length, conselho);
        assert.equal(ITENS.filter((i) => i.type === 'breathing-passive').length, passivas);
        assert.equal(ITENS.length, 12);
    });

    test('Forma do Conselho: 4 níveis com PDR e dado por nível da ficha (combo, sem passos)', () => {
        const c = COMBOS_ITENS[0];
        assert.ok(c, 'combo do Conselho');
        assert.equal(c.system.steps.length, 0);
        assert.equal(c.system.levels.length, 4);
        [3, 4, 5, 6].forEach((pdr, i) => {
            assert.equal(c.system.levels[i].cost.pdr, pdr, `Conselho N${i + 1} PDR`);
            assert.ok(hasNorm(linha([249, 251, 253, 255][i]), `${pdr} PDR`), `Conselho N${i + 1}: linha sem ${pdr} PDR`);
        });
    });

    test('PDR e dano por nível de 3 Formas batem com a linha citada da ficha', () => {
        for (const [key, f] of Object.entries(FICHA)) {
            const item = forma(key);
            assert.ok(item, key);
            f.pdr.forEach((pdr, i) => {
                const lv = item.system.levels[i];
                if (pdr === null) {
                    assert.equal(lv.gap, 'intencional', `${key} N${i + 1} deveria ser lacuna`);
                    return;
                }
                assert.equal(lv.cost.pdr, pdr, `${key} N${i + 1} PDR`);
                assert.ok(hasNorm(linha(f.linha[i]), `${pdr} PDR`), `${key} N${i + 1}: linha ${f.linha[i]} sem ${pdr} PDR`);
                if (f.dado[i]) {
                    assert.ok(lv.damage.some((d) => d.dice === f.dado[i]), `${key} N${i + 1} dado ${f.dado[i]}`);
                    assert.ok(hasNorm(linha(f.linha[i]), f.dado[i]), `${key} N${i + 1}: linha ${f.linha[i]} sem ${f.dado[i]}`);
                }
            });
        }
    });

    test('5ª Forma N2-N4: 1º golpe Cortante, 2º golpe Concussão e bônus Concussão (L138)', () => {
        const item = forma('macaco.5');
        assert.ok(hasNorm(linha(138), 'O primeiro causa Dano Cortante e o segundo, Concussão'));
        for (const n of [2, 3, 4]) {
            const lv = item.system.levels[n - 1];
            assert.deepEqual(
                lv.damage.map((d) => d.type),
                ['Cortante', 'Concussão', 'Concussão'],
                `macaco.5 N${n}`
            );
        }
    });

    test('todo nível não-lacuna tem src apontando para este arquivo', () => {
        for (const it of [...FORMAS_ITENS, ...COMBOS_ITENS]) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(l.source.startsWith(SPEC.FILE), `${it.name} N${l.level}`);
            }
        }
    });
});
