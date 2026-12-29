/**
 * Sacrifício Escarlate (Modo II, Respiração do Sangue.md L382-L396): o custo em PDV é cobrado uma vez por cartão.
 * - Unitários de core/sacrificio.mjs: ordem (marca, dano, custo), segundo clique, falha de gravação, corrida no mesmo tick,
 *   dano que lança (desfaz a marca) e custo que lança (mantém a marca).
 * - Cabeamento pelo botão do cartão (clickCard + makeCartao): o mesmo fluxo que o clique real do jogador percorre.
 * Stubs de Foundry: o que o teste prova é a ordem do sistema, não o comportamento do Foundry.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { clickCard, log, makeActor, makeCartao, reset } from './helpers/foundry-stubs.mjs';
import { cobrarSacrificioUmaVez } from '../module/core/sacrificio.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const SEL = '[data-nas-form-damage]';
const pdvDe = (a) => a.system.resources.pdv.value;

/** Dataset do botão "Dano da Forma" como o navegador entrega (camelCase), com `sacrificio` no nível escolhido. */
const botao = (actor, sacrificio = 'um') => ({
    nasFormDamage: actor.uuid,
    formula: '10d20',
    label: 'O Último Sacrifício (Modo II)',
    types: '["cortante"]',
    wound: '',
    woundFormula: '',
    multiplier: '1',
    manual: '',
    reminders: '[]',
    mode: '',
    sacrificio,
    vitcd: '',
});

/** Operações falsas que registram a ordem em que o núcleo as chama. */
function operacoes({ marcarFalha = false, danoFalha = false, cobrarFalha = false, atrasoMarca = 0 } = {}) {
    const ordem = [];
    return {
        ordem,
        marcar: () =>
            new Promise((resolve, reject) =>
                setTimeout(() => {
                    ordem.push('marcar');
                    if (marcarFalha) reject(new Error('gravação recusada'));
                    else resolve();
                }, atrasoMarca)
            ),
        desmarcar: async () => {
            ordem.push('desmarcar');
        },
        rolarDano: async () => {
            ordem.push('dano');
            if (danoFalha) throw new Error('dano falhou');
        },
        cobrar: async () => {
            ordem.push('cobrar');
            if (cobrarFalha) throw new Error('custo falhou');
        },
    };
}

test('cobra uma vez e grava a marca ANTES do dano e do custo', async () => {
    const op = operacoes();
    const r = await cobrarSacrificioUmaVez({ emCurso: new Set(), chave: 'c1', jaPago: false, ...op });
    assert.deepEqual(r, { cobrado: true, motivo: 'cobrado' });
    assert.deepEqual(op.ordem, ['marcar', 'dano', 'cobrar']);
});

test('segundo clique no mesmo cartão (já marcado) não rola o dano e não cobra', async () => {
    const emCurso = new Set();
    await cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...operacoes() });
    const op = operacoes();
    const r = await cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: true, ...op });
    assert.deepEqual(r, { cobrado: false, motivo: 'ja-pago' });
    assert.deepEqual(op.ordem, [], 'sem dano, sem marca nova, sem custo');
});

test('falha de gravação da marca: nem dano nem custo, e a reserva é liberada', async () => {
    const emCurso = new Set();
    const op = operacoes({ marcarFalha: true });
    const r = await cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...op });
    assert.deepEqual(r, { cobrado: false, motivo: 'sem-marca' });
    assert.deepEqual(op.ordem, ['marcar'], 'nem dano nem custo sem a marca');
    assert.equal(emCurso.has('c1'), false, 'a reserva volta a ficar livre');
});

test('falha de gravação não cobra duas vezes: uma nova tentativa com a gravação de volta cobra uma vez', async () => {
    const emCurso = new Set();
    await cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...operacoes({ marcarFalha: true }) });
    const op = operacoes();
    const r = await cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...op });
    assert.equal(r.cobrado, true);
    assert.deepEqual(op.ordem, ['marcar', 'dano', 'cobrar']);
});

test('dois pedidos no mesmo tick: o segundo vê a reserva e não cobra nem rola', async () => {
    const emCurso = new Set();
    const primeiro = operacoes({ atrasoMarca: 5 });
    const segundo = operacoes();
    const p1 = cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...primeiro });
    const p2 = cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...segundo });
    const [r1, r2] = await Promise.all([p1, p2]);
    assert.equal(r1.motivo, 'cobrado');
    assert.equal(r2.motivo, 'em-curso');
    assert.deepEqual(primeiro.ordem, ['marcar', 'dano', 'cobrar']);
    assert.deepEqual(segundo.ordem, [], 'o segundo pedido não rola nem cobra');
});

