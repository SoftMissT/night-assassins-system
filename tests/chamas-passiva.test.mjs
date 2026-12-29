/**
 * Testes da passiva da Respiração das Chamas (3º Estilo - Esquentar):
 * Brasas Ardentes (faixas 5/10/20/30/40/50/60 em Oni e Slayer, teste de VIT CD 8+FOR+floor(Nível/2)
 * aos 50 pontos com Atordoado por 1 turno na falha, dano recorrente no início do turno e limpeza
 * no fim do combate) e Fogo Fátuo na arma.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { fireHook, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import {
    flameHeatEffects,
    flameRengokuBonus,
    flameStunCd,
} from '../module/core/status-ticks.mjs';
import { FLAME_HEAT, addFlameHeat, flameTier } from '../module/core/passives.mjs';

const actions = await import('../module/apps/combat-actions.mjs');

function makeChamasUser({ forca = 4, fdv = 3, level = 5 } = {}) {
    const a = makeActor({ name: 'Rengoku' });
    a.id = 'chamas-user';
    a.type = 'slayer';
    a.system.level = level;
    a.system.derived.breathing = { key: 'chamas', name: 'Chamas' };
    a.system.derived.breathingLevel = 3;
    a.system.derived.attributes = {
        ...a.system.derived.attributes,
        for: forca,
        fdv,
    };
    return a;
}

function makeTarget({ id = 'oni-1', name = 'Oni Teste', type = 'oni', vit = 2, heat = 0, isOwner = true } = {}) {
    const t = makeActor({ name, type });
    t.id = id;
    t.type = type;
    t.isOwner = isOwner;
    t.flags = { 'night-assassins': {} };
    t.system.derived.attributes.vit = vit;
    t.system.passives.flameHeat = heat;
    t.system.statusTimers = {};
    t.system.ticks = [];
    t.system.resources.pdv = { value: 100, max: 100 };
    t.getFlag = (scope, key) => t.flags?.[scope]?.[key];
    const origUpdate = t.update.bind(t);
    t.update = async (patch) => {
        for (const [k, v] of Object.entries(patch)) {
            if (k.startsWith('flags.night-assassins.')) {
                const fk = k.slice('flags.night-assassins.'.length);
                t.flags['night-assassins'][fk] = v;
            }
        }
        return origUpdate(patch);
    };
    return t;
}

test('Brasas Ardentes: tabela exata das faixas 5/10/20/30/40/50/60 e fórmulas auxiliares', () => {
    assert.deepEqual(flameHeatEffects(0), {
        points: 0,
        formula: '',
        exhaustion: 0,
        stunTest: false,
        rengokuBonus: false,
    });
    assert.equal(flameHeatEffects(4).formula, '');
    assert.equal(flameHeatEffects(5).formula, '1d8');
    assert.equal(flameHeatEffects(5).exhaustion, 0);
    assert.equal(flameHeatEffects(10).formula, '2d8');
    assert.equal(flameHeatEffects(10).exhaustion, 0);
    assert.equal(flameHeatEffects(20).formula, '3d8');
    assert.equal(flameHeatEffects(20).exhaustion, 1);
    assert.equal(flameHeatEffects(30).formula, '4d8');
    assert.equal(flameHeatEffects(30).exhaustion, 1);
    assert.equal(flameHeatEffects(40).formula, '5d8');
    assert.equal(flameHeatEffects(40).exhaustion, 2);
    assert.equal(flameHeatEffects(50).formula, '6d8');
    assert.equal(flameHeatEffects(50).stunTest, true);
    assert.equal(flameHeatEffects(50).rengokuBonus, false);
    assert.equal(flameHeatEffects(60).formula, '8d8');
    assert.equal(flameHeatEffects(60).rengokuBonus, true);

    assert.equal(flameStunCd(4, 5), 14); // 8 + 4 + floor(5/2)
    assert.equal(flameRengokuBonus(3, 4), 12);
});

test('Brasas Ardentes aplica em Oni e Slayer e respeita !isOwner', async () => {
    reset();
    const atacante = makeChamasUser({ forca: 4, fdv: 3, level: 5 });
    const oni = makeTarget({ id: 'oni-a', name: 'Oni Alfa', type: 'oni', heat: 4 });
    const slayer = makeTarget({ id: 'slayer-a', name: 'Caçador Beta', type: 'slayer', heat: 4 });
    const oniSemDono = makeTarget({
        id: 'oni-gm',
        name: 'Oni do Mestre',
        type: 'oni',
        heat: 0,
        isOwner: false,
    });

    await actions.applyBrasasArdentes(atacante, [oni, slayer, oniSemDono], 1);

    assert.equal(oni.system.passives.flameHeat, 5);
    assert.equal(oni.flags['night-assassins'].flameHeat, 5);
    assert.deepEqual(oni.flags['night-assassins'].flameHeatSource, { for: 4, level: 5, fdv: 3 });

    assert.equal(slayer.system.passives.flameHeat, 5);
    assert.equal(slayer.flags['night-assassins'].flameHeat, 5);

    // Não altera o alvo sem permissão e avisa no chat
    assert.equal(oniSemDono.system.passives.flameHeat, 0);
    assert.ok(log.cards.some((m) => /Queimando/.test(m)));
    assert.ok(log.cards.some((m) => /Oni do Mestre/.test(m) && /Mestre aplica/.test(m)));
});

test('Brasas Ardentes: Exaustão única em 20 e 40 e teste de VIT CD 8+FOR+floor(Nível/2) aos 50 (falha = Atordoado 1 turno)', async () => {
    reset();
    const atacante = makeChamasUser({ forca: 4, fdv: 3, level: 5 }); // CD = 8 + 4 + 2 = 14
    const oni = makeTarget({ id: 'oni-50', name: 'Oni 50', type: 'oni', vit: 2, heat: 19 });

    // 19 -> 20: +1 Exaustão
    await actions.applyBrasasArdentes(atacante, [oni], 1);
    assert.equal(oni.system.death.exhaustion, 1);

    // 20 -> 39: não repete Exaustão
    await actions.applyBrasasArdentes(atacante, [oni], 19);
    assert.equal(oni.system.death.exhaustion, 1);

    // 39 -> 40: +1 Exaustão (total 2)
    await actions.applyBrasasArdentes(atacante, [oni], 1);
    assert.equal(oni.system.death.exhaustion, 2);

    // 40 -> 50: rola teste de VIT contra CD 14. Forçamos falha (total 10 < 14).
    nextRolls({ total: 10 });
    await actions.applyBrasasArdentes(atacante, [oni], 10);
    assert.equal(oni.system.passives.flameHeat, 50);
    assert.ok(oni.statuses.has('atordoado'), 'falha no teste de VIT aplica Atordoado');
    assert.equal(oni.system.statusTimers.atordoado, 1, 'Atordoado dura 1 turno, não 2');
    assert.ok(log.cards.some((m) => /CD <strong>14<\/strong>/.test(m)));

    // 50 -> 60: não repete o teste de VIT
    const rollsBefore = log.rolls.length;
    await actions.applyBrasasArdentes(atacante, [oni], 10);
    assert.equal(oni.system.passives.flameHeat, 60);
    assert.equal(log.rolls.length, rollsBefore, 'não repete o teste de VIT acima de 50');
});

test('Brasas Ardentes: sucesso no teste de VIT aos 50 pontos não aplica Atordoado', async () => {
    reset();
    const atacante = makeChamasUser({ forca: 4, fdv: 3, level: 5 }); // CD 14
    const oni = makeTarget({ id: 'oni-ok', name: 'Oni Resistente', type: 'oni', vit: 3, heat: 49 });

    nextRolls({ total: 14 });
    await actions.applyBrasasArdentes(atacante, [oni], 1);
    assert.equal(oni.system.passives.flameHeat, 50);
    assert.equal(oni.statuses.has('atordoado'), false, 'sucesso na CD não atordoa');
    assert.ok(log.cards.some((m) => /resistiu/.test(m)));
});

test('Brasas Ardentes: dano recorrente de Fogo (1d8..8d8) no início do turno de Oni e Slayer via combatTurnChange', async () => {
    reset();
    actions.registerCombatAutomation();
    const oni = makeTarget({ id: 'oni-turn', name: 'Oni Queimando', type: 'oni', heat: 20 }); // 3d8
    const slayer = makeTarget({ id: 'slayer-turn', name: 'Caçador Queimando', type: 'slayer', heat: 60 }); // 8d8

    const combat = {
        id: 'c1',
        started: true,
        combatants: [{ actor: oni }, { actor: slayer }],
        combatant: { actor: oni },
    };

    // Início do turno do Oni (20 pontos -> 3d8)
    nextRolls({ total: 11 });
    await fireHook(
        'combatTurnChange',
        combat,
        { round: 1, turn: 0, combatantId: 'slayer-turn' },
        { round: 1, turn: 1 }
    );
    assert.equal(oni.system.resources.pdv.value, 89, 'Oni sofreu 11 de Dano de Fogo (3d8)');
    assert.ok(log.cards.some((m) => /Brasas Ardentes \(20\/60\)/.test(m) && /11/.test(m)));

    // Início do turno do Slayer (60 pontos -> 8d8)
    combat.combatant = { actor: slayer };
    nextRolls({ total: 27 });
    await fireHook(
        'combatTurnChange',
        combat,
        { round: 1, turn: 1, combatantId: 'oni-turn' },
        { round: 2, turn: 0 }
    );
    assert.equal(slayer.system.resources.pdv.value, 73, 'Slayer sofreu 27 de Dano de Fogo (8d8)');
    assert.ok(log.cards.some((m) => /Brasas Ardentes \(60\/60\)/.test(m) && /27/.test(m)));
});

test('Fim do combate (deleteCombat) limpa Brasas Ardentes de Oni e Slayer e Fogo Fátuo da arma', async () => {
    reset();
    actions.registerCombatAutomation();
    const oni = makeTarget({ id: 'oni-end', name: 'Oni Fim', type: 'oni', heat: 35 });
    oni.flags['night-assassins'].flameHeat = 35;
    oni.flags['night-assassins'].flameHeatSource = { for: 4, level: 5, fdv: 3 };
    const slayer = makeTarget({ id: 'slayer-end', name: 'Caçador Fim', type: 'slayer', heat: 15 });
    slayer.flags['night-assassins'].flameHeat = 15;
    const arma = { id: 'w-chamas', type: 'weapon', name: 'Nichirin', system: { equipped: true, heat: 40, stoneBreak: 0 } };
    slayer.items = [arma];
    let weaponCleared = false;
    slayer.updateEmbeddedDocuments = async (_type, docs) => {
        for (const d of docs) {
            if (d._id === arma.id && d['system.heat'] === 0) {
                arma.system.heat = 0;
                weaponCleared = true;
            }
        }
    };

    const combat = {
        id: 'c-end',
        started: true,
        combatants: [{ actor: oni }, { actor: slayer }],
    };

    await fireHook('deleteCombat', combat);

    assert.equal(oni.system.passives.flameHeat, 0);
    assert.equal(oni.flags['night-assassins'].flameHeat, 0);
    assert.equal(oni.flags['night-assassins'].flameHeatSource, null);
    assert.equal(slayer.system.passives.flameHeat, 0);
    assert.equal(slayer.flags['night-assassins'].flameHeat, 0);
    assert.equal(weaponCleared, true, 'Fogo Fátuo da arma zerado no fim do combate');
});

test('Fogo Fátuo: addFlameHeat cobre todas as Formas das Chamas e flameTier(60) aplica 2 de dano Concussivo', () => {
    assert.equal(addFlameHeat(0, 'chamas_02'), 4);
    assert.equal(addFlameHeat(0, 'chamas_03'), 5);
    assert.equal(addFlameHeat(0, 'chamas_04'), 4);
    assert.equal(addFlameHeat(0, 'chamas_05'), 6);
    assert.equal(addFlameHeat(0, 'chamas_06'), 7);
    assert.equal(addFlameHeat(0, 'chamas_07'), 5);
    assert.equal(addFlameHeat(0, 'chamas_08'), 5);
    assert.equal(addFlameHeat(0, 'chamas_09'), 8);
    assert.equal(addFlameHeat(57, 'chamas_09'), 60);
    assert.equal(FLAME_HEAT.chamas_09.enemy, 13);
    assert.equal(flameTier(60).selfDamage, 2);
});
