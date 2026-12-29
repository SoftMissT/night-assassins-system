/**
 * Relay de dano e registro do Mestre com Mestre ativo, sem Mestre e com dois Mestres (item 5), e cabeamento da corrida do
 * livro em applyCardAsGm (item 6). Stubs de Foundry: prova o roteamento e a ordem do sistema, não o comportamento do Foundry.
 * - Sem Mestre ativo: o dono aplica no próprio token pela marca da mensagem; quem não é dono não manda pedido.
 * - Dois Mestres: só o ativo aplica (livro de uso) e só o ativo grava o registro; o não ativo não aplica sozinho.
 * - Estabilizar: o Mestre ativo recalcula pelo registro; o não ativo ignora o pedido.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    answerDialogs,
    clickCard,
    log,
    makeActor,
    makeCartao,
    nextRolls,
    reset,
    setTargets,
} from './helpers/foundry-stubs.mjs';
import { buildDamageCard } from '../module/core/damage-relay.mjs';
import { entradaDaMensagem } from '../module/core/damage-registry.mjs';
import { STABILIZE_REQUEST } from '../module/core/combat.mjs';
import { registrarCriacaoDeCard } from '../module/apps/damage-relay.mjs';
import { registerStabilizeRelay } from '../module/apps/stabilize-relay.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const SYSTEM = 'night-assassins';
const SEL_APLICAR = '[data-nas-apply]';
const pdvDe = (a) => a.system.resources.pdv.value;
const cartaoDeDano = (id = 'dano1') =>
    makeCartao({
        id,
        flags: {
            [SYSTEM]: {
                damageCard: buildDamageCard({ total: 5, parts: [{ amount: 5, types: ['cortante'] }] }),
            },
        },
    });
const botaoAplicar = { nasApply: 'damage' };
const ledgerDoMundo = () => game.settings.get(SYSTEM, 'damageLedger');

/** Usuário que é Mestre e não é o ativo (o outro Mestre da mesa). */
function comoMestreNaoAtivo() {
    game.user.isGM = true;
    game.user.id = 'gm2';
    game.users.activeGM = { id: 'gm1', isSelf: false };
}
/** Usuário que é o Mestre ativo. */
function comoMestreAtivo() {
    game.user.isGM = true;
    game.user.id = 'gm1';
    game.users.activeGM = { id: 'gm1', isSelf: true };
}
/** Jogador (não Mestre). */
function comoJogador(id = 'jog1') {
    game.user.isGM = false;
    game.user.id = id;
}

test('sem Mestre ativo: o dono aplica no próprio token pela marca do card (sem livro de mundo)', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'o dano saiu pelo dono');
    assert.ok(cartao.flags[SYSTEM].applied, 'a marca ficou no card');
    assert.equal(ledgerDoMundo(), null, 'sem Mestre, o livro de mundo não é gravado');
});

test('sem Mestre ativo: aplicar de novo o mesmo card não aplica (marca do card)', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'um só dano');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('sem Mestre ativo: dois cliques antes de a marca gravar aplicam uma vez (reserva síncrona do dono)', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    const gravarOriginal = cartao.update;
    cartao.update = async (dados) => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return gravarOriginal(dados);
    };
    await Promise.all([clickCard(SEL_APLICAR, botaoAplicar, cartao), clickCard(SEL_APLICAR, botaoAplicar, cartao)]);
    assert.equal(pdvDe(a), 15, 'um só dano');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('sem Mestre ativo: card de outro autor (marca recusada) aplica uma vez na sessão, e o segundo clique avisa', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    cartao.update = async () => {
        throw new Error('card de outro autor (teste)');
    };
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'aplicou mesmo sem marca (aviso ao jogador)');
    assert.ok(log.warns.some((m) => m.includes('o card é de outro autor')));
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'a sessão guarda a chave: o segundo clique não aplica');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('sem Mestre ativo: quem não é dono do token não manda pedido e avisa que não há Mestre', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const alheio = makeActor({ isOwner: false, system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(alheio);
    await clickCard(SEL_APLICAR, botaoAplicar, cartaoDeDano());
    assert.equal(pdvDe(alheio), 20, 'nada aplicado');
    assert.equal(log.emits.length, 0, 'nenhum pedido saiu pelo socket');
    assert.ok(log.warns.some((m) => m.includes('Sem Mestre ativo')));
});

test('sem Mestre ativo: o registro do Mestre não grava nada (nenhum Mestre online para gravar)', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const card = cartaoDeDano().flags[SYSTEM].damageCard;
    await registrarCriacaoDeCard({ id: 'm1', flags: { [SYSTEM]: { damageCard: card } }, author: { id: 'jog1' } });
    assert.equal(game.settings.get(SYSTEM, 'damageRegistry'), null);
});

