/** Mental (Tipos de Dano.md L108): passou do limiar INT × 3, o card avisa que não afeta seres sem mente consciente. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import { applyToActor } from '../module/apps/combat-actions.mjs';

const AVISO = 'Não afeta seres sem mente consciente';
const cards = () => log.cards.filter((c) => String(c).includes(AVISO));

async function danoMental(amount) {
    reset();
    const a = makeActor({
        system: { resources: { pdv: { value: 60, max: 60 } }, derived: { attributes: { int: 2 } } },
    });
    await applyToActor(a, amount, false, ['mental'], { force: true });
    // Os testes de tipo saem sem await do aplicador.
    await new Promise((resolve) => setTimeout(resolve, 20));
}

test('Mental acima do limiar: o card traz o limiar e o aviso', async () => {
    await danoMental(20);
    assert.equal(cards().length, 1);
    assert.match(String(cards()[0]), /INT × 3 = 6/);
});

test('Mental no limiar ou abaixo: nenhum aviso', async () => {
    await danoMental(6);
    assert.equal(cards().length, 0);
});
