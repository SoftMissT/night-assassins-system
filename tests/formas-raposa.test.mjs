/**
 * Respiração da Raposa (lote 4 do Patch 2): transcrição tipada em tools/lib/tipadas/raposa.mjs.
 *
 * Confere, a partir da fonte (plans/docs-sistema/03 - Respirações/Respiração da Raposa.md): o contrato de cada Item
 * (validateSystem), a contagem de Formas (9 títulos, 12 Itens com as modalidades da 3ª, 7ª e 8ª), das passivas (Véus,
 * Olhos, Nona Cauda e Finalização), o custo de PDR e o dano por nível contra a linha citada (lacunas não têm custo), o
 * dado da Finalização na passiva e que todo nível tem `src`. Pula sem a fonte.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SPEC from '../tools/lib/tipadas/raposa.mjs';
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
const PASSIVAS_ITENS = ITENS.filter((i) => i.type === 'breathing-passive');
const forma = (itemKey) => FORMAS_ITENS.find((i) => i.system.itemKey === itemKey);

/** Valores da ficha: PDR por nível (null = lacuna), dado de dano por nível (null = sem dado) e a linha de cada nível. */
const FICHA = {
    'raposa.1': { pdr: [1, 2, 3, 4], dado: [null, null, null, null], linha: [163, 165, 167, 169] },
    'raposa.5': { pdr: [3, 3, 4, 4], dado: [null, null, null, null], linha: [307, 309, 311, 313] },
    'raposa.7.1': { pdr: [null, 6, 6, 6], dado: [null, '6d10', '9d10', '12d10'], linha: [379, 381, 383, 385] },
    'raposa.8.2': { pdr: [null, null, 5, 6], dado: [null, null, '2d8', '2d12'], linha: [469, 471, 473, 475] },
};

describe('Raposa: contrato e transcrição (lote 4)', sourceOpts(), () => {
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

    test('contagem: 9 Formas (12 Itens com modalidades) e 4 passivas batem com os títulos da ficha', () => {
        const formas = [...TEXTO.matchAll(/^## \d+ª Forma/gm)].length;
        const passivas = [...TEXTO.matchAll(/^#{2,3} (Passiva|Estado Supremo|Finalização)/gm)].length;
        assert.equal(new Set(FORMAS_ITENS.map((i) => i.system.order)).size, formas);
        assert.equal(formas, 9);
        assert.equal(FORMAS_ITENS.length, 12);
        assert.equal(PASSIVAS_ITENS.length, passivas);
        assert.equal(passivas, 4);
        assert.equal(ITENS.length, 16);
    });

    test('modalidades: 3ª, 7ª e 8ª têm dois Itens cada, com o mesmo groupKey', () => {
        for (const g of ['raposa.3', 'raposa.7', 'raposa.8']) {
            assert.equal(FORMAS_ITENS.filter((i) => i.system.groupKey === g).length, 2, g);
        }
    });

    test('PDR e dano por nível de 4 Formas batem com a linha citada da ficha', () => {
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

    test('Finalização: o dano 6d10 e o custo de 6 PDR ficam na passiva, com a linha citada', () => {
        const fin = PASSIVAS_ITENS.find((p) => p.system.name.includes('Finalização'));
        assert.ok(fin, 'passiva da Finalização');
        assert.ok(fin.system.unresolved.some((u) => u.includes('6d10') && u.includes('L145')));
        assert.ok(hasNorm(linha(145), '6 PDR'));
        assert.ok(hasNorm(linha(145), '6d10'));
    });

    test('Véus: recurso com teto 9 e ganhos das linhas 65 a 73', () => {
        const veus = PASSIVAS_ITENS.find((p) => p.system.name.includes('Véus da Raposa'));
        assert.ok(veus, 'passiva de Véus');
        const r = veus.system.resources[0];
        assert.equal(r.name, 'Véus');
        assert.equal(r.cap, 9);
        assert.equal(r.gains.length, 5);
        assert.ok(hasNorm(linha(65), '2 Véus') && hasNorm(linha(73), '1 Véu'));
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
