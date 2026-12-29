import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actionsToSpend } from '../module/core/breathing.mjs';
// Tipos de ação.md:64-68: a Ação Completa custa 1 Movimento + 1 Ataque; não é reserva própria.
// Tipos de ação.md:109: Completa + Única gasta Movimento, Ataque e Única; Completa + Especial + Única, as quatro.
test('Completa gasta Movimento e Ataque juntos, nunca só a própria chave', () => {
    assert.deepEqual(
        actionsToSpend(
            {
                mode: 'one',
                keys: ['completa'],
            },
            {}
        ),
        ['movimento', 'ataque']
    );
});
test('Completa recusada quando Movimento ou Ataque já foi gasto', () => {
    assert.equal(
        actionsToSpend(
            {
                mode: 'one',
                keys: ['completa'],
            },
            {
                ataque: true,
            }
        ),
        null
    );
    assert.equal(
        actionsToSpend(
            {
                mode: 'one',
                keys: ['completa'],
            },
            {
                movimento: true,
            }
        ),
        null
    );
});
test('o antigo flag `completa` marcado no ator não bloqueia a Completa', () => {
    assert.deepEqual(
        actionsToSpend(
            {
                mode: 'one',
                keys: ['completa'],
            },
            {
                completa: true,
            }
        ),
        ['movimento', 'ataque']
    );
});
test('Completa + Única exige Movimento, Ataque e Única livres (Vagalume, Beginning Hour 21)', () => {
    const action = {
        mode: 'and',
        keys: ['completa', 'unica'],
    };
    assert.deepEqual(actionsToSpend(action, {}).sort(), ['ataque', 'movimento', 'unica']);
    assert.equal(
        actionsToSpend(action, {
            unica: true,
        }),
        null
    );
    assert.deepEqual(
        actionsToSpend(action, {
            especial: true,
        }).sort(),
        ['ataque', 'movimento', 'unica'],
        'Especial ocupado não bloqueia Completa + Única'
    );
});
test('Especial + Completa (Luz/Tempo) gasta Especial, Movimento e Ataque', () => {
    const action = {
        mode: 'and',
        keys: ['especial', 'completa'],
    };
    assert.deepEqual(actionsToSpend(action, {}).sort(), ['ataque', 'especial', 'movimento']);
    assert.equal(
        actionsToSpend(action, {
            ataque: true,
        }),
        null
    );
});
test('or com grupo Completa escolhe o grupo livre sem duplicar', () => {
    const action = {
        mode: 'or',
        keys: ['ataque', 'completa'],
    };
    assert.deepEqual(actionsToSpend(action, {}), ['ataque']);
    // Ataque gasto: Completa também precisa de Ataque, então não sobra alternativa.
    assert.equal(
        actionsToSpend(action, {
            ataque: true,
        }),
        null
    );
    // Movimento gasto: Ataque ainda livre, o primeiro grupo serve.
    assert.deepEqual(
        actionsToSpend(action, {
            movimento: true,
        }),
        ['ataque']
    );
});
test('Ataque ou Única (Hemodiálise nível 1-2) segue a primeira alternativa livre', () => {
    const action = {
        mode: 'or',
        keys: ['ataque', 'unica'],
    };
    assert.deepEqual(actionsToSpend(action, {}), ['ataque']);
    assert.deepEqual(
        actionsToSpend(action, {
            ataque: true,
        }),
        ['unica']
    );
    assert.equal(
        actionsToSpend(action, {
            ataque: true,
            unica: true,
        }),
        null
    );
});