test('dano que lança: a marca é desfeita, não há custo e o erro sobe', async () => {
    const emCurso = new Set();
    const op = operacoes({ danoFalha: true });
    await assert.rejects(cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...op }), /dano falhou/);
    assert.deepEqual(op.ordem, ['marcar', 'dano', 'desmarcar'], 'a marca sai, o custo não');
    assert.equal(emCurso.has('c1'), false);
});

test('custo que lança: a marca FICA (não repete a cobrança) e o erro sobe', async () => {
    const emCurso = new Set();
    const op = operacoes({ cobrarFalha: true });
    await assert.rejects(cobrarSacrificioUmaVez({ emCurso, chave: 'c1', jaPago: false, ...op }), /custo falhou/);
    assert.deepEqual(op.ordem, ['marcar', 'dano', 'cobrar'], 'sem desmarcar depois do custo');
    assert.equal(emCurso.has('c1'), false, 'a reserva é liberada mesmo com erro');
});

test('botão do cartão: o primeiro clique cobra o nível 4 (fica com 1 PDV) e grava a marca no cartão', async () => {
    reset();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    const cartao = makeCartao();
    await clickCard(SEL, botao(a, 'um'), cartao);
    assert.equal(pdvDe(a), 1, 'cobrou uma vez');
    assert.equal(cartao.getFlag('night-assassins', 'sacrificioPago'), true);
    assert.equal(log.rolls.length, 1, 'rolou o dano uma vez');
});

test('botão do cartão: cliques posteriores no mesmo cartão só avisam, sem rolar nem cobrar', async () => {
    reset();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    const cartao = makeCartao();
    await clickCard(SEL, botao(a, 'um'), cartao);
    // O nível 4 deixa o usuário Inconsciente, e a regra existente bloqueia o dano nesse estado. O segundo clique
    // acontece depois de ele voltar a poder rolar (o teste simula a recuperação, não a regra).
    a.statuses.delete('inconsciente');
    const updatesAntes = a.updates.length;
    await clickCard(SEL, botao(a, 'um'), cartao);
    await clickCard(SEL, botao(a, 'um'), cartao);
    assert.equal(a.updates.length, updatesAntes, 'nenhuma escrita nos cliques posteriores');
    assert.equal(pdvDe(a), 1);
    assert.equal(log.rolls.length, 1, 'o dano rola uma vez só');
    assert.equal(log.warns.filter((m) => m.includes('Sacrifício já usado neste card')).length, 2);
});

test('botão do cartão: falha de gravação da marca não rola dano nem cobra, e o botão volta a funcionar', async () => {
    reset();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    const cartao = makeCartao({ falharGravacao: true });
    const btn = await clickCard(SEL, botao(a, 'um'), cartao);
    assert.equal(pdvDe(a), 20, 'nenhum PDV cobrado');
    assert.equal(a.updates.length, 0);
    assert.equal(log.rolls.length, 0, 'nenhum dano rolado');
    assert.ok(log.warns.some((m) => m.includes('não ficou registrado')));
    assert.equal(btn.disabled, false, 'sem dano, o botão volta a ficar disponível');
});

test('botão do cartão: dois cliques no mesmo tick cobram uma vez (corrida entre cliques)', async () => {
    reset();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    const cartao = makeCartao({ atrasoMs: 5 });
    await Promise.all([clickCard(SEL, botao(a, 'um'), cartao), clickCard(SEL, botao(a, 'um'), cartao)]);
    assert.equal(pdvDe(a), 1, 'cobrou uma vez: 20 - 19');
    assert.equal(log.rolls.length, 1, 'só o primeiro clique rola');
    assert.ok(log.infos.some((m) => m.includes('já está sendo rolado')));
});

test('sem flag de sacrifício (botão comum): rola o dano e não grava marca nem cobra', async () => {
    reset();
    const a = makeActor({ system: { resources: { pdv: { value: 20, max: 20 } } } });
    const cartao = makeCartao();
    const { sacrificio: _omitido, ...comum } = botao(a, '');
    await clickCard(SEL, comum, cartao);
    assert.equal(pdvDe(a), 20);
    assert.equal(cartao.getFlag('night-assassins', 'sacrificioPago'), undefined);
    assert.equal(log.rolls.length, 1);
});
