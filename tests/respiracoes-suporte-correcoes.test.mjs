/**
 * Correções da revisão das Respirações de Suporte: dono da escolha com GM e jogador online, Supressão de Cura, bloqueio
 * de técnica na Última Chance, ordem de gravação na Fadiga do Nível 12, limpeza por combate, recuperar o fôlego fora de
 * combate, ajuda de aliado, custo com Estágio 3 na escolha de nível e desmarcar o treino. Fonte: plans/docs-sistema/02.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, fireHook, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';

// Captura o handler de socket do sistema para responder ao pedido como se fosse o jogador.
const socketHandlers = [];
game.socket.on = (_canal, fn) => socketHandlers.push(fn);
// O stub ignora Hooks.once: guardo o callback de 'ready' e o disparo aqui, como o Foundry faria ao iniciar.
const readyCallbacks = [];
Hooks.once = (nome, fn) => {
    if (nome === 'ready') readyCallbacks.push(fn);
};
const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();
for (const fn of readyCallbacks) fn();
const { STATUS_CHOICE_ANSWER, STATUS_CHOICE_ASK, STATUS_CHOICE_CANCEL } = await import('../module/core/combat.mjs');
const { ULTIMA_CHANCE_CD, recuperacaoResolver, treinoDesmarcar, ultimaChanceBloqueio } = await import(
    '../module/core/respiracoes-suporte.mjs'
);

function caçador(system = {}) {
    const actor = makeActor({
        name: 'Caçador',
        system: {
            level: 1,
            resources: { pdv: { value: 10, max: 50 }, pdr: { value: 5, max: 20 }, folego: { value: 5, max: 5 } },
            derived: {
                breathingLevel: 0,
                attributes: { vit: 2, fdv: 4, dex: 2 },
                suporte: { estagio2: false, estagio3: false, concentracaoAtiva: false, treinoConcluido: false },
            },
            suporte: { treino: {}, recuperacao: {}, concentracao: {}, ofeganteProximoTurno: false },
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

/** Espera o pedido aparecer em log.emits (a Última Chance roda depois de awaits de cálculo). */
async function esperarPedido() {
    for (let i = 0; i < 200; i += 1) {
        const pedido = log.emits.find((e) => e.data?.type === STATUS_CHOICE_ASK);
        if (pedido) return pedido.data;
        await new Promise((r) => setImmediate(r));
    }
    return null;
}

/* ------------------------------------- dono da escolha: jogador online, não o Mestre (L69, revisão) --------------- */

test('Última Chance com GM e jogador online: o pedido vai ao jogador, e a resposta dele vale (L69)', async () => {
    reset();
    combate(1);
    const gm = game.user;
    gm.isGM = true;
    gm.id = 'gm';
    const jogador = { id: 'p1', isGM: false, active: true, name: 'Jogador' };
    game.users.values = () => [gm, jogador];
    try {
        const actor = caçador();
        actor.testUserPermission = (u) => u.id === 'p1' || u.id === 'gm';
        nextRolls({ total: 16, natural: 16 }, { total: 9 }, { total: 4 });
        const feito = actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
        const pedido = await esperarPedido();
        assert.ok(pedido, 'o pedido saiu');
        assert.equal(pedido.toUserId, 'p1', 'vai ao jogador, não ao Mestre (revisão: testUserPermission(GM) é verdadeiro)');
        for (const fn of socketHandlers)
            fn({ type: STATUS_CHOICE_ANSWER, id: pedido.id, userId: 'p1', pick: 'ultima-chance' }, 'p1');
        await feito;
        assert.equal(actor.system.resources.pdv.value, 6, 'recuperou e o dano saiu depois (L73)');
    } finally {
        gm.isGM = false;
        delete game.users.values;
    }
});

test('Última Chance: sem jogador dono, o Mestre responde (ficha de NPC); a recusa segue 0 PDV (L75)', async () => {
    reset();
    combate(1);
    const gm = game.user;
    gm.isGM = true;
    gm.id = 'gm';
    game.users.values = () => [gm];
    try {
        const actor = caçador();
        actor.testUserPermission = () => true;
        answerDialogs(null);
        await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
        assert.equal(actor.system.resources.pdv.value, 0);
        assert.equal(actor.statuses.has('beira_da_morte'), true);
    } finally {
        gm.isGM = false;
        delete game.users.values;
    }
});

/* ------------------------------------------ bloqueio de técnica, Supressão de Cura, ordem da Fadiga ---------------- */

test('Última Chance: Silenciado bloqueia (L71: poder usar Respirações); nenhuma pergunta é feita', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('silenciado');
    // Sem resposta na fila: se a pergunta abrisse, o stub lançaria erro.
    await actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
    assert.equal(actor.system.actions.reacao, false);
    assert.equal(actor.system.resources.pdv.value, 0);
    assert.equal(actor.statuses.has('beira_da_morte'), true);
});

