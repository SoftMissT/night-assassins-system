import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    BUFF_STATS,
    DAMAGE_TYPES,
    PER_UNITS,
    REQUIRES_KINDS,
    validateSystem,
} from '../module/core/forms-item.mjs';
import { buff, dmg, nivel, passiva } from '../tools/lib/tipadas/base.mjs';
import { buildTyped } from '../tools/lib/tipadas/build.mjs';
import { buffLabel, evaluateRequires, resolveLevel } from '../module/core/forms-exec.mjs';
import {
    BREATHING_RESOURCE_DEFS,
    applyResourceDeltas,
    breathingResourceDefs,
    clampBreathingResource,
    clearBreathingResourcesOnCombatEnd,
} from '../module/core/breathing-resources.mjs';

const BASE_CTX = {
    attrs: { FOR: 3, DEX: 4, VIT: 3, FDV: 3, CAR: 2, SAB: 2, INT: 2 },
    weapon: { damage: 8 },
    breathingLevel: 4,
    playerLevel: 10,
    resources: {},
    alvo: {},
};

describe('Contrato Patch 2: passiva(), DAMAGE_TYPES, PER_UNITS, BUFF_STATS e REQUIRES_KINDS', () => {
    test('passiva() preserva effects e buildTyped() mantém effects válidos no schema', () => {
        const effects = [
            { name: 'Faro e audição', note: '+2 em testes de SAB para rastrear odores' },
            { name: 'Instinto', note: 'efeito preservado no build' },
        ];
        const p = passiva({
            name: 'Sentidos Aguçados',
            order: 1,
            sheet: 'L10-L15',
            src: 'L10',
            effects,
        });
        assert.deepEqual(p.effects, effects);

        const built = buildTyped(
            {
                KEY: 'teste',
                FILE: 'teste.md',
                FORMAS: [],
                PASSIVAS: [p],
                COMBOS: [],
            },
            'Linha 1\n'
        );
        const item = built.items[0];
        assert.deepEqual(item.system.effects, effects);
        assert.deepEqual(validateSystem('breathing-passive', item.system), []);
    });

    test('DAMAGE_TYPES inclui todos os tipos de dano da fonte e de damage-tests.mjs', () => {
        const esperados = [
            'Cortante',
            'Perfurante',
            'Concussão',
            'Trovejante',
            'Sonoro',
            'Ferida',
            'Sangramento',
            'Envenenamento',
            'Necrótico',
            'Ácido',
            'Colapso',
            'Congelante',
            'Elétrico',
            'Fogo',
            'Impacto',
            'Mental',
            'Solar',
            'Venenoso',
            'da-arma',
            'indefinido',
        ];
        for (const tipo of esperados) {
            assert.ok(DAMAGE_TYPES.includes(tipo), `DAMAGE_TYPES deve incluir "${tipo}"`);
        }
    });

    test('PER_UNITS inclui as novas unidades dos lotes e resolveLevel calcula os dados', () => {
        const novas = [
            'anel',
            'dose',
            'acumulo-de-centelha',
            'constelacao',
            'marca',
            'ferocidade',
        ];
        for (const u of novas) {
            assert.ok(PER_UNITS.includes(u), `PER_UNITS deve incluir "${u}"`);
        }

        const lv = nivel(1, 'L1', 'ataque', {
            cost: { pdr: 2 },
            attack: { roll: 'acerto', vs: 'defesa' },
            damage: [
                dmg('1d6', { type: 'Impacto', perUnit: { unit: 'anel', attr: '', min: 0, max: 3 } }),
                dmg('1d8', { type: 'Venenoso', perUnit: { unit: 'dose', attr: '', min: 0, max: 5 } }),
            ],
        });
        const r = resolveLevel(lv, {
            ...BASE_CTX,
            resources: { aneis: 4 },
            alvo: { 'doses-de-contaminacao': 3 },
        });
        assert.equal(r.ok, true);
        assert.equal(r.plan.damage[0].dice.count, 3);
        assert.equal(r.plan.damage[1].dice.count, 3);
    });

    test('BUFF_STATS inclui iniciativa e desvantagem e buffLabel formata corretamente', () => {
        assert.ok(BUFF_STATS.includes('iniciativa'));
        assert.ok(BUFF_STATS.includes('desvantagem'));
        assert.equal(buffLabel(buff('iniciativa', 1)), 'Iniciativa +1');
        assert.equal(buffLabel(buff('desvantagem', 0, { condition: 'teste de VIT' })), 'Desvantagem (teste de VIT)');
    });

    test('REQUIRES_KINDS inclui adjacencia', () => {
        assert.ok(REQUIRES_KINDS.includes('adjacencia'));
    });
});

