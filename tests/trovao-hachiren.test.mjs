/**
 * Trovão Hachiren (E, rodada 4): regras puras (ganho de Energia com teto, Vantagem com a Energia no mínimo, dano da arma
 * em todos os golpes por decisão do operador) e o caminho do Item com stubs: sem arma recusa antes de gastar, com arma
 * rola golpe a golpe e a Energia sobe por golpe que acerta, com teto de 2 por rodada.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { answerDialogs, log, makeActor, nextRolls, reset, setTargets } from './helpers/foundry-stubs.mjs';
import { ITEMS_43, item43 } from './helpers/formas-43.mjs';
import { resolveLevel } from '../module/core/forms-exec.mjs';
import { buildExecContext } from '../module/core/breathing-resources.mjs';
import {
    ehGolpeComArma,
    formulaDoGolpe,
    ganhoDeEnergiaNoGolpe,
    golpeUsaArma,
    HACHIREN_DANO_DA_ARMA_EM_TODOS,
    HACHIREN_ENERGIA_MAX_RODADA,
    minimoDeEnergia,
} from '../module/core/trovao-hachiren.mjs';

const hachiren = ITEMS_43.find((d) => /Hachiren/.test(d.name));
const nivel3 = hachiren.system.levels.find((l) => l.level === 3);
const planN3 = (energia) =>
    resolveLevel(
        nivel3,
        buildExecContext({
            attributes: { for: 3, dex: 3, car: 2, sab: 2, int: 2, fdv: 2, vit: 2 },
            level: 10,
            breathingLevel: 3,
            resources: { energia },
            states: [],
        })
    ).plan;

test('regras puras: teto de Energia por rodada, Vantagem no mínimo, dano da arma nos 8 golpes', () => {
    assert.equal(HACHIREN_ENERGIA_MAX_RODADA, 2);
    let r = { ganhosNaRodada: 0 };
    const ganhos = [];
    for (const acertou of [true, true, true, false]) {
        r = { ...r, ...ganhoDeEnergiaNoGolpe({ acertou, ganhosNaRodada: r.ganhosNaRodada }) };
        ganhos.push(r.ganho ?? 0);
    }
    assert.deepEqual(ganhos.slice(0, 3), [1, 1, 0], 'dois ganhos e o terceiro acerto não soma');
    assert.equal(formulaDoGolpe('1d20 + 4', { energiaAtual: 9, minimo: 10, vantagem: true }), '1d20 + 4');
    assert.equal(formulaDoGolpe('1d20 + 4', { energiaAtual: 10, minimo: 10, vantagem: true }), '2d20kh1 + 4');
    assert.equal(formulaDoGolpe('1d20 + 4', { energiaAtual: 12, minimo: 10, vantagem: false }), '1d20 + 4');
    assert.equal(minimoDeEnergia(planN3(10)), 10);
    assert.equal(ehGolpeComArma(planN3(10)), true);
    assert.equal(HACHIREN_DANO_DA_ARMA_EM_TODOS, true);
    assert.equal(golpeUsaArma(8), true);
});

const armaDeTreino = () => ({
    id: 'katana',
    name: 'Katana',
    type: 'weapon',
    system: {
        equipped: true,
        profile: { name: 'Corte', dice: '1d8', fixed: 0, attrs: [], types: ['cortante'] },
        damageTypes: ['cortante'],
        heat: 0,
        stoneBreak: 0,
    },
});

const atorHachiren = ({ energia, comArma }) =>
    makeActor({
        system: {
            level: 10,
            derived: {
                breathingLevel: 3,
                breathing: { key: 'trovao' },
                attributes: { vit: 2, dex: 3, for: 3, car: 2, fdv: 2, int: 2, sab: 2 },
            },
            resources: { pdr: { value: 30, max: 30 }, pdv: { value: 30, max: 30 } },
            breathingResources: { energia },
            actions: {},
        },
        items: comArma ? [armaDeTreino()] : [],
    });

test('Hachiren sem arma equipada recusa antes de gastar PDR ou ação', async () => {
    reset();
    const { useFormItem } = await import('../module/apps/form-item-use.mjs');
    const actor = atorHachiren({ energia: 10, comArma: false });
    const item = { id: 'h', name: hachiren.name, type: 'form', system: hachiren.system };
    const pdrAntes = actor.system.resources.pdr.value;
    const r = await useFormItem(actor, item, { level: 3, messageMode: '' });
    assert.ok(!r, 'não executa');
    assert.equal(actor.system.resources.pdr.value, pdrAntes, 'PDR intacto');
    assert.ok(!actor.system.actions.completa, 'nenhuma ação gasta');
});

test('Hachiren com arma: 8 golpes com confirmação, Energia sobe por golpe que acerta e para no teto da execução', async () => {
    reset();
    const { useFormItem } = await import('../module/apps/form-item-use.mjs');
    const actor = atorHachiren({ energia: 10, comArma: true });
    setTargets(makeActor({ name: 'Alvo' }));
    const item = { id: 'h', name: hachiren.name, type: 'form', system: hachiren.system };
    // 8 rolagens de acerto e 8 confirmações; acerta os oito. A Energia só cresce 2 por execução (teto).
    nextRolls(...Array.from({ length: 8 }, (_, i) => 10 + i));
    answerDialogs(...Array.from({ length: 8 }, (_, i) => ({ hit: true, continue: i < 7 })));
    await useFormItem(actor, item, { level: 3, messageMode: '' });
    assert.equal(actor.system.breathingResources.energia, 12, 'mais 2 de Energia, o teto por execução');
});
