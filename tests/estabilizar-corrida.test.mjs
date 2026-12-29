/**
 * Corrida do Estabilizar (rodada 5, item 1): o pedido do jogador pode chegar ao Mestre antes de o card e a rolagem estarem no
 * registro do Mestre. O Mestre espera o registro. Se ele não chega no prazo, responde com `repetir` e não aplica nada.
 * Também prova a espera pura (esperarEntrada) sem Foundry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import { entradaDaMensagem, esperarEntrada } from '../module/core/damage-registry.mjs';
import { STABILIZE_REQUEST, STABILIZE_RESULT, stabilizeMessage } from '../module/core/combat.mjs';
import { registerStabilizeRelay } from '../module/apps/stabilize-relay.mjs';

const SYSTEM = 'night-assassins';

/* ------------------------------------------------ espera pura do registro (sem Foundry) ------------------------------------------------ */

test('esperarEntrada: devolve a entrada que chega no meio da espera, sem esperar o prazo inteiro', async () => {
    let leituras = 0;
    const entrada = { tipo: 'estabilizar' };
    const dormidas = [];
    const achada = await esperarEntrada(() => (++leituras >= 3 ? entrada : null), {
        tentativas: 10,
        intervaloMs: 150,
        dormir: async (ms) => dormidas.push(ms),
    });
    assert.equal(achada, entrada);
    assert.equal(leituras, 3, 'duas leituras sem entrada, a terceira achou');
    assert.deepEqual(dormidas, [150, 150]);
});

test('esperarEntrada: sem entrada no prazo, devolve null depois de todas as tentativas', async () => {
    let leituras = 0;
    const dormidas = [];
    const achada = await esperarEntrada(
        () => {
            leituras += 1;
            return null;
        },
        { tentativas: 4, intervaloMs: 100, dormir: async (ms) => dormidas.push(ms) }
    );
    assert.equal(achada, null);
    assert.equal(leituras, 5, '4 tentativas com espera, mais a leitura final');
    assert.deepEqual(dormidas, [100, 100, 100, 100]);
});

/* -------------------------------------------- relay do Mestre: o registro chega depois do pedido -------------------------------------------- */

const readyFns = [];
const socketFns = [];
Hooks.once = (nome, fn) => {
    if (nome === 'ready') readyFns.push(fn);
};
game.socket.on = (_canal, fn) => socketFns.push(fn);
registerStabilizeRelay();
for (const fn of readyFns) fn();
const receberPedido = (data, senderId) => socketFns[0](data, senderId);

const roll = { total: 18, dice: [{ results: [{ result: 15, active: true }] }] };
const flagEst = (alvo) => ({ targetUuid: alvo.uuid, prev: 0, rollMessageId: 'r1' });
/** Registro completo do card e da rolagem, como o Mestre grava na criação (createChatMessage). */
const registroCompleto = (alvo, autorId = 'jog1') => ({
    est1: entradaDaMensagem({ flags: { stabilize: flagEst(alvo) }, autorId }),
    r1: entradaDaMensagem({ flags: { registroRolagem: true }, autorId, rolls: [roll] }),
});
function comoMestreAtivo() {
    game.user.isGM = true;
    game.user.id = 'gm1';
    game.users.activeGM = { id: 'gm1', isSelf: true };
}
/** Card do jogador já existente no chat do Mestre (a mensagem chegou; o registro pode não ter chegado). */
function cardNoChat(alvo, autorId = 'jog1') {
    game.messages = {
        get: (id) =>
            id === 'est1'
                ? { id: 'est1', flags: { [SYSTEM]: { stabilize: flagEst(alvo) } }, author: { id: autorId } }
                : null,
    };
}
const pedido = (alvo) => ({ type: STABILIZE_REQUEST, id: 'pedido1', messageId: 'est1', targetUuid: alvo.uuid });
const resultado = () => log.emits.find((e) => e.data?.type === STABILIZE_RESULT)?.data;
const alvoBeiraDaMorte = () => {
    const alvo = makeActor({ isOwner: false, statuses: ['beira_da_morte'], system: { death: { marks: 0 } } });
    alvo.documentName = 'Actor';
    return alvo;
};

