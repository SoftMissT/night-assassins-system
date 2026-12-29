/**
 * Registro do Mestre dos pedidos de card (module/core/damage-registry.mjs). Cobre o dano forjado depois da criação
 * (flags editadas pelo autor) e o Estabilizar forjado. Valores calculados à mão a partir das flags de exemplo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    adicionarRegistro,
    entradaDaMensagem,
    flagsConferem,
    REGISTRO_LIMITE,
    registroDe,
} from '../module/core/damage-registry.mjs';

const card = () => ({ total: 12, parts: [{ amount: 12, types: ['cortante'] }], crit: false, cd: 14 });

test('card de dano: a entrada guarda uma cópia (editar o original depois não muda o registro)', () => {
    const original = card();
    const entrada = entradaDaMensagem({ flags: { damageCard: original }, autorId: 'jog1' });
    assert.equal(entrada.tipo, 'dano');
    assert.equal(entrada.autorId, 'jog1');
    original.total = 999;
    assert.equal(entrada.card.total, 12, 'o registro não acompanha a edição');
});

test('card de Estabilizar: guarda alvo, marcas anteriores e o id da rolagem', () => {
    const entrada = entradaDaMensagem({
        flags: { stabilize: { targetUuid: 'Actor.abc', prev: 2, rollMessageId: 'r1' } },
        autorId: 'jog1',
    });
    assert.deepEqual(entrada, {
        tipo: 'estabilizar',
        autorId: 'jog1',
        alvoUuid: 'Actor.abc',
        prev: 2,
        rollMessageId: 'r1',
        bruto: { targetUuid: 'Actor.abc', prev: 2, rollMessageId: 'r1' },
    });
});

test('rolagem marcada para Estabilizar: guarda total e o natural do d20 mantido', () => {
    const rolls = [{ total: 14, dice: [{ results: [{ result: 9, active: false }, { result: 14, active: true }] }] }];
    const entrada = entradaDaMensagem({ flags: { registroRolagem: true }, autorId: 'jog1', rolls });
    assert.equal(entrada.tipo, 'rolagem');
    assert.equal(entrada.total, 14);
    assert.equal(entrada.natural, 14);
});

test('mensagem sem pedido (chat comum) não gera entrada', () => {
    assert.equal(entradaDaMensagem({ flags: {}, autorId: 'jog1' }), null);
    assert.equal(entradaDaMensagem({ flags: undefined }), null);
});

test('flags editadas depois da criação não conferem com o registro', () => {
    const registrado = entradaDaMensagem({ flags: { damageCard: card() }, autorId: 'jog1' }).card;
    const forjado = { ...card(), total: 999 };
    assert.equal(flagsConferem(forjado, registrado), false, 'total inflado é recusado');
    assert.equal(flagsConferem(card(), registrado), true, 'o card original confere');
});

test('ordem das chaves não muda a conferência (o Foundry pode reordenar ao recarregar)', () => {
    const a = { total: 12, crit: false, cd: 14 };
    const b = { cd: 14, crit: false, total: 12 };
    assert.equal(flagsConferem(b, a), true);
});

test('adicionarRegistro não muda o objeto recebido e substitui a mesma mensagem', () => {
    const base = { m1: { tipo: 'dano' } };
    const novo = adicionarRegistro(base, 'm1', { tipo: 'estabilizar' });
    assert.equal(base.m1.tipo, 'dano');
    assert.equal(novo.m1.tipo, 'estabilizar');
});

test('adicionarRegistro poda as entradas mais antigas acima do limite', () => {
    let reg = {};
    for (let i = 0; i < REGISTRO_LIMITE + 5; i++) reg = adicionarRegistro(reg, `m${i}`, { tipo: 'dano' });
    assert.equal(Object.keys(reg).length, REGISTRO_LIMITE);
    assert.equal(reg.m0, undefined, 'a mais antiga saiu');
    assert.ok(reg[`m${REGISTRO_LIMITE + 4}`], 'a mais nova ficou');
});

test('registroDe só devolve a entrada do tipo pedido', () => {
    const reg = { m1: { tipo: 'dano' } };
    assert.equal(registroDe(reg, 'm1', 'dano').tipo, 'dano');
    assert.equal(registroDe(reg, 'm1', 'estabilizar'), null);
    assert.equal(registroDe(reg, 'm2', 'dano'), null);
});
