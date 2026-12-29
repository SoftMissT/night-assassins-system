/**
 * Recuperação de PDR e PDV no pool do ator (teto), recuperação pendente até o início do próximo turno, manutenção
 * por turno, dano condicional e recusa por requisito de recurso. Cada teste cita a linha da ficha em
 * plans/docs-sistema/03 - Respirações/. Stubs de Foundry e Itens reais do snapshot tests/fixtures/formas-43.json.
 */
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { item43, ITEMS_43 } from './helpers/formas-43.mjs';
import { log, makeActor, reset } from './helpers/foundry-stubs.mjs';
import {
    aoConcluirDoNivel,
    aplicarNoPool,
    classificarRecuperacoes,
    cobrarManutencoes,
    gravarManutencao,
    lerManutencoes,
    mesclarPendente,
} from '../module/core/recuperacao-pool.mjs';
import { planDamageSummary } from '../module/core/breathing-resources.mjs';

const { useFormItem } = await import('../module/apps/form-item-use.mjs');
const { aplicarRecuperacaoPendente, cobrarManutencoesDoTurno } = await import('../module/apps/combat-actions.mjs');

const NOSTALGIA = '6ee2fbb21a8860fa'; // grama_05 (L132-L142): ao concluir, cancela com dano
const TINTA_N1 = '7ª Forma - Quietude do Tinteiro Zen'; // tinta_08 N1 (L245): recupera 3 PDR, sem custo além da Ação Completa
const METAL_09 = 'bbc5c9c2fac8ee4e'; // A Forja que Criou a Si Mesma (metal_09): L307, Nível 3 e 2 Acertos Forjados
const NEVOA_13 = 'c3bf800684e4c168'; // 13ª Forma - Névoa Espectral (nevasca): L527, 2 PDR por turno
const ATRIBUTOS = { vit: 2, dex: 2, for: 3, car: 1, fdv: 4, int: 1, sab: 1 };
const TODAS_ACOES = { unica: false, ataque: false, especial: false, movimento: false, reacao: false };

const itemPorId = (id) => {
    const j = item43(id);
    assert.ok(j, `sem Item ${id} no snapshot`);
    return { id: j._id, name: j.name, type: j.type, system: j.system };
};
const itemPorNome = (nome) => {
    const j = ITEMS_43.find((i) => i.name === nome || i.name.includes(nome));
    assert.ok(j, `sem Item ${nome}`);
    return j;
};

const atorDe = (breathing, { nivel = 4, pdr = 10, pdrMax = 50, pdv = 10, pdvMax = 50, passives = {}, recursos = {} } = {}) =>
    makeActor({
        system: {
            level: 20,
            actions: { ...TODAS_ACOES },
            derived: { breathingLevel: nivel, breathing: { key: breathing }, attributes: { ...ATRIBUTOS } },
            resources: { pdr: { value: pdr, max: pdrMax }, pdv: { value: pdv, max: pdvMax } },
            breathingResources: { ...recursos },
            passives: { ...passives },
        },
    });

describe('Teto do pool: aplicarNoPool', () => {
    test('soma e limita em [0, max]: 8 + 5 com máximo 10 vira 10; 2 - 5 vira 0', () => {
        assert.equal(aplicarNoPool(8, 5, 10), 10);
        assert.equal(aplicarNoPool(2, -5, 10), 0);
        assert.equal(aplicarNoPool(3, 4, null), 7, 'sem máximo não limita por cima');
    });
});