describe('forms-exec.mjs: avaliação de requires', () => {
    const levelComRequires = (requires) =>
        nivel(4, 'L10', 'ataque', {
            cost: { pdr: 3 },
            attack: { roll: 'acerto', vs: 'defesa' },
            damage: [dmg('2d8', { type: 'Cortante' })],
            requires,
        });

    test('avalia Anéis:3 e Anéis:1 pelo recurso do praticante', () => {
        const lv3 = levelComRequires([{ kind: 'recurso-minimo', value: 'Anéis:3' }]);
        const falha = resolveLevel(lv3, { ...BASE_CTX, resources: { aneis: 2 } });
        assert.equal(falha.ok, true);
        assert.equal(falha.plan.requires[0].met, false);
        assert.equal(falha.plan.requiresMet, false);

        const ok3 = resolveLevel(lv3, { ...BASE_CTX, resources: { aneis: 3 } });
        assert.equal(ok3.plan.requires[0].met, true);
        assert.equal(ok3.plan.requiresMet, true);

        const lv1 = levelComRequires([{ kind: 'recurso-minimo', value: 'Anéis:1' }]);
        assert.equal(resolveLevel(lv1, { ...BASE_CTX, resources: { aneis: 1 } }).plan.requiresMet, true);
        assert.equal(resolveLevel(lv1, { ...BASE_CTX, resources: { aneis: 0 } }).plan.requiresMet, false);
    });

    test('avalia Acúmulos de Centelha:25 e Acúmulos de Centelha:40 no alvo', () => {
        const lv25 = levelComRequires([{ kind: 'recurso-minimo', value: 'Acúmulos de Centelha:25' }]);
        assert.equal(
            resolveLevel(lv25, { ...BASE_CTX, alvo: { 'acumulos-de-centelha': 24 } }).plan.requiresMet,
            false
        );
        assert.equal(
            resolveLevel(lv25, { ...BASE_CTX, alvo: { 'acumulos-de-centelha': 25 } }).plan.requiresMet,
            true
        );

        const lv40 = levelComRequires([{ kind: 'recurso-minimo', value: 'Acúmulos de Centelha:40' }]);
        assert.equal(
            resolveLevel(lv40, { ...BASE_CTX, alvo: { 'acumulos-de-centelha': 39 } }).plan.requiresMet,
            false
        );
        assert.equal(
            resolveLevel(lv40, { ...BASE_CTX, alvo: { 'acumulos-de-centelha': 40 } }).plan.requiresMet,
            true
        );
    });

    test('avalia raios-de-luz:6 e formato textual 6 Raios de Luz (L334)', () => {
        const r1 = evaluateRequires([{ kind: 'recurso-minimo', value: 'raios-de-luz:6' }], {
            resources: { 'raios-de-luz': 6 },
        });
        assert.equal(r1[0].met, true);

        const r2 = evaluateRequires([{ kind: 'recurso-minimo', value: '6 Raios de Luz (L334)' }], {
            resources: { 'raios-de-luz': 5 },
        });
        assert.equal(r2[0].met, false);
    });

    test('avalia dex-minima com valor 4', () => {
        const lv = levelComRequires([{ kind: 'dex-minima', value: '4' }]);
        assert.equal(
            resolveLevel(lv, { ...BASE_CTX, attrs: { ...BASE_CTX.attrs, DEX: 3 } }).plan.requiresMet,
            false
        );
        assert.equal(
            resolveLevel(lv, { ...BASE_CTX, attrs: { ...BASE_CTX.attrs, DEX: 4 } }).plan.requiresMet,
            true
        );
    });

    test('avalia forma-anterior por booleano ou nome/chave da Forma', () => {
        const req = [{ kind: 'forma-anterior', value: 'esquiva bem-sucedida com a 4ª Forma (L156)' }];
        assert.equal(evaluateRequires(req, {})[0].met, false);
        assert.equal(evaluateRequires(req, { formaAnterior: false })[0].met, false);
        assert.equal(evaluateRequires(req, { formaAnterior: true })[0].met, true);
        assert.equal(evaluateRequires(req, { formaAnterior: '4ª Forma' })[0].met, true);
        assert.equal(evaluateRequires(req, { formaAnterior: '1ª Forma' })[0].met, false);
    });

    test('avalia adjacencia (tigre 7ª) por flag booleana ou distância em metros', () => {
        const req = [{ kind: 'adjacencia', value: 'alvo adjacente (L235)' }];
        assert.equal(evaluateRequires(req, {})[0].met, false);
        assert.equal(evaluateRequires(req, { adjacente: true })[0].met, true);
        assert.equal(evaluateRequires(req, { adjacente: false })[0].met, false);
        assert.equal(evaluateRequires(req, { alvo: { distancia: 1.5 } })[0].met, true);
        assert.equal(evaluateRequires(req, { alvo: { distancia: 3 } })[0].met, false);
    });

    test('requisitos narrativos não avaliáveis ficam com met: null sem bloquear requiresMet', () => {
        const lv = levelComRequires([{ kind: 'estado-ativo', value: 'alvo rendido ou Atordoado' }]);
        const r = resolveLevel(lv, BASE_CTX);
        assert.equal(r.plan.requires[0].met, null);
        assert.equal(r.plan.requiresMet, true);
    });
});

