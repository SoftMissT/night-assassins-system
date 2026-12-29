/**
 * Ligação das Respirações de Suporte com o Foundry (combat-actions.mjs), com os stubs de tests/helpers/foundry-stubs.mjs.
 * Prova que cada gatilho escreve o estado certo. Não prova o Foundry: a prova ao vivo é outra etapa.
 * Fonte: plans/docs-sistema/02 - Combate/Respirações de Suporte/ (linhas citadas em cada teste).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, fireHook, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

/** Caçador de teste: dono, com os campos de suporte (padrões do DataModel). */
function caçador(system = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 1,
            resources: {
                pdv: { value: 10, max: 50 },
                pdr: { value: 5, max: 20 },
                folego: { value: 5, max: 5 },
            },
            derived: {
                breathingLevel: 0,
                attributes: { vit: 2, fdv: 4, dex: 2 },
                suporte: { estagio2: false, estagio3: false, concentracaoAtiva: false, treinoConcluido: false },
            },
            suporte: {
                treino: {},
                recuperacao: {},
                concentracao: {},
                ofeganteProximoTurno: false,
            },
            ...system,
        },
    });
    actor.id = `id-${actor.uuid}`;
    actor.testUserPermission = () => true;
    return actor;
}

const combate = (round, combatant = null) => {
    game.combat.round = round;
    game.combat.combatant = combatant;
};

/* ---------------------------------------- Respiração da Recuperação (L19-L21, L25-L51, L59-L63) ------------------ */

test('Recuperação, sucesso: gasta a Ação Especial e recupera PDV (dados + VIT) e PDR (dados + FDV) até o teto (L19, L25-L27)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    nextRolls({ total: 16, natural: 12 }, { total: 9 }, { total: 4 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.actions.especial, true, 'Ação Especial gasta');
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, true);
    assert.equal(actor.system.suporte.recuperacao.sucessoCombate, true, 'único sucesso do combate (L19)');
    assert.equal(actor.system.resources.pdv.value, 10 + 9 + 2, '2d8 (9) + VIT 2 (L25)');
    assert.equal(actor.system.resources.pdr.value, 5 + 4 + 4, '1d6 (4) + FDV 4 (L25)');
});

test('Recuperação, falha: a Ação Especial sai, nada é recuperado e a tentativa conta (L19)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    nextRolls({ total: 13, natural: 13 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.actions.especial, true, 'falha também gasta a Especial (L19)');
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, true);
    assert.ok(!actor.system.suporte.recuperacao.sucessoCombate, 'falha não consome o sucesso (L19)');
    assert.equal(actor.system.resources.pdv.value, 10);
    assert.equal(actor.system.resources.pdr.value, 5);
});

test('Recuperação: o único sucesso do combate recusa antes de rolar (L19)', async () => {
    reset();
    combate(1);
    const actor = caçador({ suporte: { recuperacao: { sucessoCombate: true } } });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.actions.especial, false, 'recusa antes de gastar');
    assert.equal(log.rolls.length, 0, 'sem rolagem');
    assert.ok(log.warns.some((w) => /um sucesso por combate/.test(w)));
});

test('Recuperação: Ofegante impede de ativar e nada é gasto (L83)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('ofegante');
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.actions.especial, false);
    assert.equal(log.rolls.length, 0);
});

