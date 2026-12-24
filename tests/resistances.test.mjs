import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyResistances } from '../module/core/damage.mjs';

test('resistência única divide por 2, arredondando para baixo', () => {
    assert.deepEqual(applyResistances(12, ['cortante'], { resistances: ['cortante'] }), {
        total: 6,
        note: 'Resistência: Cortante',
    });
    // round down: 7 → 3
    assert.equal(applyResistances(7, ['cortante'], { resistances: ['cortante'] }).total, 3);
});

test('várias resistências no mesmo golpe dividem uma vez só', () => {
    assert.equal(
        applyResistances(12, ['cortante', 'fogo'], { resistances: ['cortante', 'fogo'] }).total,
        6
    );
});

test('vulnerável dobra o dano', () => {
    const r = applyResistances(10, ['fogo'], { vulnerabilities: ['fogo'] });
    assert.equal(r.total, 20);
    assert.equal(r.note, 'Vulnerável: Fogo');
});

test('metade aplica antes do dobro (metade + dobro no mesmo tipo)', () => {
    assert.equal(
        applyResistances(12, ['cortante'], {
            resistances: ['cortante'],
            vulnerabilities: ['cortante'],
        }).total,
        12
    );
    // com round down: 7 → 3 → 6
    assert.equal(
        applyResistances(7, ['cortante'], {
            resistances: ['cortante'],
            vulnerabilities: ['cortante'],
        }).total,
        6
    );
});

test('trovejante nunca é reduzido por resistência', () => {
    const r = applyResistances(10, ['trovejante'], { resistances: ['trovejante'] });
    assert.equal(r.total, 10);
    assert.match(r.note, /irredutível/i);
});

test('trovejante em golpe misto ignora a resistência dos outros tipos', () => {
    const r = applyResistances(10, ['trovejante', 'cortante'], { resistances: ['cortante'] });
    assert.equal(r.total, 10);
    assert.match(r.note, /irredutível/i);
});

test('trovejante vulnerável ainda dobra', () => {
    const r = applyResistances(10, ['trovejante'], { vulnerabilities: ['trovejante'] });
    assert.equal(r.total, 20);
    assert.equal(r.note, 'Vulnerável: Trovejante');
});

test('tipo não casado não altera nada', () => {
    const r = applyResistances(7, ['perfurante'], {
        resistances: ['cortante'],
        vulnerabilities: ['fogo'],
    });
    assert.equal(r.total, 7);
    assert.equal(r.note, '');
});

test('lista vazia de tipos não altera nada', () => {
    const r = applyResistances(7, [], { resistances: ['cortante'], vulnerabilities: ['fogo'] });
    assert.equal(r.total, 7);
    assert.equal(r.note, '');
});

test("catálogo 'concussivo' normaliza para a chave 'concussao'", () => {
    assert.equal(applyResistances(8, ['concussivo'], { resistances: ['concussao'] }).total, 4);
});

test('sem resistências nem vulnerabilidades, o dano passa intacto', () => {
    const r = applyResistances(11, ['necrótico']);
    assert.equal(r.total, 11);
    assert.equal(r.note, '');
});

test('nota combina resistência e vulnerabilidade', () => {
    const r = applyResistances(12, ['cortante', 'fogo'], {
        resistances: ['cortante'],
        vulnerabilities: ['fogo'],
    });
    assert.equal(r.total, 12);
    assert.equal(r.note, 'Resistência: Cortante · Vulnerável: Fogo');
});
