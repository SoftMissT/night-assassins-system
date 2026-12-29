/**
 * Respiração do Lobo (lote 4 do Patch 2): transcrição tipada em tools/lib/tipadas/lobo.mjs.
 *
 * Confere, a partir da fonte (plans/docs-sistema/03 - Respirações/Respiração do Lobo.md): o contrato de cada Item
 * (validateSystem), a contagem de Formas (só a 4ª é detalhada na ficha), da técnica combinada e das passivas, o custo de
 * PDR por nível contra a linha citada e o dado da Mordida por nível (texto do familiar, em unresolved), e que todo nível
 * tem `src`. Pula sem a fonte.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import * as SPEC from '../tools/lib/tipadas/lobo.mjs';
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

/** Valores da ficha: PDR por nível, Mordida (dado do familiar) por nível e a linha de cada nível (4ª Forma). */
const FICHA = {
    'lobo.4': { pdr: [3, 3, 4, 5], dado: ['1d4', '1d6', '1d8', '1d10'], linha: [270, 272, 274, 276] },
};

describe('Lobo: contrato e transcrição (lote 4)', sourceOpts(), () => {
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

    test('contagem: a ficha detalha só a 4ª Forma; passivas e a técnica combinada batem com os títulos', () => {
        const formas = [...TEXTO.matchAll(/^## \d+\. \d+ª Forma/gm)].length;
        const combinadas = [...TEXTO.matchAll(/^## \d+\. Técnica Combinada/gm)].length;
        const passivas = [...TEXTO.matchAll(/^## \d+\. (Instinto|Marcação|Ações|Vínculo)/gm)].length;
        assert.equal(FORMAS_ITENS.length, formas);
        assert.equal(formas, 1, 'a ficha só tem a 4ª Forma com texto de nível');
        assert.equal(COMBOS_ITENS.length, combinadas);
        assert.equal(ITENS.filter((i) => i.type === 'breathing-passive').length, passivas);
        assert.equal(ITENS.length, 6);
    });

    test('custo de PDR e dado da Mordida por nível da 4ª Forma batem com a linha citada', () => {
        for (const [key, f] of Object.entries(FICHA)) {
            const item = FORMAS_ITENS.find((i) => i.system.itemKey === key);
            assert.ok(item, key);
            f.pdr.forEach((pdr, i) => {
                const lv = item.system.levels[i];
                assert.equal(lv.cost.pdr, pdr, `${key} N${i + 1} PDR`);
                assert.ok(hasNorm(linha(f.linha[i]), `${pdr} PDR`), `${key} N${i + 1}: linha ${f.linha[i]} sem ${pdr} PDR`);
                const dado = f.dado[i];
                assert.ok(lv.unresolved.some((u) => u.includes(dado)), `${key} N${i + 1}: Mordida ${dado} não registrada`);
                assert.ok(hasNorm(linha(f.linha[i]), dado), `${key} N${i + 1}: linha ${f.linha[i]} sem ${dado}`);
            });
        }
    });

    test('Técnica Combinada: lacunas nos Níveis 1 e 2, dano Perfurante a partir do Nível 3, custo fixo de 2 PDR', () => {
        const c = COMBOS_ITENS[0];
        assert.ok(c, 'combo da Presas Giratórias');
        assert.equal(c.system.fixedCost, 2);
        assert.equal(c.system.levels[0].gap, 'intencional');
        assert.equal(c.system.levels[1].gap, 'intencional');
        assert.equal(c.system.levels[2].damage[0].dice, '1d6');
        assert.equal(c.system.levels[3].damage[0].dice, '1d8');
        assert.ok(hasNorm(linha(167), '1d6'));
        assert.ok(hasNorm(linha(169), '1d8'));
    });

    test('aviso "faltam na fonte" presente no lore e na passiva Vínculo Inquebrável, sem inventar as 7 Formas', () => {
        assert.equal(FORMAS_ITENS.length, 1);
        assert.ok(SPEC.LORE.some((l) => /faltam na fonte/i.test(l.title)));
        const vinculo = ITENS.find((i) => i.type === 'breathing-passive' && i.name.includes('Vínculo Inquebrável'));
        assert.ok(vinculo, 'passiva Vínculo Inquebrável');
        assert.ok(vinculo.system.effects.some((e) => /faltam na fonte/i.test(e.name) || /faltam na fonte/i.test(e.note)));
        assert.ok(vinculo.system.unresolved.some((u) => /faltam na fonte/i.test(u)));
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