test('corrida: o registro chega 300 ms depois do pedido; o Mestre espera, aplica e responde ok ao remetente', async () => {
    reset();
    comoMestreAtivo();
    const alvo = alvoBeiraDaMorte();
    await game.settings.set(SYSTEM, 'damageRegistry', {});
    cardNoChat(alvo);
    setTimeout(() => {
        game.settings.set(SYSTEM, 'damageRegistry', registroCompleto(alvo));
    }, 300);
    await receberPedido(pedido(alvo), 'jog1');
    assert.equal(alvo.statuses.has('estabilizado'), true, 'o sucesso veio do roll registrado (18 contra 12)');
    assert.equal(resultado()?.ok, true);
    assert.equal(resultado()?.userId, 'jog1');
    assert.deepEqual(log.warns, []);
});

test('corrida: sem registro no prazo, o Mestre não aplica e responde repetir (o card oferece Tentar de novo)', async () => {
    reset();
    comoMestreAtivo();
    const alvo = alvoBeiraDaMorte();
    await game.settings.set(SYSTEM, 'damageRegistry', {});
    cardNoChat(alvo);
    await receberPedido(pedido(alvo), 'jog1');
    assert.equal(alvo.statuses.has('estabilizado'), false, 'nada foi aplicado');
    assert.equal(resultado()?.ok, false);
    assert.equal(resultado()?.repetir, true, 'recusa sem gasto: pode tentar de novo');
    assert.equal(resultado()?.userId, 'jog1');
});

test('recusa de autoria não oferece repetir (o pedido não confere; nova tentativa não resolve)', async () => {
    reset();
    comoMestreAtivo();
    const alvo = alvoBeiraDaMorte();
    await game.settings.set(SYSTEM, 'damageRegistry', registroCompleto(alvo, 'jog1'));
    cardNoChat(alvo, 'jog1');
    await receberPedido(pedido(alvo), 'jog2');
    assert.equal(alvo.statuses.has('estabilizado'), false);
    assert.equal(resultado()?.ok, false);
    assert.equal(resultado()?.repetir, false);
});

/* ------------------------------------------------ repetição e texto do resultado ------------------------------------------------ */

const respostas = () => log.emits.filter((e) => e.data?.type === STABILIZE_RESULT).map((e) => e.data);
/** Mesa com registro completo e o livro vazio; `rolagem` troca o d20 registrado. */
async function mesaPronta(rolagem = roll) {
    reset();
    comoMestreAtivo();
    const alvo = alvoBeiraDaMorte();
    const registro = registroCompleto(alvo);
    registro.r1 = entradaDaMensagem({ flags: { registroRolagem: true }, autorId: 'jog1', rolls: [rolagem] });
    await game.settings.set(SYSTEM, 'damageRegistry', registro);
    await game.settings.set(SYSTEM, 'damageLedger', {});
    cardNoChat(alvo);
    return alvo;
}
/** Falha comum: o alvo continua À Beira da Morte e nada muda, então só a reserva e o livro impedem a repetição. */
const falha = { total: 8, dice: [{ results: [{ result: 5, active: true }] }] };

test('dois pedidos simultâneos do mesmo card aplicam uma vez; um terceiro, depois, é recusado pelo livro', async () => {
    const alvo = await mesaPronta(falha);
    await Promise.all([
        receberPedido(pedido(alvo), 'jog1'),
        receberPedido({ ...pedido(alvo), id: 'pedido2' }, 'jog1'),
    ]);
    assert.deepEqual(respostas().map((r) => r.ok).sort(), [false, true]);
    await receberPedido({ ...pedido(alvo), id: 'pedido3' }, 'jog1');
    assert.equal(respostas().filter((r) => r.ok).length, 1);
    assert.match(respostas().at(-1).message, /já foi aplicada/);
});

test('teste que falhou: o Mestre e o jogador leem que falhou e nada mudou', async () => {
    const alvo = await mesaPronta(falha);
    await receberPedido(pedido(alvo), 'jog1');
    assert.equal(alvo.statuses.has('estabilizado'), false);
    assert.match(resultado().message, /falhou, nada muda/);
    assert.ok(log.infos.includes(resultado().message));
});

test('stabilizeMessage: sucesso, falha e 1 natural dizem o resultado real', () => {
    assert.equal(stabilizeMessage('Aki', { success: true, marks: 1, prev: 1 }), 'Aki: estabilizado.');
    assert.equal(
        stabilizeMessage('Aki', { success: true, marks: 0, prev: 1 }),
        'Aki: estabilizado, Marcas de Morte 1 → 0.'
    );
    assert.equal(stabilizeMessage('Aki', { marks: 1, prev: 1 }), 'Aki: a estabilização falhou, nada muda.');
    assert.equal(
        stabilizeMessage('Aki', { marks: 2, prev: 1 }),
        'Aki: a estabilização falhou, Marcas de Morte 1 → 2.'
    );
});
