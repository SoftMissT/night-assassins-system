/**
 * Regras da rodada 3 com os stubs de Foundry (mesmo caminho de aplicação dos outros testes de combate):
 * - Sacrifício Escarlate: o custo é auto-infligido, então Vulnerável não dobra (o controle mostra que o dobro existe no dano comum).
 * - Oni: recebe o teste de VIT do tipo de dano e o Sonoro (CD do card, metade no sucesso).
 * - Maré Crescente: bônus por faixa de Gotas (Respiração do Sangue.md 91-100 e 430) e raio de 6 m.
 * - Corrida do livro: a reserva síncrona impede a segunda aplicação do mesmo card.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { alvosNaMare, bonusMareCrescente, MARE_RAIO_M } from '../module/core/breathing-resources.mjs';
import { reservarAplicacao } from '../module/core/damage-relay.mjs';

const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const esperarDisparos = () => new Promise((resolve) => setTimeout(resolve, 20));
const pdvDe = (a) => a.system.resources.pdv.value;
const slayerVulneravel = (pdv) =>
    makeActor({
        statuses: ['vulneravel'],
        system: {
            resources: { pdv: { value: pdv, max: 20 } },
            derived: { attributes: { vit: 0, int: 0 } },
            death: { exhaustion: 0 },
        },
    });

test('Sacrifício (1 PDV restante) não dobra com Vulnerável: 5 PDV - 4 = 1, e fica inconsciente', async () => {
    reset();
    const a = slayerVulneravel(5);
    await actions.sacrificioCost(a, 'um');
    assert.equal(pdvDe(a), 1, 'custo de 4 sem dobrar');
    assert.equal(a.statuses.has('inconsciente'), true);
});

test('controle: dano comum com Vulnerável dobra (5 PDV - 2x4 = 0), então o Sacrifício sair em 1 prova a exceção', async () => {
    reset();
    const a = slayerVulneravel(5);
    await actions.applyToActor(a, 4, false, ['cortante'], { components: [{ amount: 4, types: ['cortante'] }] });
    assert.equal(pdvDe(a), 0);
});

const oniComPdv = (pdv) => {
    const oni = makeActor({
        system: {
            resources: { pdv: { value: pdv, max: 20 } },
            derived: { attributes: { vit: 0, int: 0 } },
            death: { exhaustion: 0 },
        },
    });
    oni.type = 'oni';
    return oni;
};

test('Oni recebe o teste de VIT do tipo de dano: Fogo com CD 14, VIT falha (2) -> Em Chamas', async () => {
    reset();
    const oni = oniComPdv(20);
    nextRolls({ total: 2 });
    await actions.applyToActor(oni, 6, false, ['fogo'], {
        components: [{ amount: 6, types: ['fogo'] }],
        cd: 14,
    });
    await esperarDisparos();
    assert.equal(oni.statuses.has('em_chamas'), true);
});

test('Oni recebe o teste de VIT: Fogo com CD 14, VIT passa (16) -> nada acende', async () => {
    reset();
    const oni = oniComPdv(20);
    nextRolls({ total: 16 });
    await actions.applyToActor(oni, 6, false, ['fogo'], {
        components: [{ amount: 6, types: ['fogo'] }],
        cd: 14,
    });
    await esperarDisparos();
    assert.equal(oni.statuses.has('em_chamas'), false);
});

test('Oni recebe o Sonoro: VIT falha contra CD 10 (3) -> dano integral: 20 - 6 = 14', async () => {
    reset();
    const oni = oniComPdv(20);
    nextRolls({ total: 3 });
    await actions.applyToActor(oni, 6, false, ['sonoro'], {
        components: [{ amount: 6, types: ['sonoro'] }],
        sonoroCd: 10,
    });
    assert.equal(pdvDe(oni), 14);
});

test('Oni recebe o Sonoro: VIT passa contra CD 10 (12) -> metade: 20 - 3 = 17', async () => {
    reset();
    const oni = oniComPdv(20);
    nextRolls({ total: 12 });
    await actions.applyToActor(oni, 6, false, ['sonoro'], {
        components: [{ amount: 6, types: ['sonoro'] }],
        sonoroCd: 10,
    });
    assert.equal(pdvDe(oni), 17);
});

test('Maré Crescente: faixas por Gotas (0-1 nada; 2-3 +1d4; 4-5 +2d4; 6-7 +3d4)', () => {
    assert.equal(bonusMareCrescente(0), null);
    assert.equal(bonusMareCrescente(1), null);
    assert.equal(bonusMareCrescente(2), '1d4');
    assert.equal(bonusMareCrescente(3), '1d4');
    assert.equal(bonusMareCrescente(4), '2d4');
    assert.equal(bonusMareCrescente(5), '2d4');
    assert.equal(bonusMareCrescente(6), '3d4');
    assert.equal(bonusMareCrescente(7), '3d4');
});

test('Maré Crescente: raio de 6 m inclusive; distância inválida não conta', () => {
    assert.equal(MARE_RAIO_M, 6);
    assert.equal(alvosNaMare([5, 6, 6.5, 0]), 3, '5, 6 e 0 entram; 6,5 fica de fora');
    assert.equal(alvosNaMare([Number.NaN, 4]), 1);
});

test('corrida do livro: a segunda reserva da mesma aplicação falha até a primeira liberar', () => {
    const emCurso = new Set();
    assert.equal(reservarAplicacao(emCurso, 'm1|dano|tok'), true);
    assert.equal(reservarAplicacao(emCurso, 'm1|dano|tok'), false, 'o segundo pedido no mesmo tick não aplica');
    emCurso.delete('m1|dano|tok');
    assert.equal(reservarAplicacao(emCurso, 'm1|dano|tok'), true, 'liberada, volta a reservar');
});
