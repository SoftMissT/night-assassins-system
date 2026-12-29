/**
 * Maré Crescente na Última Transfusão (Respiração do Sangue.md L91-L103 e L372): o bônus da faixa de Gotas soma à cura de
 * cada alvo a até 6 m (inclusive o usuário), sem gastar Gotas. A distância é a da grade do Foundry v14
 * (canvas.grid.measurePath(...).distance); o stub de canvas só simula essa API, não prova o Foundry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import {
    bonusMareDoAlvo,
    distanciaNaGrade,
    MARE_RAIO_M,
} from '../module/core/breathing-resources.mjs';
import { formsFor } from '../module/core/breathing.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const ultimaTransfusao = () => formsFor('sangue', 4).find((f) => f.id === 'sangue_10');
const pdvDe = (a) => a.system.resources.pdv.value;
/** Grade simulada: 100 px = 5 m, em linha reta (só o campo `distance` importa para o sistema). */
const gradeSimulada = {
    measurePath: ([p0, p1]) => ({ distance: (Math.abs(p1.x - p0.x) / 100) * 5 }),
};

test('distanciaNaGrade lê o campo distance de measurePath (API v14) e não inventa valor', () => {
    assert.equal(distanciaNaGrade(gradeSimulada, { x: 0, y: 0 }, { x: 60, y: 0 }), 3);
    assert.equal(distanciaNaGrade(undefined, { x: 0, y: 0 }, { x: 60, y: 0 }), null, 'sem grade');
    assert.equal(distanciaNaGrade({}, { x: 0, y: 0 }, { x: 60, y: 0 }), null, 'grade sem measurePath');
    assert.equal(distanciaNaGrade(gradeSimulada, null, { x: 60, y: 0 }), null, 'sem origem');
    assert.equal(distanciaNaGrade({ measurePath: () => ({}) }, { x: 0, y: 0 }, { x: 1, y: 0 }), null, 'sem distance');
});

test('bonusMareDoAlvo: faixa por Gotas e raio de 6 m inclusive; distância não medida não ganha bônus', () => {
    assert.equal(MARE_RAIO_M, 6);
    assert.equal(bonusMareDoAlvo(6, 6), '3d4', 'exatamente 6 m entra');
    assert.equal(bonusMareDoAlvo(6, 6.5), null, 'fora do raio');
    assert.equal(bonusMareDoAlvo(4, 0), '2d4', 'o próprio usuário (0 m) entra');
    assert.equal(bonusMareDoAlvo(3, 2), '1d4');
    assert.equal(bonusMareDoAlvo(1, 2), null, '0-1 Gota não tem bônus');
    assert.equal(bonusMareDoAlvo(7, null), null, 'distância não medida');
});

test('Última Transfusão com 6 Gotas: base + bônus por alvo a até 6 m, uma aplicação por alvo, Gotas intactas', async () => {
    reset();
    canvas.grid = gradeSimulada;
    const user = makeActor({
        name: 'Usuário',
        system: {
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 99, max: 99 } },
            breathingResources: { 'gotas-de-vida': 6 },
            derived: { breathingLevel: 2, breathing: { key: 'sangue' }, attributes: { vit: 3, dex: 2, for: 3, fdv: 4, car: 1, int: 1, sab: 1 } },
        },
    });
    user.getActiveTokens = () => [{ center: { x: 0, y: 0 } }];
    const perto = makeActor({ name: 'Perto', system: { resources: { pdv: { value: 10, max: 50 } } } });
    const longe = makeActor({ name: 'Longe', system: { resources: { pdv: { value: 10, max: 50 } } } });
    game.user.targets = new Set([
        { actor: perto, center: { x: 60, y: 0 } }, // 3 m
        { actor: longe, center: { x: 150, y: 0 } }, // 7,5 m
    ]);
    // Rolagens na ordem: cura base (10), bônus do usuário 0 m (4), bônus do alvo a 3 m (2). O alvo a 7,5 m não rola.
    nextRolls({ total: 10 }, { total: 4 }, { total: 2 });
    await actions.useForm(user, ultimaTransfusao(), 2);
    assert.deepEqual(log.warns, [], 'todos os alvos foram medidos');
    assert.equal(pdvDe(user), 10 + 10 + 4, 'usuário: base 10 + bônus 4');
    assert.equal(pdvDe(perto), 10 + 10 + 2, 'alvo a 3 m: base 10 + bônus 2');
    assert.equal(pdvDe(longe), 10, 'alvo a 7,5 m: fora do raio, não recebe a cura (L362)');
    assert.equal(user.system.breathingResources['gotas-de-vida'], 6, 'a Última Transfusão não gasta Gotas');
    assert.equal(log.rolls.filter((f) => f === '3d4').length, 2, 'bônus de 6 Gotas: 3d4 para o usuário e para o alvo perto');
});