test('Recuperação, Nível 4: sucesso remove Sangramento e Hemorragia e os ticks deles (L59)', async () => {
    reset();
    combate(1);
    const actor = caçador({
        level: 4,
        ticks: [
            { id: 'sangramento', formula: '1d4', turns: 2, source: '' },
            { id: 'hemorragia', formula: '1d4', turns: 2, source: '' },
            { id: 'envenenado', formula: '1d4', turns: 2, source: '' },
        ],
    });
    actor.statuses.add('sangramento');
    actor.statuses.add('hemorragia');
    nextRolls({ total: 14, natural: 14 }, { total: 20 }, { total: 10 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.statuses.has('sangramento'), false, 'L59');
    assert.equal(actor.statuses.has('hemorragia'), false, 'L59');
    assert.deepEqual(actor.system.ticks.map((t) => t.id), ['envenenado'], 'só os ticks de Sangramento saem');
    assert.ok(log.cards.some((c) => c.includes('Remove Sangramento e Hemorragia.')));
});

test('Recuperação, Nível 4: o cartão só cita o que foi removido (nada, ou só um dos dois)', async () => {
    for (const [status, esperado] of [[null, null], ['hemorragia', 'Remove Hemorragia.']]) {
        reset();
        combate(1);
        const actor = caçador({ level: 4 });
        if (status) actor.statuses.add(status);
        nextRolls({ total: 14, natural: 14 }, { total: 20 }, { total: 10 });
        await actions.activateRecuperacao(actor);
        const cartoes = log.cards.join('');
        if (esperado) assert.ok(cartoes.includes(esperado));
        else assert.ok(!cartoes.includes('Remove '), 'sem status, sem frase de remoção');
    }
});

test('Recuperação, Nível 8: o veneno do próximo início de turno não dói uma vez e o status fica (L61)', async () => {
    reset();
    combate(1);
    const actor = caçador({
        level: 8,
        ticks: [{ id: 'envenenado', formula: '1d4', turns: 2, source: '' }],
    });
    actor.statuses.add('envenenado');
    nextRolls({ total: 12, natural: 12 }, { total: 30 }, { total: 15 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.suporte.recuperacao.venenoIgnorado, true, 'marca gravada (L61)');
    const pdvAntes = actor.system.resources.pdv.value;
    // Início do próprio turno: o veneno (1d4) não é rolado nem aplicado; sem rolagem extra na fila.
    await fireHook(
        'combatTurnChange',
        { round: 2, combatant: { actor } },
        { round: 1, turn: 0 },
        { round: 2, turn: 1 }
    );
    assert.equal(actor.system.resources.pdv.value, pdvAntes, 'nenhum dano de veneno neste início de turno');
    assert.equal(actor.statuses.has('envenenado'), true, 'o status não sai (L61)');
    assert.equal(actor.system.suporte.recuperacao.venenoIgnorado, false, 'a marca é consumida');
});

test('Recuperação, Nível 12: sucesso escolhe uma Fadiga que o personagem possui; ela sai das penalidades até o próximo turno (L63)', async () => {
    reset();
    combate(1);
    const actor = caçador({ level: 12 });
    actor.statuses.add('fadiga_mental');
    answerDialogs('fadiga_mental');
    nextRolls({ total: 9, natural: 9 }, { total: 60 }, { total: 30 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.suporte.recuperacao.fadigaSuspensa, 'fadiga_mental', 'penalidades ignoradas (L63)');
    assert.equal(actor.statuses.has('fadiga_mental'), true, 'a condição permanece (L63)');
    await fireHook(
        'combatTurnChange',
        { round: 2, combatant: { actor } },
        { round: 1, turn: 0 },
        { round: 2, turn: 1 }
    );
    assert.equal(actor.system.suporte.recuperacao.fadigaSuspensa, '', 'suspensão acaba no início do próximo turno (L63)');
});

test('Recuperação, Fadiga Espiritual: a recuperação de PDR com o crítico cai à metade, arredondada para baixo (L21, L87)', async () => {
    reset();
    combate(1);
    const actor = caçador({ level: 1, derived: { breathingLevel: 4, attributes: { vit: 2, fdv: 2, dex: 2 }, suporte: {} }, resources: { pdv: { value: 10, max: 50 }, pdr: { value: 0, max: 40 }, folego: { value: 5, max: 5 } } });
    actor.statuses.add('fadiga_espiritual');
    nextRolls({ total: 20, natural: 20 }, { total: 9 }, { total: 3 });
    await actions.activateRecuperacao(actor);
    // PDR bruto = 3 (dados) + 2 (FDV) + 2×4 (crítico, NR 4) = 13 → metade arredondada para baixo = 6
    assert.equal(actor.system.resources.pdr.value, 6, 'metade do total com o crítico (L87)');
    assert.equal(actor.system.resources.pdv.value, 10 + 9 + 2, 'PDV não cai à metade (L87)');
});

/* -------------------------------------------------------------- Última Chance (Reação, L69-L77) ------------------------- */

test('Última Chance aceita: recupera antes do dano, e o ataque que zeraria o PDV não derruba (L69, L73)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    answerDialogs('ultima-chance');
    nextRolls({ total: 16, natural: 16 }, { total: 9 }, { total: 4 });
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    // PDV 10 + 2d8 (9) + VIT 2 = 21; dano 15 → 6, acima de 0, consciente (L73)
    assert.equal(actor.system.resources.pdv.value, 6);
    assert.equal(actor.statuses.has('beira_da_morte'), false, 'não cai À Beira da Morte');
    assert.equal(actor.system.actions.reacao, true, 'Reação gasta (L71)');
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, true, 'tentativa gravada (L71)');
    assert.equal(actor.system.suporte.recuperacao.sucessoCombate, true, 'consome a única Recuperação do combate (L73)');
    assert.equal(actor.system.resources.pdr.value, 5 + 4 + 4, 'PDR recuperado (L73)');
});

test('Última Chance recusada: o ataque segue as regras de 0 PDV e cai À Beira da Morte (L75)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    answerDialogs(null);
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    assert.equal(actor.system.resources.pdv.value, 0);
    assert.equal(actor.statuses.has('beira_da_morte'), true, 'regra normal de 0 PDV (L75)');
    assert.equal(actor.system.actions.reacao, false, 'recusada não gasta a Reação');
});