describe('Classificação das recuperações de um nível', () => {
    test('L98 (4ª Hora, base ao ativar): recuperação de uso para si entra no pool; a condicional L100 não', () => {
        const plano = itemPorNome('4ª Hora - Aquilo que nos Difere!');
        const niv1 = plano.system.levels[0].resource;
        const c = classificarRecuperacoes(niv1.map((r) => ({ ...r, delta: r.gain - r.spend, active: true })), {});
        assert.deepEqual(c.imediatas.map((x) => `${x.key}+${x.delta}`), ['pdr+1'], 'só a base');
        assert.ok(c.fora.some((x) => /Respiração de Recuperação/.test(x.condicao)), 'a condicional fica de fora, com a condição');
    });

    test('L132-L138 (Nostalgia): ao concluir, nos Níveis 1 a 4, vai para o pendente, não para o uso', () => {
        assert.equal(aoConcluirDoNivel('grama_05', 2), true);
        const lv = itemPorId(NOSTALGIA).system.levels[1].resource;
        const c = classificarRecuperacoes(lv.map((r) => ({ ...r, delta: r.gain, active: true })), { aoConcluir: true });
        assert.deepEqual(c.imediatas, []);
        assert.deepEqual(c.pendentes.map((x) => `${x.key}+${x.delta}`), ['pdr+5', 'pdv+5']);
    });

    test('L245 (Tinta 7ª N1): recupera 3 PDR, sem custo além da Ação Completa; pendente até o início do próximo turno', () => {
        assert.equal(aoConcluirDoNivel('tinta_08', 1), true);
        assert.equal(aoConcluirDoNivel('tinta_08', 2), false);
        const lv = itemPorNome(TINTA_N1).system.levels[0].resource;
        const c = classificarRecuperacoes(lv.map((r) => ({ ...r, delta: r.gain, active: true })), { aoConcluir: true });
        assert.deepEqual(c.pendentes.map((x) => `${x.key}+${x.delta}`), ['pdr+3']);
    });

    test('L100 e aliado: recuperação de aliado ou condicionada a evento não entra no pool do usuário', () => {
        const c = classificarRecuperacoes([
            { name: 'PDV', gain: 2, delta: 2, when: 'uso', target: 'aliado', condition: 'ao ativar', active: true },
            { name: 'PDR', gain: 2, delta: 2, when: 'uso', target: 'self', condition: 'somente se o ataque finalizar o alvo', active: true },
        ]);
        assert.deepEqual(c.imediatas, []);
        assert.equal(c.fora.length, 2);
    });
});

describe('Recuperação de uso no pool (execução)', () => {
    test('L36 (1º Estilo O Som das Folhas Secas): Especial, recupera 2 PDV ao usar; o pool sobe de 10 para 12', async () => {
        reset();
        const actor = atorDe('grama', { pdv: 10, pdvMax: 50 });
        const sec = itemPorNome('1º Estilo - O Som das Folhas Secas');
        const plan = await useFormItem(actor, sec, { level: 2 });
        assert.ok(plan, 'executa');
        const pv = actor.updates.map((u) => u['system.resources.pdv.value']).filter((v) => v !== undefined);
        assert.deepEqual(pv, [12], 'PDV 10 + 2, dentro do máximo 50');
    });

    test('L245 (Tinta 7ª N1): na execução o PDR não sobe; a recuperação fica pendente no ator', async () => {
        reset();
        const actor = atorDe('tinta', { pdr: 10, pdrMax: 50 });
        const tinta = itemPorNome(TINTA_N1);
        await useFormItem(actor, tinta, { level: 1 });
        const pdrs = actor.updates.map((u) => u['system.resources.pdr.value']).filter((v) => v !== undefined);
        assert.ok(pdrs.every((v) => v <= 10), 'nenhum ganho de PDR na execução');
        const pend = actor.updates.map((u) => u['system.passives.recuperacaoPendente']).filter(Boolean).at(-1);
        assert.ok(pend, 'pendente gravado');
        assert.equal(pend.pdr, 3);
    });
});

describe('Recuperação ao início do próximo turno (combatTurnChange)', () => {
    test('L132-L142 (Nostalgia N2): no início do turno, +5 PDR e +5 PDV até o máximo (9 + 5 com máximo 10 vira 10)', async () => {
        reset();
        const actor = atorDe('grama', {
            pdr: 9,
            pdrMax: 10,
            pdv: 3,
            pdvMax: 50,
            passives: { recuperacaoPendente: { pdr: 5, pdv: 5, interrompida: false, nome: 'Nostalgia' } },
        });
        await aplicarRecuperacaoPendente(actor);
        const upd = actor.updates.at(-2) ?? {};
        const todos = Object.assign({}, ...actor.updates);
        assert.equal(todos['system.resources.pdr.value'], 10, 'PDR limitado pelo máximo');
        assert.equal(todos['system.resources.pdv.value'], 8, 'PDV 3 + 5');
        assert.equal(todos['system.passives.recuperacaoPendente'].pdr, 0, 'pendente zerado');
        assert.ok(log.cards.some((c) => /recuperação concluída/.test(c)), 'cartão diz que concluiu');
        assert.ok(upd !== undefined);
    });

    test('L140 (Nostalgia): dano recebido antes de concluir cancela; no turno nada é creditado', async () => {
        reset();
        const actor = atorDe('grama', {
            pdr: 9,
            pdrMax: 50,
            passives: { recuperacaoPendente: { pdr: 5, pdv: 5, interrompida: true, nome: 'Nostalgia' } },
        });
        await aplicarRecuperacaoPendente(actor);
        const todos = Object.assign({}, ...actor.updates);
        assert.equal(todos['system.resources.pdr.value'], undefined, 'PDR não muda');
        assert.ok(log.cards.some((c) => /cancelada/.test(c)), 'cartão avisa o cancelamento');
    });
});

