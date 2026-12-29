/**
 * Ligações da revisão final das Respirações de Suporte: Última Chance com falha (cai a 0 PDV, Reação gasta, sem
 * repetição), dano que não é ataque sem pergunta, Fadiga da Última Chance gravada depois do dano, Autocontrole Celular
 * com Vantagem na rolagem (2d20kh1), e o treino completo marcado pelo Mestre. Fonte: plans/docs-sistema/02.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';

// O stub ignora Hooks.once: o callback de 'ready' é disparado aqui, como o Foundry faria ao iniciar.
const readyCallbacks = [];
Hooks.once = (nome, fn) => {
    if (nome === 'ready') readyCallbacks.push(fn);
};
const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();
for (const fn of readyCallbacks) fn();

function caçador(system = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 1,
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 5, max: 20 }, folego: { value: 5, max: 5 } },
            derived: { breathingLevel: 0, attributes: { vit: 2, fdv: 4, dex: 2 }, suporte: {} },
            suporte: { treino: {}, recuperacao: {}, concentracao: {}, ofeganteProximoTurno: false },
            ...system,
        },
    });
    actor.id = `id-${actor.uuid}`;
    actor.testUserPermission = () => true;
    return actor;
}

const combate = (round) => {
    game.combat.round = round;
    game.combat.combatant = null;
};

/** Espera uma condição ficar verdadeira (as ações fire-and-forget terminam depois do await principal). */
async function esperar(condicao) {
    for (let i = 0; i < 200; i += 1) {
        if (condicao()) return true;
        await new Promise((r) => setImmediate(r));
    }
    return false;
}

test('Última Chance com rolagem abaixo de 15: cai a 0 PDV, a Reação é gasta e não há nova tentativa no combate (L69, L71, L75)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    answerDialogs('ultima-chance');
    nextRolls({ total: 12, natural: 12 });
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    assert.equal(actor.system.resources.pdv.value, 0, 'falhou: segue a regra de 0 PDV (L75)');
    assert.equal(actor.statuses.has('beira_da_morte'), true);
    assert.equal(actor.system.actions.reacao, true, 'a Reação foi gasta na tentativa (L71)');
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, true);
    assert.ok(!actor.system.suporte.recuperacao.sucessoCombate, 'falha não consome o sucesso');
    // Segundo dano no mesmo combate: não há mais pergunta (sem resposta na fila, o stub lançaria erro).
    await actions.applyToActor(actor, 5, false, ['cortante'], { force: true });
});

test('dano que não é ataque (ficha, Brasas) não oferece a Última Chance: nenhuma pergunta (L69)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    // Sem resposta na fila: se a pergunta abrisse, o stub lançaria erro.
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true, naoEAtaque: true });
    assert.equal(actor.system.resources.pdv.value, 0);
    assert.equal(actor.system.actions.reacao, false, 'nada foi gasto');
});

test('Última Chance com sucesso e Nível 12: a Fadiga é escolhida depois do dano, sem segurar a aplicação (L63, L73)', async () => {
    reset();
    combate(1);
    const actor = caçador({ level: 12 });
    actor.statuses.add('fadiga_mental');
    answerDialogs('ultima-chance', 'fadiga_mental');
    // Teste 1d20 + FDV (16 ≥ 15), depois os dados do Nível 12: 11d12 e 7d8.
    nextRolls({ total: 16, natural: 16 }, { total: 60 }, { total: 30 });
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    // PDV 10 + 60 + VIT 2 = 72 → teto 50; o dano de 15 sai depois: 35.
    assert.equal(actor.system.resources.pdv.value, 35, 'a recuperação veio antes do dano (L73)');
    const ok = await esperar(() => actor.system.suporte.recuperacao.fadigaSuspensa === 'fadiga_mental');
    assert.equal(ok, true, 'a Fadiga foi escolhida depois do dano (L63)');
});

test('Autocontrole Celular: o teste de VIT do Venenoso sai com Vantagem, 2d20kh1 (L57)', async () => {
    reset();
    combate(1);
    const actor = caçador({ resources: { pdv: { value: 50, max: 50 }, pdr: { value: 5, max: 20 }, folego: { value: 5, max: 5 } } });
    nextRolls({ total: 8, natural: 8 });
    await actions.applyToActor(actor, 10, false, ['venenoso'], { force: true, cd: 14 });
    const ok = await esperar(() => log.rolls.some((f) => f.startsWith('2d20kh1')));
    assert.equal(ok, true, 'a rolagem de VIT usou Vantagem (L57)');
});

test('treino completo pela macro: as três Cabaças marcadas de uma vez, o Chá fica como estava (L268)', async () => {
    reset();
    game.user.isGM = true;
    try {
        const actor = caçador({ suporte: { treino: { cha: true }, recuperacao: {}, concentracao: {}, ofeganteProximoTurno: false } });
        await actions.marcarTreinoMansao(actor, 'completo');
        assert.deepEqual(actor.system.suporte.treino, {
            cabacaPequena: true,
            cabacaMedia: true,
            cabacaGigante: true,
            cha: true,
        });
    } finally {
        game.user.isGM = false;
    }
});