test('Última Chance: depois de tentar a Recuperação no combate, não é oferecida (L71)', async () => {
    reset();
    combate(1);
    const actor = caçador({ suporte: { recuperacao: { tentouCombate: true }, treino: {}, concentracao: {}, ofeganteProximoTurno: false } });
    // Sem resposta na fila: se o diálogo abrisse, o stub lançaria erro e o teste falharia.
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    assert.equal(actor.system.resources.pdv.value, 0);
    assert.equal(actor.statuses.has('beira_da_morte'), true);
});

/* ------------------------------------------------------------- Concentração Total (L92-L130, L291-L292) --------------- */

test('Concentração: ativa no próprio turno com NR 3 e gasta a Ação Especial (L92, L101)', async () => {
    reset();
    const actor = caçador({ level: 5, derived: { breathingLevel: 3, attributes: { vit: 2, fdv: 4, dex: 2 }, suporte: {} } });
    combate(2, { actor });
    await actions.activateConcentracao(actor);
    assert.equal(actor.system.suporte.concentracao.ativa, true);
    assert.equal(actor.system.suporte.concentracao.inicioRodada, 2);
    assert.equal(actor.system.suporte.concentracao.fdv, 4, 'duração em FDV rodadas (L102)');
    assert.equal(actor.system.actions.especial, true);
});

test('Concentração: recusa fora do próprio turno e depois de outra ação (L101)', async () => {
    reset();
    const actor = caçador({ level: 5, derived: { breathingLevel: 3, attributes: { vit: 2, fdv: 4, dex: 2 }, suporte: {} } });
    const outro = caçador();
    combate(2, { actor: outro });
    await actions.activateConcentracao(actor);
    assert.ok(!actor.system.suporte.concentracao.ativa, 'fora do próprio turno');
    combate(2, { actor });
    actor.system.actions.ataque = true;
    await actions.activateConcentracao(actor);
    assert.ok(!actor.system.suporte.concentracao.ativa, 'antes de qualquer outra ação (L101)');
});

test('Concentração: PDR a 0 encerra de imediato, sem Exaustão, e deixa Ofegante até o próximo turno (L128-L130)', async () => {
    reset();
    combate(1);
    const actor = caçador({ suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 4 }, ofeganteProximoTurno: false, treino: {}, recuperacao: {} } });
    actor.system.resources.pdr.value = 0;
    await fireHook('updateActor', actor, { system: { resources: { pdr: { value: 0 } } } });
    assert.equal(actor.system.suporte.concentracao.ativa, false, 'termina de imediato (L128)');
    assert.equal(actor.statuses.has('ofegante'), true, 'Ofegante (L130)');
    assert.equal(actor.system.suporte.ofeganteProximoTurno, true, 'sai no início do próximo turno (L130)');
    assert.equal(actor.system.death.exhaustion, 0, 'sem Exaustão no esgotamento (L122 só vale na duração)');
});

test('Concentração: a duração em rodadas termina no início do turno seguinte e dá 1 Exaustão (L102, L122)', async () => {
    reset();
    const actor = caçador({ suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 2 }, ofeganteProximoTurno: false, treino: {}, recuperacao: {} } });
    combate(2, { actor });
    await fireHook('combatTurnChange', { round: 2, combatant: { actor } }, { round: 1, turn: 0 }, { round: 2, turn: 1 });
    assert.equal(actor.system.suporte.concentracao.ativa, true, 'segunda rodada ainda ativa (L102)');
    combate(3, { actor });
    await fireHook('combatTurnChange', { round: 3, combatant: { actor } }, { round: 2, turn: 0 }, { round: 3, turn: 1 });
    assert.equal(actor.system.suporte.concentracao.ativa, false);
    assert.equal(actor.system.death.exhaustion, 1, '+1 Nível de Exaustão pela duração (L122)');
});

