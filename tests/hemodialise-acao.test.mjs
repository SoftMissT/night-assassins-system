import { test } from 'node:test';
import assert from 'node:assert/strict';
import BREATHINGS_CATALOG from '../module/catalogs/breathings.json' with { type: 'json' };
import { actionOptions, formActionAt, formLevel, formsFor } from '../module/core/breathing.mjs';
// Respiração do Sangue.md:171-185 (2º Pacto Hemodiálise): "Ataque ou Única, à escolha no momento de usar. A partir do
// nível 3, também pode ser usada como Reação." Frequência: até uma utilização por rodada, qualquer que seja a ação.
const hemo = formsFor('sangue', 4).find((f) => f.id === 'sangue_02');
test('catálogo: Hemodiálise tem Ataque ou Única; nível 3 e 4 acrescentam Reação', () => {
    const raw = BREATHINGS_CATALOG.forms.sangue.find((f) => f.id === 'sangue_02');
    assert.deepEqual(raw.action, {
        label: 'Ataque ou Única',
        mode: 'or',
        keys: ['ataque', 'unica'],
    });
    assert.equal(raw.levels.find((l) => l.level === 1).action, undefined);
    assert.equal(raw.levels.find((l) => l.level === 2).action, undefined);
    for (const n of [3, 4]) {
        assert.deepEqual(raw.levels.find((l) => l.level === n).action.keys, [
            'ataque',
            'unica',
            'reacao',
        ]);
    }
});
test('nível 1 e 2: só Ataque ou Única; Reação fica de fora', () => {
    const l1 = formLevel(hemo, 1, 4);
    assert.deepEqual(actionOptions(formActionAt(hemo, l1), {}), [['ataque'], ['unica']]);
    assert.deepEqual(actionOptions(formActionAt(hemo, formLevel(hemo, 2, 4)), {}), [
        ['ataque'],
        ['unica'],
    ]);
});
test('nível 3: Ataque, Única ou Reação; cada alternativa ocupada some da lista', () => {
    const l3 = formActionAt(hemo, formLevel(hemo, 3, 4));
    assert.deepEqual(actionOptions(l3, {}), [['ataque'], ['unica'], ['reacao']]);
    assert.deepEqual(
        actionOptions(l3, {
            ataque: true,
        }),
        [['unica'], ['reacao']]
    );
    assert.deepEqual(
        actionOptions(l3, {
            ataque: true,
            unica: true,
        }),
        [['reacao']]
    );
    assert.deepEqual(
        actionOptions(l3, {
            ataque: true,
            unica: true,
            reacao: true,
        }),
        []
    );
});
test('nível 1 com Ataque e Única ocupadas: nenhuma alternativa (a Reação não serve no nível 1)', () => {
    const l1 = formActionAt(hemo, formLevel(hemo, 1, 4));
    assert.deepEqual(
        actionOptions(l1, {
            ataque: true,
            unica: true,
        }),
        []
    );
});
test('Ataque ou Única com uma só livre: uma opção, sem diálogo', () => {
    assert.deepEqual(
        actionOptions(
            {
                mode: 'or',
                keys: ['ataque', 'unica'],
            },
            {
                ataque: true,
            }
        ),
        [['unica']]
    );
});
