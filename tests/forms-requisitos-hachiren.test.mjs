/**
 * Trovão Hachiren (E, parte do requisito): o requisito de 10 de Energia recusa antes de gastar, e a Vantagem do plano
 * (attack.advantage) vira 2d20kh1. Lê o Item de src-packs/formas e as funções puras de forms-exec.mjs (o handler de
 * useFormItem só chama estas funções antes de gastar).
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { formulaDoAcertoDoPlano, requisitosNaoCumpridos, resolveLevel } from '../module/core/forms-exec.mjs';
import { buildExecContext } from '../module/core/breathing-resources.mjs';

const PACK = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const hachiren = readdirSync(PACK)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${PACK}${f}`, 'utf8')))
    .find((d) => /Hachiren/.test(d.name));
const nivel = (n) => hachiren.system.levels.find((l) => l.level === n);
const ctxComEnergia = (energia) =>
    buildExecContext({
        attributes: { for: 3, dex: 3, car: 2, sab: 2, int: 2, fdv: 2, vit: 2 },
        level: 10,
        breathingLevel: 3,
        resources: { energia },
        states: [],
    });

test('requisitosNaoCumpridos: só recurso-minimo e nivel-respiracao com met false recusam', () => {
    assert.deepEqual(requisitosNaoCumpridos({ requires: [{ kind: 'recurso-minimo', met: false, reason: 'Energia 4 de 10' }] }), ['Energia 4 de 10']);
    assert.deepEqual(requisitosNaoCumpridos({ requires: [{ kind: 'recurso-minimo', met: true, reason: '' }] }), []);
    assert.deepEqual(requisitosNaoCumpridos({ requires: [{ kind: 'dex-minima', met: false, reason: 'DEX 1' }] }), []);
    assert.deepEqual(requisitosNaoCumpridos({ requires: [{ kind: 'recurso-minimo', met: null, reason: '' }] }), []);
    assert.deepEqual(requisitosNaoCumpridos(null), []);
});

test('Hachiren N3 com Energia 4: o requisito de 10 de Energia é recusado antes de gastar', () => {
    const { plan } = resolveLevel(nivel(3), ctxComEnergia(4));
    assert.ok(plan, 'o nível resolve');
    const motivos = requisitosNaoCumpridos(plan);
    assert.equal(motivos.length, 1, JSON.stringify(plan.requires));
});

test('Hachiren N3 com Energia 10: requisito cumprido, e o acerto usa Vantagem', () => {
    const { plan } = resolveLevel(nivel(3), ctxComEnergia(10));
    assert.deepEqual(requisitosNaoCumpridos(plan), []);
    assert.equal(plan.attack.advantage, true);
    assert.equal(formulaDoAcertoDoPlano('1d20 + 4', plan), '2d20kh1 + 4');
});

test('formulaDoAcertoDoPlano sem Vantagem devolve a fórmula igual', () => {
    assert.equal(formulaDoAcertoDoPlano('1d20 + 4', { attack: { advantage: false } }), '1d20 + 4');
    assert.equal(formulaDoAcertoDoPlano('1d20 + 4', { attack: null }), '1d20 + 4');
});