test('dois Mestres: o não ativo não aplica o card sozinho (o livro e a marca seriam de outro), e avisa', async () => {
    reset();
    comoMestreNaoAtivo();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 20, 'o Mestre não ativo não aplica');
    assert.equal(cartao.flags[SYSTEM].applied, undefined, 'nenhuma marca de card');
    assert.equal(ledgerDoMundo(), null, 'nenhum livro de mundo');
    assert.equal(log.emits.length, 0);
    assert.ok(log.warns.some((m) => m.includes('o Mestre ativo é outro usuário')));
});

test('dois Mestres: o ativo aplica pelo livro de mundo, e um segundo clique no mesmo card não aplica', async () => {
    reset();
    comoMestreAtivo();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'o ativo aplicou');
    // Chave do livro: card + grupo da ação ("dano") + uuid do alvo com o ponto trocado (relayLedgerKey).
    const chave = `dano1|dano|${a.uuid.replaceAll('.', '~')}`;
    assert.equal(ledgerDoMundo()?.[chave], true, 'o livro de mundo guarda a aplicação');
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'o segundo clique não aplica');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('corrida do livro (item 6): dois cliques no mesmo tick do Mestre ativo aplicam uma vez', async () => {
    reset();
    comoMestreAtivo();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await Promise.all([clickCard(SEL_APLICAR, botaoAplicar, cartao), clickCard(SEL_APLICAR, botaoAplicar, cartao)]);
    assert.equal(pdvDe(a), 15, 'uma aplicação de 5, não duas');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')), 'o segundo clique avisa');
});

test('registro do Mestre: só o ativo grava o pedido do card de dano; o não ativo não grava', async () => {
    reset();
    const card = buildDamageCard({ total: 5, parts: [{ amount: 5, types: ['cortante'] }] });
    const msg = { id: 'm1', flags: { [SYSTEM]: { damageCard: card } }, author: { id: 'jog1' } };
    comoMestreNaoAtivo();
    await registrarCriacaoDeCard(msg);
    assert.equal(game.settings.get(SYSTEM, 'damageRegistry'), null, 'o não ativo não grava');
    comoMestreAtivo();
    await registrarCriacaoDeCard(msg);
    const reg = game.settings.get(SYSTEM, 'damageRegistry');
    assert.equal(reg?.m1?.tipo, 'dano', 'o ativo grava');
    assert.equal(reg.m1.autorId, 'jog1');
});

/* ---------------------------- Estabilizar: o Mestre ativo recalcula pelo registro; o não ativo ignora ---------------------------- */

const readyFns = [];
const socketFns = [];
Hooks.once = (nome, fn) => {
    if (nome === 'ready') readyFns.push(fn);
};
game.socket.on = (_canal, fn) => socketFns.push(fn);
registerStabilizeRelay();
for (const fn of readyFns) fn();
const receberPedido = (data, senderId) => socketFns[0](data, senderId);

/** Registro e card de um Estabilizar: o rolamento do jogador (natural 15, total 18 contra CD 12). */
async function pedidoDeEstabilizar({ alvo, senderId = 'jog1' }) {
    const flagEst = { targetUuid: alvo.uuid, prev: 0, rollMessageId: 'r1' };
    const roll = { total: 18, dice: [{ results: [{ result: 15, active: true }] }] };
    const registro = {
        ...Object.fromEntries(
            Object.entries({
                est1: entradaDaMensagem({ flags: { stabilize: flagEst }, autorId: senderId }),
                r1: entradaDaMensagem({ flags: { registroRolagem: true }, autorId: senderId, rolls: [roll] }),
            })
        ),
    };
    game.user.isGM = true;
    await game.settings.set(SYSTEM, 'damageRegistry', registro);
    game.messages = {
        get: (id) => (id === 'est1' ? { id: 'est1', flags: { [SYSTEM]: { stabilize: flagEst } }, author: { id: senderId } } : null),
    };
    return { type: STABILIZE_REQUEST, id: 'pedido1', messageId: 'est1', targetUuid: alvo.uuid };
}