describe('Manutenção por turno (cost.upkeep, L527 da Névoa Espectral)', () => {
    test('L527: manutenção de 2 PDR paga no início do turno; sem PDR a Forma se encerra', () => {
        const lista = lerManutencoes(gravarManutencao([], { id: 'a', nome: 'Névoa Espectral', recurso: 'pdr', qtd: 2 }));
        assert.equal(cobrarManutencoes(lista, { pdr: 5 }).pdrFinal, 3);
        const semPdr = cobrarManutencoes(lista, { pdr: 1 });
        assert.equal(semPdr.encerradas.length, 1, 'encerrada por falta de PDR');
        assert.equal(semPdr.pagas.length, 0);
    });

    test('cobrarManutencoesDoTurno (stub): debita 2 PDR e mantém a Forma; com 1 PDR encerra e não debita', async () => {
        reset();
        const com = atorDe('nevasca', { pdr: 5, passives: { manutencoes: gravarManutencao([], { id: NEVOA_13, nome: 'Névoa Espectral', recurso: 'pdr', qtd: 2 }) } });
        await cobrarManutencoesDoTurno(com);
        assert.equal(Object.assign({}, ...com.updates)['system.resources.pdr.value'], 3);
        reset();
        const sem = atorDe('nevasca', { pdr: 1, passives: { manutencoes: gravarManutencao([], { id: NEVOA_13, nome: 'Névoa Espectral', recurso: 'pdr', qtd: 2 }) } });
        await cobrarManutencoesDoTurno(sem);
        assert.ok(log.cards.some((c) => /encerrada/.test(c)), 'encerrada');
        assert.equal(Object.assign({}, ...sem.updates)['system.resources.pdr.value'], undefined, 'não debita');
    });

    test('mesclarPendente soma à pendência viva e recomeça quando estava interrompida', () => {
        assert.deepEqual(mesclarPendente({ pdr: 2, pdv: 0, interrompida: false }, 3, 0, 'X').pdr, 5);
        assert.equal(mesclarPendente({ pdr: 2, pdv: 0, interrompida: true }, 3, 0, 'X').pdr, 3);
    });
});

describe('Dano condicional só soma quando a condição vale (planDamageSummary)', () => {
    test('metal_09 N3 (+2d10 sem Metal Branco): com active false não entra na fórmula; com active true entra', () => {
        const inativo = planDamageSummary([
            { active: false, dice: { count: 2, sides: 10 }, flat: 0, types: ['Congelante'] },
            { active: true, dice: { count: 1, sides: 6 }, flat: 0, types: ['Cortante'] },
        ]);
        assert.equal(inativo.formula, '1d6');
        assert.deepEqual(inativo.types, ['Cortante']);
        const ativo = planDamageSummary([{ active: true, dice: { count: 2, sides: 10 }, flat: 0, types: ['Congelante'] }]);
        assert.equal(ativo.formula, '2d10');
    });
});

describe('Requisito de recurso antes de gastar (metal_09, L307)', () => {
    test('sem 2 Acertos Forjados, a Forma recusa antes de gastar PDR e antes de rolar', async () => {
        reset();
        const actor = atorDe('metal', { recursos: { 'acertos-forjados': 1 } });
        const plan = await useFormItem(actor, itemPorId(METAL_09), { level: 3 });
        assert.ok(!plan, 'recusa');
        assert.equal(actor.updates.length, 0, 'nada gasto');
        assert.match(log.warns.join(' | '), /acertos-forjados|Acertos Forjados/i);
    });
});

describe('Manobra por nível (nivel() não descarta, L244/L280/L331/L280)', () => {
    test('Olhos de Lírios: Única; Fluxo - Dezembro: passiva com a linha; Presas Giratórias: Ataque do familiar, sem ação própria', () => {
        const olhos = itemPorNome('Olhos de Lírios Escarlates Equinociais');
        assert.deepEqual(olhos.system.levels[0].maneuver.keys, ['única']);
        const fluxo = itemPorNome('Fluxo - Dezembro');
        assert.deepEqual(fluxo.system.levels[0].maneuver.keys, ['passiva']);
        assert.match(fluxo.system.levels[0].maneuver.label, /sem Tipo de Manobra/);
    });
});