describe('BREATHING_RESOURCE_DEFS: 14 novas Respirações do Patch 2', () => {
    const ESPERADAS = [
        ['sol', 'raios-de-luz', 0, 6, 'combate', 2],
        ['nevasca', 'cristais-de-gelo', 0, 5, 'combate', undefined],
        ['vento', 'corrente', 0, null, 'combate', undefined],
        ['ameixeira', 'raizes', 0, 5, 'combate', undefined],
        ['sombras', 'almas-ceifadas', 0, null, 'nunca', undefined],
        ['tempo', 'horas-usadas', 0, 11, 'combate', undefined],
        ['trovao', 'energia', 0, 50, 'combate', undefined],
        ['som', 'bpm', 0, 200, 'combate', undefined],
        ['tartaruga', 'aneis', 0, 5, 'combate', 2],
        ['tormenta', 'petalas-da-tormenta', 0, 5, 'combate', 2],
        ['estrelas', 'constelacoes', 0, 7, 'combate', 2],
        ['tigre', 'ferocidade', 0, 22, 'combate', undefined],
        ['macaco', 'impulsos', 0, 5, 'combate', 2],
        ['raposa', 'veus', 0, 9, 'combate', 2],
    ];

    test('todas as 14 Respirações possuem definições com min, max, clearsAt e perRoundMax esperados', () => {
        for (const [breathing, key, min, max, clearsAt, perRoundMax] of ESPERADAS) {
            assert.ok(BREATHING_RESOURCE_DEFS[breathing], `falta definição para ${breathing}`);
            const def = breathingResourceDefs(breathing).resources.find((r) => r.key === key);
            assert.ok(def, `${breathing} deve declarar recurso ${key}`);
            assert.equal(def.min, min, `${breathing}.${key} min`);
            assert.equal(def.max, max, `${breathing}.${key} max`);
            assert.equal(def.clearsAt, clearsAt, `${breathing}.${key} clearsAt`);
            assert.equal(def.perRoundMax, perRoundMax, `${breathing}.${key} perRoundMax`);
        }
        assert.equal(breathingResourceDefs('sol').resources[0].clearsOnUnconscious, true);
    });

    test('teto respeitado para recursos com limite e sem teto para vento.corrente e sombras.almas-ceifadas', () => {
        assert.equal(clampBreathingResource('raios-de-luz', 10, 'sol'), 6);
        assert.equal(clampBreathingResource('energia', 75, 'trovao'), 50);
        assert.equal(clampBreathingResource('bpm', 250, 'som'), 200);
        assert.equal(clampBreathingResource('ferocidade', 30, 'tigre'), 22);
        assert.equal(clampBreathingResource('corrente', 150, 'vento'), 150);
        assert.equal(clampBreathingResource('almas-ceifadas', 120, 'sombras'), 120);

        const next = applyResourceDeltas(
            { aneis: 4 },
            [{ name: 'Anéis', op: 'ganhar', delta: 3 }],
            [],
            'tartaruga'
        );
        assert.equal(next.aneis, 5);
    });

    test('limpeza no fim do combate zera recursos de combate e nunca limpa almas-ceifadas', () => {
        const antes = {
            'raios-de-luz': 5,
            'almas-ceifadas': 4,
            aneis: 3,
            bpm: 120,
            corrente: 7,
        };
        const depois = clearBreathingResourcesOnCombatEnd(antes, [
            'sol',
            'sombras',
            'tartaruga',
            'som',
            'vento',
        ]);
        assert.equal(depois['raios-de-luz'], 0);
        assert.equal(depois.aneis, 0);
        assert.equal(depois.bpm, 0);
        assert.equal(depois.corrente, 0);
        assert.equal(depois['almas-ceifadas'], 4);
    });
});