test('Estabilizar, Mestre ativo: aplica o resultado recalculado pelo registro do card', async () => {
    reset();
    comoMestreAtivo();
    // Estabilizar só age sobre quem está À Beira da Morte (applyStabilizeResult).
    const alvo = makeActor({ isOwner: false, statuses: ['beira_da_morte'], system: { death: { marks: 0 } } });
    alvo.documentName = 'Actor';
    const pedido = await pedidoDeEstabilizar({ alvo });
    comoMestreAtivo();
    await receberPedido(pedido, 'jog1');
    assert.equal(alvo.statuses.has('estabilizado'), true, 'o sucesso veio do roll registrado (18 contra 12)');
    assert.deepEqual(log.warns, []);
});

test('Estabilizar, Mestre não ativo: ignora o pedido (não aplica e não avisa)', async () => {
    reset();
    comoMestreAtivo();
    const alvo = makeActor({ isOwner: false, system: { death: { marks: 0 } } });
    alvo.documentName = 'Actor';
    const pedido = await pedidoDeEstabilizar({ alvo });
    comoMestreNaoAtivo();
    await receberPedido(pedido, 'jog1');
    assert.equal(alvo.statuses.has('estabilizado'), false);
    assert.deepEqual(log.warns, []);
});

test('Estabilizar, Mestre ativo: remetente que não é o autor do card é recusado sem aplicar', async () => {
    reset();
    comoMestreAtivo();
    const alvo = makeActor({ isOwner: false, system: { death: { marks: 0 } } });
    alvo.documentName = 'Actor';
    const pedido = await pedidoDeEstabilizar({ alvo });
    comoMestreAtivo();
    await receberPedido(pedido, 'outro');
    assert.equal(alvo.statuses.has('estabilizado'), false);
    assert.ok(log.warns.some((m) => m.includes('não confere com o autor')));
});

test('dano em dobro (ordem 1): o dono aplica sem Mestre; o Mestre ativo clica no mesmo card e não aplica de novo', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15);
    comoMestreAtivo();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'o Mestre não aplica de novo (marca do card)');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('dano em dobro (ordem 2): o Mestre ativo aplica pelo livro; o dono no mesmo card não aplica de novo', async () => {
    reset();
    comoMestreAtivo();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    setTargets(a);
    const cartao = cartaoDeDano();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15);
    comoJogador();
    await clickCard(SEL_APLICAR, botaoAplicar, cartao);
    assert.equal(pdvDe(a), 15, 'o dono não aplica de novo (livro de mundo)');
    assert.ok(log.warns.some((m) => m.includes('já foi aplicado')));
});

test('Estabilizar sem Mestre ativo: quem não é dono do alvo recebe o botão do Mestre e nada é emitido', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const atacante = makeActor({ name: 'Ator' });
    const alvo = makeActor({ name: 'Alvo', isOwner: false, statuses: ['beira_da_morte'], system: { death: { marks: 0 } } });
    setTargets(alvo);
    answerDialogs('vit');
    nextRolls({ total: 15, natural: 15 });
    await actions.stabilize(atacante);
    assert.equal(log.emits.length, 0, 'nenhum pedido pelo socket sem Mestre ativo');
    assert.ok(log.cards.at(-1).includes('data-nas-stabilize-apply'), 'o botão do Mestre fica no card');
    assert.equal(alvo.statuses.has('estabilizado'), false);
});

test('Estabilizar sem Mestre ativo: o dono do alvo aplica localmente (Estabilizado) e nada é emitido', async () => {
    reset();
    comoJogador();
    game.users.activeGM = null;
    const atacante = makeActor({ name: 'Ator' });
    const alvo = makeActor({ name: 'Alvo', statuses: ['beira_da_morte'], system: { death: { marks: 0 } } });
    setTargets(alvo);
    answerDialogs('vit');
    nextRolls({ total: 15, natural: 15 });
    await actions.stabilize(atacante);
    assert.equal(alvo.statuses.has('estabilizado'), true);
    assert.equal(log.emits.length, 0);
});