test('Supressão de Cura: a Recuperação não cura PDV, mas o PDR volta (L89; healingReceived)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('supressao_cura');
    nextRolls({ total: 16, natural: 16 }, { total: 9 }, { total: 4 });
    await actions.activateRecuperacao(actor);
    assert.equal(actor.system.resources.pdv.value, 10, 'Supressão de Cura zera a cura do PDV');
    assert.equal(actor.system.resources.pdr.value, 13, 'PDR não é cura de PDV (Supressão não corta PDR)');
});

test('Nível 12: o PDV e o PDR são gravados antes do diálogo da Fadiga; a Fadiga vem depois (L63)', async () => {
    reset();
    combate(1);
    const actor = caçador({ level: 12 });
    actor.statuses.add('fadiga_mental');
    answerDialogs('fadiga_mental');
    nextRolls({ total: 9, natural: 9 }, { total: 60 }, { total: 30 });
    await actions.activateRecuperacao(actor);
    const iPdv = actor.updates.findIndex((u) => 'system.resources.pdv.value' in u);
    const iFadiga = actor.updates.findIndex((u) => 'system.suporte.recuperacao.fadigaSuspensa' in u);
    assert.ok(iPdv >= 0 && iFadiga > iPdv, 'a Fadiga é gravada depois dos recursos');
    assert.equal(actor.system.suporte.recuperacao.fadigaSuspensa, 'fadiga_mental');
});

/* ---------------------------------------------- limpeza por combate e fôlego fora de combate (L61, L62, L63) ------- */

test('deleteCombat limpa o Ofegante marcado, a Fadiga suspensa e o veneno ignorado (L61, L63, L130)', async () => {
    reset();
    const actor = caçador({
        suporte: {
            ofeganteProximoTurno: true,
            recuperacao: { fadigaSuspensa: 'fadiga_mental', venenoIgnorado: true },
            concentracao: {},
            treino: {},
        },
    });
    actor.statuses.add('ofegante');
    await fireHook('deleteCombat', { combatants: [{ actor }] });
    assert.equal(actor.statuses.has('ofegante'), false, 'Ofegante marcado sai');
    assert.equal(actor.system.suporte.ofeganteProximoTurno, false);
    assert.equal(actor.system.suporte.recuperacao.fadigaSuspensa, '');
    assert.equal(actor.system.suporte.recuperacao.venenoIgnorado, false);
});

test('deleteCombat zera o Congelar do Caçador (passives.freeze e o espelho em breathingResources)', async () => {
    reset();
    const actor = caçador({
        passives: { freeze: 3 },
        breathingResources: { congelar: 3 },
    });
    await fireHook('deleteCombat', { combatants: [{ actor }] });
    assert.equal(actor.system.passives.freeze, 0, 'os acúmulos de Congelar saem com o combate');
    assert.equal(actor.system.breathingResources.congelar, 0, 'o espelho do recurso também sai');
});

test('combatStart limpa a Concentração e as marcas do combate anterior (L19, L110)', async () => {
    reset();
    const actor = caçador({
        suporte: {
            ofeganteProximoTurno: true,
            recuperacao: { fadigaSuspensa: 'fadiga_corporal', venenoIgnorado: true, tentouCombate: true, sucessoCombate: true },
            concentracao: { ativa: true, inicioRodada: 1, fdv: 3, descontoRodada: 2 },
            treino: {},
        },
    });
    actor.statuses.add('ofegante');
    await fireHook('combatStart', { combatants: [{ actor }] });
    assert.equal(actor.system.suporte.concentracao.ativa, false);
    assert.equal(actor.system.suporte.recuperacao.tentouCombate, false);
    assert.equal(actor.system.suporte.recuperacao.sucessoCombate, false);
    assert.equal(actor.statuses.has('ofegante'), false);
});

test('recuperar o fôlego fora de combate tira o Ofegante e não gasta Ação Especial (L62)', async () => {
    reset();
    game.combat = { started: false };
    try {
        const actor = caçador();
        actor.statuses.add('ofegante');
        await actions.recuperarFolego(actor);
        assert.equal(actor.statuses.has('ofegante'), false);
        assert.equal(actor.system.actions.especial, false, 'sem combate, sem ação a gastar');
    } finally {
        game.combat = { started: true };
    }
});

test('ajuda de aliado adjacente tira o Ofegante sem gastar a Ação Especial (L62)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('ofegante');
    answerDialogs(true);
    await actions.ajudaDeAliado(actor);
    assert.equal(actor.statuses.has('ofegante'), false);
    assert.equal(actor.system.actions.especial, false);
});

