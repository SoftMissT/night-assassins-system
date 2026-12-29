/**
 * Habilidades de Oni com custo e uso limitado (module/core/oni-abilities.mjs). Cada habilidade é ligada à feature
 * do catálogo pelo nome e pelo nível, e custo e CD são conferidos no texto da fonte.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    ONI_ABILITIES,
    abilityCd,
    canUseAbility,
    legendaryPerRound,
    resetAbilityUses,
} from '../module/core/oni-abilities.mjs';
import { oniFeature } from '../module/core/oni-catalog.mjs';
const byId = (id) => ONI_ABILITIES.find((a) => a.id === id);
test('Habilidades: cada uma existe no catálogo com o mesmo nível da fonte', () => {
    for (const a of ONI_ABILITIES) {
        const feature = oniFeature(a.name);
        assert.ok(feature, `feature "${a.name}" no catálogo`);
        assert.equal(feature.level, a.level, `"${a.name}" aparece no nível ${a.level}`);
    }
});
test('Habilidades: custos em PDK batem com o texto da fonte', () => {
    for (const a of ONI_ABILITIES.filter((x) => x.cost > 0)) {
        const text = oniFeature(a.name).text;
        assert.ok(text.includes(`${a.cost} PDK`), `"${a.name}" cita ${a.cost} PDK na fonte`);
    }
});
test('Habilidades: CDs batem com o texto da fonte (10 + CAR, 12 + CAR, 18 fixo)', () => {
    assert.ok(oniFeature('Pressão Demoníaca').text.includes('10 + CAR'));
    assert.ok(oniFeature('Aura Predatória').text.includes('10 + CAR'));
    assert.ok(oniFeature('Presença de Lua Superior').text.includes('12 + CAR'));
    assert.ok(oniFeature('Semente Demoníaca').text.includes('CD 18'));
});
test('Habilidades: CD soma o CAR do Oni quando a fonte manda', () => {
    assert.equal(
        abilityCd(byId('pressao_demoniaca'), {
            car: 3,
        }),
        13
    );
    assert.equal(
        abilityCd(byId('presenca_lua_superior'), {
            car: 4,
        }),
        16
    );
    assert.equal(
        abilityCd(byId('semente_demoniaca'), {
            fdv: 9,
        }),
        18,
        'CD fixa não soma nada'
    );
    assert.equal(
        abilityCd(byId('recusar_a_queda'), {
            car: 3,
        }),
        null,
        'sem teste, sem CD'
    );
});
test('Habilidades: Ações Lendárias por rodada são 1, 2 e 3 em 13, 17 e 19', () => {
    assert.equal(legendaryPerRound(12), 0);
    assert.equal(legendaryPerRound(13), 1);
    assert.equal(legendaryPerRound(16), 1);
    assert.equal(legendaryPerRound(17), 2);
    assert.equal(legendaryPerRound(18), 2);
    assert.equal(legendaryPerRound(19), 3);
    assert.equal(legendaryPerRound(20), 3);
    for (const [name, level] of [
        ['Ação Lendária I', 13],
        ['Ação Lendária II', 17],
        ['Ação Lendária III', 19],
    ]) {
        assert.equal(oniFeature(name)?.level, level, `${name} no nível ${level}`);
    }
});
test('canUseAbility: nível, uso no escopo e PDK, nesta ordem', () => {
    const pressao = byId('pressao_demoniaca');
    assert.equal(
        canUseAbility(pressao, {
            level: 5,
            pdk: 9,
            uses: [],
        }).ok,
        false,
        'nível 5 não libera (nv6)'
    );
    assert.equal(
        canUseAbility(pressao, {
            level: 6,
            pdk: 1,
            uses: [],
        }).ok,
        false,
        'faltam PDK'
    );
    assert.equal(
        canUseAbility(pressao, {
            level: 6,
            pdk: 9,
            uses: ['pressao_demoniaca'],
        }).ok,
        false
    );
    assert.match(
        canUseAbility(pressao, {
            level: 6,
            pdk: 9,
            uses: ['pressao_demoniaca'],
        }).reason,
        /rodada/
    );
    assert.equal(
        canUseAbility(pressao, {
            level: 6,
            pdk: 2,
            uses: [],
        }).ok,
        true,
        'custo exato basta'
    );
});
test('resetAbilityUses: Nova rodada solta só o que é 1 vez por rodada; Novo combate solta tudo', () => {
    const uses = ['pressao_demoniaca', 'aura_predatoria', 'dominio_demoniaco'];
    assert.deepEqual(resetAbilityUses(uses, 'rodada'), ['aura_predatoria', 'dominio_demoniaco']);
    assert.deepEqual(resetAbilityUses(uses, 'combate'), []);
    assert.deepEqual(
        uses,
        ['pressao_demoniaca', 'aura_predatoria', 'dominio_demoniaco'],
        'não muta a lista'
    );
});
test('Habilidades: limites na lista batem com a fonte (Pressão por rodada; o resto por combate)', () => {
    assert.equal(byId('pressao_demoniaca').limit, 'rodada');
    assert.equal(byId('aura_predatoria').limit, 'combate');
    assert.equal(byId('dominio_demoniaco').limit, 'combate');
    assert.equal(byId('superar_decapitacao').limit, 'combate');
    assert.equal(byId('semente_demoniaca').limit, null, 'a fonte não dá limite à Semente');
    assert.ok(oniFeature('Pressão Demoníaca').text.includes('Uma vez por rodada'));
    assert.ok(oniFeature('Domínio Demoníaco').text.includes('Uma vez por combate'));
});
test('Semente Demoníaca sem limite na fonte não bloqueia pelo id já usado', () => {
    const semente = byId('semente_demoniaca');
    assert.equal(
        canUseAbility(semente, {
            level: 10,
            pdk: 9,
            uses: ['semente_demoniaca'],
        }).ok,
        true
    );
    assert.equal(
        canUseAbility(semente, {
            level: 10,
            pdk: 4,
            uses: [],
        }).ok,
        false,
        'custo de 5 PDK'
    );
});