test('Última Transfusão com 0 Gotas: sem bônus de Maré (só a cura base, sem rolagem extra)', async () => {
    reset();
    canvas.grid = gradeSimulada;
    const user = makeActor({
        system: {
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 99, max: 99 } },
            breathingResources: { 'gotas-de-vida': 0 },
            derived: { breathingLevel: 2, breathing: { key: 'sangue' }, attributes: { vit: 3, dex: 2, for: 3, fdv: 4, car: 1, int: 1, sab: 1 } },
        },
    });
    user.getActiveTokens = () => [{ center: { x: 0, y: 0 } }];
    game.user.targets = new Set();
    nextRolls({ total: 10 });
    await actions.useForm(user, ultimaTransfusao(), 2);
    assert.equal(pdvDe(user), 20, 'só a base');
    assert.equal(log.rolls.some((f) => /^\d+d4$/.test(f)), false, 'nenhuma rolagem de Maré');
});

test('Última Transfusão sem cena (sem token nem grade): o usuário ganha o bônus e o aviso diz quem ficou sem medida', async () => {
    reset();
    canvas.grid = undefined;
    const user = makeActor({
        system: {
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 99, max: 99 } },
            breathingResources: { 'gotas-de-vida': 4 },
            derived: { breathingLevel: 2, breathing: { key: 'sangue' }, attributes: { vit: 3, dex: 2, for: 3, fdv: 4, car: 1, int: 1, sab: 1 } },
        },
    });
    const alvo = makeActor({ name: 'Sem Cena', system: { resources: { pdv: { value: 10, max: 50 } } } });
    game.user.targets = new Set([{ actor: alvo }]);
    nextRolls({ total: 10 }, { total: 5 });
    await actions.useForm(user, ultimaTransfusao(), 2);
    assert.equal(pdvDe(user), 10 + 10 + 5, 'o usuário está a 0 m de si mesmo: bônus de 2d4');
    assert.equal(pdvDe(alvo), 10 + 10, 'sem distância, o alvo fica só com a base');
    assert.ok(log.warns.some((m) => m.includes('Sem Cena') && m.includes('sem medir')));
});

test('o raio de 6 m vale para a cura base mesmo com 0 Gotas: alvo além de 6 m não recebe nada', async () => {
    reset();
    canvas.grid = gradeSimulada;
    const user = makeActor({
        system: {
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 99, max: 99 } },
            breathingResources: { 'gotas-de-vida': 0 },
            derived: { breathingLevel: 2, breathing: { key: 'sangue' }, attributes: { vit: 3, dex: 2, for: 3, fdv: 4, car: 1, int: 1, sab: 1 } },
        },
    });
    user.getActiveTokens = () => [{ center: { x: 0, y: 0 } }];
    const longe = makeActor({ name: 'Longe', system: { resources: { pdv: { value: 10, max: 50 } } } });
    game.user.targets = new Set([{ actor: longe, center: { x: 150, y: 0 } }]); // 7,5 m
    nextRolls({ total: 10 });
    await actions.useForm(user, ultimaTransfusao(), 2);
    assert.equal(pdvDe(user), 20, 'o usuário recebe a base');
    assert.equal(pdvDe(longe), 10, 'além de 6 m: sem cura');
    assert.ok(log.infos.some((m) => m.includes('fora de 6 m')));
});