test('ajuda de aliado recusada no diálogo não muda nada (L62)', async () => {
    reset();
    combate(1);
    const actor = caçador();
    actor.statuses.add('ofegante');
    answerDialogs(false);
    await actions.ajudaDeAliado(actor);
    assert.equal(actor.statuses.has('ofegante'), true);
});

/* ------------------------------------------- custo com Estágio 3 na escolha de nível da Forma (L308-L311) ----------- */

test('escolha de nível da Forma mostra e libera o custo com o Estágio 3: nível 4 de 13 PDR vira 10 (L311)', async () => {
    reset();
    combate(2);
    const actor = caçador({
        resources: { pdv: { value: 50, max: 50 }, pdr: { value: 10, max: 20 }, folego: { value: 5, max: 5 } },
        derived: {
            breathingLevel: 4,
            attributes: { vit: 3, fdv: 4, dex: 2 },
            suporte: { estagio2: true, estagio3: true, concentracaoAtiva: false, treinoConcluido: true },
        },
    });
    const form = {
        name: 'Forma de teste',
        available: [
            {
                level: 4,
                cost: 13,
                effect: 'Tipo de Manobra: Ataque\n\nNível 4: Atinge o alvo e recupera 13 PDR. 13 PDR.',
                damage: '',
                action: { keys: ['ataque'], mode: 'and', label: 'Ataque' },
            },
        ],
    };
    let conteudo = '';
    const dialogo = foundry.applications.api.DialogV2;
    const original = dialogo.wait;
    dialogo.wait = async (opcoes) => {
        conteudo = opcoes.content;
        return { level: 4, manual: '', reminders: [], messageMode: '' };
    };
    try {
        await actions.askFormLevel(actor, form);
    } finally {
        dialogo.wait = original;
    }
    assert.match(conteudo, /<span>10 PDR<\/span>/, 'custo mostrado já com o Estágio 3');
    assert.match(conteudo, /<small>Atinge o alvo e recupera 13 PDR\. 10 PDR\.<\/small>/, 'a descrição mostra o custo com desconto');
    const linha = conteudo.match(/<input type="radio" name="level" value="4"([^>]*)>/);
    assert.ok(linha && !linha[1].includes('disabled'), 'nível 4 liberado com 10 PDR');
});

/* ------------------------------------------------------- desmarcar o treino e funções puras (L154, L63, L71) -------- */

test('treino: desmarcar a Cabaça Média também desmarca a Gigante, e o Chá fica (L154)', async () => {
    reset();
    game.user.isGM = true;
    try {
        const actor = caçador({
            suporte: { treino: { cabacaPequena: true, cabacaMedia: true, cabacaGigante: true, cha: true }, recuperacao: {}, concentracao: {}, ofeganteProximoTurno: false },
        });
        await actions.marcarTreinoMansao(actor, 'cabacaMedia', { desmarcar: true });
        assert.deepEqual(actor.system.suporte.treino, { cabacaPequena: true, cabacaMedia: false, cabacaGigante: false, cha: true });
    } finally {
        game.user.isGM = false;
    }
});

test('desmarcar uma etapa desconhecida recusa (L154)', () => {
    assert.match(treinoDesmarcar({}, 'nada').erro, /desconhecida/);
});

test('Silenciado e Atordoado bloqueiam a Última Chance pelo bloqueio de técnica (L71)', () => {
    const dano = { dano: 10, pdvAntes: 10 };
    assert.match(ultimaChanceBloqueio({ ...dano, bloqueioTecnica: 'Silenciado: não pode usar técnica.' }), /Silenciado/);
    assert.equal(ultimaChanceBloqueio({ ...dano, bloqueioTecnica: null }), null);
    assert.equal(ULTIMA_CHANCE_CD, 15);
});

test('Supressão de Cura zera o PDV recuperado; Corrupção o corta pela metade (L89, healingReceived)', () => {
    const base = { total: 20, natural: 12, nivelPersonagem: 1, vit: 2, dadosPdv: 9, pdv: { atual: 10, max: 50 }, pdr: { atual: 0, max: 20 }, dadosPdr: 3, fdv: 2 };
    assert.equal(recuperacaoResolver({ ...base, curar: () => 0 }).pdvGanho, 0);
    // Corrupção: (9 + 2) = 11 → metade arredondada para baixo = 5
    assert.equal(recuperacaoResolver({ ...base, curar: (n) => Math.floor(n / 2) }).pdvGanho, 5);
    assert.equal(recuperacaoResolver(base).pdvGanho, 11);
});

