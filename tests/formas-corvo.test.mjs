/**
 * Respiração do Corvo (lote 4 do Patch 2): transcrição tipada em tools/lib/tipadas/corvo.mjs.
 *
 * Confere, a partir da fonte (plans/docs-sistema/03 - Respirações/Respiração do Corvo.md): o contrato de cada Item
 * (validateSystem), a contagem de Estilos e passivas pelos títulos da ficha, o custo de PDR e o dado de dano por nível
 * contra a linha citada (lacunas "Não é possível utilizar" não têm custo), e que todo nível tem `src`. Pula sem a fonte.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SPEC from '../tools/lib/tipadas/corvo.mjs';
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
const forma = (itemKey) => FORMAS_ITENS.find((i) => i.system.itemKey === itemKey);

/** Valores da ficha: PDR por nível (null = lacuna sem custo), dado de dano (null = sem dado) e a linha de cada nível. */
const FICHA = {
    'corvo.1': { pdr: [2, 3, 3, 4], dado: [null, null, null, null], linha: [111, 113, 115, 117] },
    'corvo.4': { pdr: [2, 2, 3, 4], dado: [null, null, null, null], linha: [213, 215, 217, 219] },
    'corvo.6': { pdr: [null, 4, 5, 6], dado: [null, '2d8', '3d8', '4d8'], linha: [303, 305, 307, 309] },
};

describe('Corvo: contrato e transcrição (lote 4)', sourceOpts(), () => {
    test('todo Item passa em validateSystem e todo nível tem mecânica do enum ou é lacuna', () => {
        assert.ok(ITENS.length > 0);
        for (const it of ITENS) {
            assert.deepEqual(validateSystem(it.type, it.system), [], it.name);
            if (it.type !== 'form') continue;
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(MECHANICS.includes(l.mechanic), `${it.name} N${l.level}`);
            }
        }
    });

    test('contagem: Estilos e passivas batem com os títulos da ficha', () => {
        const estilos = [...TEXTO.matchAll(/^## \d+º Estilo/gm)].length;
        const passivas = [...TEXTO.matchAll(/^## Passiva/gm)].length;
        assert.equal(new Set(FORMAS_ITENS.map((i) => i.system.order)).size, estilos);
        assert.equal(ITENS.filter((i) => i.type === 'breathing-passive').length, passivas);
        assert.equal(ITENS.length, 9);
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

    test('todo nível não-lacuna tem src apontando para este arquivo', () => {
        for (const it of FORMAS_ITENS) {
            for (const l of it.system.levels) {
                if (l.gap === 'intencional') continue;
                assert.ok(l.source.startsWith(SPEC.FILE), `${it.name} N${l.level}`);
            }
        }
    });
});
