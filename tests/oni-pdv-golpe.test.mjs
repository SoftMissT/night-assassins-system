/**
 * Dano e cura no PDV do Oni (applyToActor → applyOniHit). Regressão de 2026-12-27: o chat dizia "PDV e cura ficam na
 * ficha" e o botão Aplicar dano/Metade/Curar não mexia no PDV do Oni. Vida e Morte §12: o Oni regenera ou morre; a
 * regra não define o desfecho a 0 PDV, então o PDV fica em 0 e o aviso chama o Mestre.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import { ONI_ORIGINS } from '../module/core/oni.mjs';
const { applyToActor } = await import('../module/apps/combat-actions.mjs');

function oni({ pdv = 10, max = 30, resistances = [], vulnerabilities = [], isOwner = true } = {}) {
    const actor = makeActor({
        name: 'Oni PDV',
        isOwner,
    });
    actor.type = 'oni';
    actor.system = {
        level: 10,
        originId: Object.keys(ONI_ORIGINS)[0],
        resources: {
            pdv: {
                value: pdv,
                max,
            },
            pdk: {
                value: 5,
                max: 20,
            },
        },
        resistances,
        vulnerabilities,
        death: {
            wounds: 0,
            necrotic: 0,
            exhaustion: 0,
            solarLock: 0,
            hitSinceTurn: 0,
        },
    };
    return actor;
}
const pdvDepois = (actor) => actor.system.resources.pdv.value;
test('dano comum tira PDV do Oni: 10 − 3 = 7', async () => {
    reset();
    const actor = oni({
        pdv: 10,
    });
    await applyToActor(actor, 3, false, ['cortante'], {
        components: [
            {
                amount: 3,
                types: ['cortante'],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 7);
    assert.equal(log.infos.length, 1);
});
test('dano maior que o PDV zera em 0 (nunca negativo) e avisa para o Mestre decidir', async () => {
    reset();
    const actor = oni({
        pdv: 10,
    });
    await applyToActor(actor, 12, false, ['cortante'], {
        components: [
            {
                amount: 12,
                types: ['cortante'],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 0);
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /PDV zerado.*regenera ou morre.*Mestre/);
    assert.ok(!actor.statuses.has('beira_da_morte'), 'sem À Beira da Morte do Caçador');
});
test('cura sobe o PDV do Oni até o máximo', async () => {
    reset();
    const actor = oni({
        pdv: 10,
        max: 30,
    });
    await applyToActor(actor, 25, true, [], {
        components: [
            {
                amount: 25,
                types: [],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 30);
});
test('cura sem máximo conhecido não tem teto (max nulo não zera o Oni)', async () => {
    reset();
    const actor = oni({
        pdv: 10,
        max: null,
    });
    await applyToActor(actor, 5, true, [], {
        components: [
            {
                amount: 5,
                types: [],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 15);
});
test('Resistência do Oni vale no dano: cortante com resistência recebe metade (6 → 3)', async () => {
    reset();
    const actor = oni({
        pdv: 10,
        resistances: ['cortante'],
    });
    await applyToActor(actor, 6, false, ['cortante'], {
        components: [
            {
                amount: 6,
                types: ['cortante'],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 7);
});
test('Solar tira PDV e também grava a marca da Regeneração Oni', async () => {
    reset();
    const actor = oni({
        pdv: 10,
    });
    await applyToActor(actor, 4, false, [], {
        components: [
            {
                amount: 4,
                types: ['solar'],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 6);
    assert.equal(actor.system.death.hitSinceTurn, 1);
    assert.equal(actor.system.death.solarLock, 4);
});
test('sem permissão do dono, o golpe não muda o PDV nem grava nada', async () => {
    reset();
    const actor = oni({
        pdv: 10,
        isOwner: false,
    });
    await applyToActor(actor, 3, false, ['cortante'], {
        components: [
            {
                amount: 3,
                types: ['cortante'],
            },
        ],
    });
    assert.equal(actor.updates.length, 0);
    assert.equal(log.errors.length, 1);
});
test('Oni com Exaustão 8 não recupera vida (Mecânicas Centrais: não recupera de nenhuma forma)', async () => {
    reset();
    const actor = oni({
        pdv: 5,
        max: 30,
    });
    actor.system.death.exhaustion = 8;
    await applyToActor(actor, 10, true, [], {
        components: [
            {
                amount: 10,
                types: [],
            },
        ],
    });
    assert.equal(pdvDepois(actor), 5);
    assert.equal(log.warns.length, 1);
});
test('Oni com Necrótico pendente não recupera em combate (como no Caçador)', async () => {
    reset();
    const actor = oni({
        pdv: 5,
        max: 30,
    });
    actor.system.death.necrotic = 3;
    await applyToActor(actor, 10, true, [], {
        components: [
            {
                amount: 10,
                types: [],
            },
        ],
    });
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /Necrótico/);
});
test('Ferida no Oni: fica registrada e limita o PDV atual ao novo máximo (30 − 4 = 26)', async () => {
    reset();
    const actor = oni({
        pdv: 28,
        max: 30,
    });
    await applyToActor(actor, 4, false, ['ferida'], {
        components: [
            {
                amount: 4,
                types: ['ferida'],
            },
        ],
    });
    assert.equal(actor.system.death.wounds, 4, 'Ferida fica registrada');
    assert.equal(pdvDepois(actor), 26, 'PDV 28 cai para o novo máximo 26');
});
test('Ferida no Oni com PDV abaixo do novo máximo mantém o PDV atual', async () => {
    reset();
    const actor = oni({
        pdv: 10,
        max: 30,
    });
    await applyToActor(actor, 4, false, ['ferida'], {
        components: [
            {
                amount: 4,
                types: ['ferida'],
            },
        ],
    });
    assert.equal(actor.system.death.wounds, 4);
    assert.equal(pdvDepois(actor), 10);
});