test('deleteCombat limpa os recursos de Respiração, mas preserva as almas ceifadas das Sombras (clearsAt nunca)', async () => {
    reset();
    const { BREATHING_RESOURCE_DEFS } = await import('../module/core/breathing-resources.mjs');
    const defs = Object.values(BREATHING_RESOURCE_DEFS).flatMap((d) => d.resources ?? []);
    const limpaveis = [...new Set(defs.filter((r) => r.clearsAt !== 'nunca').map((r) => r.key))];
    assert.ok(limpaveis.length > 0);
    assert.equal(defs.find((r) => r.key === 'almas-ceifadas')?.clearsAt, 'nunca');
    const actor = caçador({
        breathingResources: {
            ...Object.fromEntries(limpaveis.map((k) => [k, 2])),
            'almas-ceifadas': 7,
            'chave-antiga': 4,
        },
    });
    await fireHook('deleteCombat', { combatants: [{ actor }] });
    const depois = actor.system.breathingResources;
    assert.equal(depois['almas-ceifadas'], 7);
    // Valor explícito, não chave ausente: no Foundry o update de ObjectField com {} mescla e não apaga nada.
    for (const k of limpaveis) assert.equal(depois[k], defs.find((r) => r.key === k).min ?? 0, k);
    assert.equal(depois['chave-antiga'], 0);
});

/* ---------------------------------------------- nomes das Fadigas e prazo da escolha ------------------------------- */

/** Troca o DialogV2.wait durante `fn`. */
async function comDialogo(wait, fn) {
    const dialogo = foundry.applications.api.DialogV2;
    const original = dialogo.wait;
    dialogo.wait = wait;
    try {
        return await fn();
    } finally {
        dialogo.wait = original;
    }
}

test('Nível 12: diálogo e cartão da Fadiga mostram o nome, não o id', async () => {
    reset();
    combate(1);
    const actor = caçador({ level: 12 });
    actor.statuses.add('fadiga_mental');
    actor.statuses.add('fadiga_corporal');
    nextRolls({ total: 9, natural: 9 }, { total: 60 }, { total: 30 });
    let rotulos = [];
    await comDialogo(
        async (opcoes) => {
            rotulos = opcoes.buttons.map((b) => b.label);
            return 'fadiga_mental';
        },
        () => actions.activateRecuperacao(actor)
    );
    assert.deepEqual(rotulos, ['Fadiga Corporal', 'Fadiga Mental', 'Nenhum']);
    const cartoes = log.cards.join('');
    assert.ok(cartoes.includes('Ignora as penalidades de Fadiga Mental'));
    assert.ok(!cartoes.includes('fadiga_mental'));
});

test('prazo vencido: quem pediu manda o cancelamento ao dono da escolha', async (t) => {
    reset();
    combate(1);
    const gm = game.user;
    const antes = { isGM: gm.isGM, id: gm.id, values: game.users.values };
    gm.isGM = true;
    gm.id = 'gm';
    game.users.values = () => [gm, { id: 'p1', isGM: false, active: true, name: 'Jogador' }];
    t.mock.timers.enable({ apis: ['setTimeout'] });
    try {
        const actor = caçador();
        actor.testUserPermission = (u) => u.id === 'p1' || u.id === 'gm';
        const feito = actions.applyToActor(actor, 15, false, ['cortante'], { force: true });
        const pedido = await esperarPedido();
        assert.ok(pedido, 'o pedido saiu');
        t.mock.timers.tick(15000);
        await feito;
        const cancelamento = log.emits.find((e) => e.data?.type === STATUS_CHOICE_CANCEL)?.data;
        assert.deepEqual(cancelamento, { type: STATUS_CHOICE_CANCEL, id: pedido.id, toUserId: 'p1' });
    } finally {
        t.mock.timers.reset();
        gm.isGM = antes.isGM;
        gm.id = antes.id;
        game.users.values = antes.values;
    }
});

test('prazo vencido no cliente do dono: só quem pediu cancela; o diálogo fecha, avisa e a resposta tardia não sai', async () => {
    reset();
    let responder;
    let fechado = 0;
    await comDialogo(
        (opcoes) =>
            new Promise((resolve) => {
                responder = resolve;
                opcoes.render({}, { close: () => (fechado += 1) });
            }),
        async () => {
            const enviar = (data, sender) => socketHandlers.forEach((fn) => fn(data, sender));
            enviar({ type: STATUS_CHOICE_ASK, id: 'e1', toUserId: game.user.id, title: 'Última Chance', ids: ['sim'] }, 'gm');
            const cancelar = { type: STATUS_CHOICE_CANCEL, id: 'e1', toUserId: game.user.id };
            enviar(cancelar, 'intruso');
            assert.equal(fechado, 0, 'outro remetente não cancela');
            enviar(cancelar, 'gm');
            assert.equal(fechado, 1, 'o diálogo fecha');
            assert.ok(log.warns.some((w) => /tempo acabou/i.test(w)));
            responder('sim');
            await new Promise((r) => setImmediate(r));
            assert.ok(!log.emits.some((e) => e.data?.type === STATUS_CHOICE_ANSWER), 'nenhuma resposta depois do prazo');
        }
    );
});
