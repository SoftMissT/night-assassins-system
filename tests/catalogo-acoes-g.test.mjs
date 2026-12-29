/**
 * Formas do catálogo sem ação (G). Sete são passivas com seção "Passiva ..." no markdown das Respirações: recebem a
 * manobra "Passiva" (mesmo padrão das 15 passivas do catálogo). Sol 13 (A Valsa Completa) recebe "Completa": a fonte diz
 * "Sequência de três Ações Completas" e a duração de 3 turnos não é automatizada. As demais não têm linha correspondente
 * no markdown da Respiração (Tigre 1, 5 e 7 são legado sem seção na fonte; Sol 5 tem duas variações com manobra própria): ficam
 * sem ação de propósito, e o teste as lista para não sumirem em silêncio.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMS, formActionAt } from '../module/core/breathing.mjs';
import { isPassiveForm } from '../module/core/passives.mjs';

const todas = Object.values(FORMS).flat();
const forma = (id) => todas.find((f) => f.id === id);

const PASSIVAS = ['corvo_01', 'corvo_02', 'cristal_07', 'insetos_01', 'raposa_01', 'sombras_08', 'vagalume_01'];
/** Sem linha de manobra na fonte: não inventar. Pendência para o operador. */
const SEM_LINHA_NA_FONTE = ['tigre_01', 'tigre_05', 'tigre_07'];
/** Lobo: manobra do plans/docs-sistema/03 - Respirações/lobo.json (campo tipo_manobra). Tigre 4: seção "Passiva Especial - Rugido da Fera". */
const DA_FONTE = { lobo_01: ['especial'], lobo_02: ['unica'], lobo_03: ['completa'], lobo_05: ['especial'], lobo_06: ['passiva'], tigre_04: ['passiva'] };
/** Variações com manobra própria no Item (Carruagem de Fogo): a Forma-base não tem uma ação só. */
const VARIACOES = ['sol_05'];

test('passivas do markdown recebem a manobra Passiva e continuam passivas', () => {
    for (const id of PASSIVAS) {
        const f = forma(id);
        assert.ok(f, id);
        assert.deepEqual(f.action.keys, ['passiva'], id);
        assert.equal(f.action.label, 'Passiva', id);
        assert.equal(isPassiveForm(f), true, `${id} segue passiva`);
    }
});

test('lobo (lobo.json) e tigre 4 (Rugido da Fera) recebem a manobra da fonte', () => {
    for (const [id, keys] of Object.entries(DA_FONTE)) assert.deepEqual(forma(id).action.keys, keys, id);
});

test('A Valsa Completa (sol_13) gasta Ação Completa no nível 1 (duração de 3 turnos fora do automático)', () => {
    const f = forma('sol_13');
    assert.deepEqual(f.action.keys, ['completa']);
    assert.match(f.action.label, /Sequência de três Ações Completas/);
});

test('formas sem linha de manobra na fonte continuam sem ação e constam como pendência', () => {
    for (const id of [...SEM_LINHA_NA_FONTE, ...VARIACOES]) {
        const f = forma(id);
        assert.ok(f, id);
        assert.deepEqual(f.action.keys, [], `${id} sem ação até o operador decidir`);
        assert.deepEqual(formActionAt(f, f.levels[0]).keys, [], id);
    }
});