test('Concentração, Estágio 3: o fim pela duração não dá Exaustão (L291)', async () => {
    reset();
    const actor = caçador({
        suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 2 }, ofeganteProximoTurno: false, treino: {}, recuperacao: {} },
        derived: { breathingLevel: 4, attributes: { vit: 2, fdv: 2, dex: 2 }, suporte: { estagio3: true } },
    });
    combate(3, { actor });
    await fireHook('combatTurnChange', { round: 3, combatant: { actor } }, { round: 2, turn: 0 }, { round: 3, turn: 1 });
    assert.equal(actor.system.suporte.concentracao.ativa, false);
    assert.equal(actor.system.death.exhaustion, 0, 'Estágio 3 não sofre a Exaustão do encerramento normal (L291)');
});

test('Concentração: Ofegante de outra fonte encerra a técnica sem Exaustão (L104)', async () => {
    reset();
    const actor = caçador({ suporte: { concentracao: { ativa: true, inicioRodada: 1, fdv: 4 }, ofeganteProximoTurno: false, treino: {}, recuperacao: {} } });
    await fireHook('createActiveEffect', { parent: actor, statuses: new Set(['ofegante']) });
    assert.equal(actor.system.suporte.concentracao.ativa, false, 'encerra (L104)');
    assert.equal(actor.system.death.exhaustion, 0);
});

test('Ofegante do fim da Concentração sai no início do próximo turno (L130)', async () => {
    reset();
    const actor = caçador({ suporte: { ofeganteProximoTurno: true, concentracao: {}, treino: {}, recuperacao: {} } });
    actor.statuses.add('ofegante');
    combate(2, { actor });
    await fireHook('combatTurnChange', { round: 2, combatant: { actor } }, { round: 1, turn: 0 }, { round: 2, turn: 1 });
    assert.equal(actor.statuses.has('ofegante'), false);
    assert.equal(actor.system.suporte.ofeganteProximoTurno, false);
});

test('Recuperar o fôlego: a Ação Especial tira o Ofegante (L62)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('ofegante');
    await actions.recuperarFolego(actor);
    assert.equal(actor.statuses.has('ofegante'), false, 'Ofegante removido (L62)');
    assert.equal(actor.system.actions.especial, true, 'a remoção usa a Ação Especial (L62)');
});

/* ------------------------------------------------- Treinamento da Mansão Borboleta (L154, Mestre) ------------------- */

test('Treino da Mansão Borboleta: só o Mestre marca, e as Cabaças seguem a ordem (L154)', async () => {
    reset();
    const actor = caçador();
    await actions.marcarTreinoMansao(actor, 'cabacaPequena');
    assert.equal(actor.updates.length, 0, 'jogador não marca (guarda de GM)');
    assert.ok(log.warns.some((w) => /Somente o Mestre/.test(w)));
    game.user.isGM = true;
    await actions.marcarTreinoMansao(actor, 'cabacaMedia');
    assert.equal(actor.updates.length, 0, 'Cabaça Média antes da Pequena recusa (L154)');
    await actions.marcarTreinoMansao(actor, 'cabacaPequena');
    assert.equal(actor.system.suporte.treino.cabacaPequena, true);
    await actions.marcarTreinoMansao(actor, 'cabacaMedia');
    assert.equal(actor.system.suporte.treino.cabacaMedia, true);
    game.user.isGM = false;
});

/* ------------------------------------------------------------------ Reset por combate (L19, L71, L73, L110) ---------- */

test('combatStart zera a tentativa, o sucesso e o desconto da Concentração (L19, L71, L110)', async () => {
    reset();
    const actor = caçador({
        suporte: {
            recuperacao: { tentouCombate: true, sucessoCombate: true },
            concentracao: { descontoRodada: 3 },
            treino: {},
            ofeganteProximoTurno: false,
        },
    });
    await fireHook('combatStart', { combatants: [{ actor }] });
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, false);
    assert.equal(actor.system.suporte.recuperacao.sucessoCombate, false);
    assert.equal(actor.system.suporte.concentracao.descontoRodada, 0);
});

/* ------------------------------------------- Gatilho das Formas (custo) não exercido aqui: ver o relatório ------------ */
