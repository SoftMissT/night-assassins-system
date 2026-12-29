/**
 * Respiração da Aranha (lote 4 do Patch 2): transcrição tipada em tools/lib/tipadas/aranha.mjs.
 *
 * Confere, a partir da fonte (plans/docs-sistema/03 - Respirações/Respiração da Aranha.md): o contrato de cada Item
 * (validateSystem), a contagem de Estilos pelos títulos da ficha, as variações como Itens com o mesmo groupKey, o custo
 * de PDR e o dado do veneno por nível contra a linha citada, e que todo nível tem `src`. Pula sem a fonte.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SPEC from '../tools/lib/tipadas/aranha.mjs';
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

/** Valores da ficha: PDR por nível, dado do veneno/dano por nível (ou null) e a linha de cada nível. */
const FICHA = {
    'aranha.1.2': { pdr: [1, 1, 2, 3], dado: [null, null, null, null], linha: [48, 50, 52, 54] },
    'aranha.1.3': { pdr: [1, 1, 2, 3], dado: [null, null, null, null], linha: [62, 64, 66, 68] },
    // N3 diz "Igual ao nível anterior": o dado 2d6 está na linha 144; a linha 146 traz o teste de amedrontamento.
    'aranha.4': { pdr: [2, 3, 3, 4], dado: ['1d4', '2d6', '2d6', '2d8'], linha: [142, 144, 146, 148], linhaDado: [142, 144, 144, 148] },
    'aranha.6.2': { pdr: [2, 2, 4, 4], dado: [null, null, null, null], linha: [214, 216, 218, 220] },
};

describe('Aranha: contrato e transcrição (lote 4)', sourceOpts(), () => {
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
        const passivas = [...TEXTO.matchAll(/^#{2,3} Passiva/gm)].length;
        assert.equal(new Set(FORMAS_ITENS.map((i) => i.system.order)).size, estilos);
        assert.equal(ITENS.filter((i) => i.type === 'breathing-passive').length, passivas);
        assert.equal(ITENS.length, 10);
    });

    test('variações: 1º Estilo tem 3 Itens e 6º tem 2, com o mesmo groupKey', () => {
        assert.equal(FORMAS_ITENS.filter((i) => i.system.groupKey === 'aranha.1').length, 3);
        assert.equal(FORMAS_ITENS.filter((i) => i.system.groupKey === 'aranha.6').length, 2);
    });

    test('PDR e dado por nível de 4 Formas batem com a linha citada da ficha', () => {
        for (const [key, f] of Object.entries(FICHA)) {
            const item = forma(key);
            assert.ok(item, key);
            f.pdr.forEach((pdr, i) => {
                const lv = item.system.levels[i];
                assert.equal(lv.cost.pdr, pdr, `${key} N${i + 1} PDR`);
                assert.ok(hasNorm(linha(f.linha[i]), `${pdr} PDR`), `${key} N${i + 1}: linha ${f.linha[i]} sem ${pdr} PDR`);
                if (f.dado[i]) {
                    const tipado = lv.damage.some((d) => d.dice === f.dado[i]) || lv.apply.some((a) => a.dice === f.dado[i]);
                    assert.ok(tipado, `${key} N${i + 1} dado ${f.dado[i]}`);
                    const ld = f.linhaDado?.[i] ?? f.linha[i];
                    assert.ok(hasNorm(linha(ld), f.dado[i]), `${key} N${i + 1}: linha ${ld} sem ${f.dado[i]}`);
                }
            });
        }
    });

    test('4º Estilo (Vingança): dano tipado como Venenoso em N1-N4 (L142-L148)', () => {
        const item = forma('aranha.4');
        assert.ok(hasNorm(linha(142), 'Dano Venenoso'));
        for (let n = 1; n <= 4; n++) {
            const lv = item.system.levels[n - 1];
            assert.equal(lv.damage[0].type, 'Venenoso', `aranha.4 N${n}`);
            assert.deepEqual(lv.damage[0].attrs, ['FDV'], `aranha.4 N${n}`);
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
