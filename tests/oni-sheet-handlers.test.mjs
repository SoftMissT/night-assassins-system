import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { ONI_LEVEL_GAINS, ONI_ORIGINS, oniRollDerived } from '../module/core/oni.mjs';
import { originAbilityCost, originEntry, unarmedAt } from '../module/core/oni-catalog.mjs';

// Handlers novos da ficha do Oni rodados com os stubs de Foundry: fórmula, débito de PDK, update e cards.
// Não é gate de runtime: prova os ramos do sistema, não o comportamento do Foundry.
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
const actions = OniSheet.DEFAULT_OPTIONS.actions;

const ATTRS = { vit: 4, dex: 3, for: 3, car: 2, fdv: 2, int: 1, sab: 1 };

function oniActor({
    level = 5,
    exhaustion = 0,
    pdv = 20,
    pdvMax = 20,
    pdk = 5,
    necrotic = 0,
    solarLock = 0,
    hitSinceTurn = 0,
    statuses = [],
    pdvRolls = {},
    abilityUses = [],
    legendarySpent = 0,
    kekkijutsu = [],
    originId = Object.keys(ONI_ORIGINS)[0],
    metamorphosis = {},
} = {}) {
    const actor = makeActor({ name: 'Oni Teste', statuses });
    actor.type = 'oni';
    actor.system = {
        level,
        originId,
        attributes: { ...ATTRS },
        derived: oniRollDerived(ATTRS, exhaustion),
        resources: {
            pdv: { value: pdv, max: pdvMax, bonus: 0 },
            pdk: { value: pdk, max: 20, bonus: 0 },
        },
        death: { wounds: 0, necrotic, exhaustion, solarLock, hitSinceTurn },
        passives: { flameHeat: 0 },
        kekkijutsu,
        ticks: [],
        resistances: [],
        vulnerabilities: [],
        pdvRolls,
        abilityUses,
        legendarySpent,
        metamorphosis: {
            active: false,
            form: '',
            bloodSource: 'comum',
            tests: 0,
            successes: 0,
            failures: 0,
            note: '',
            ...metamorphosis,
        },
    };
    return actor;
}

function sheetFor(actor, { unlocked = false } = {}) {
    return Object.assign(Object.create(OniSheet.prototype), {
        document: actor,
        isEditable: true,
        _unlocked: unlocked,
    });
}

const lastUpdate = (actor) => actor.updates.at(-1);

test('PDV: rola o dado do nível e grava o total em pdvRolls quando o nível está vazio', async () => {
    reset();
    nextRolls({ total: 3 });
    const actor = oniActor({ level: 2, pdvRolls: { 2: 0 } });
    await actions.rollPdv.call(sheetFor(actor), {}, { dataset: { level: '2' } });
    assert.deepEqual(log.rolls, [ONI_LEVEL_GAINS[2].pdvDice]);
    assert.deepEqual(lastUpdate(actor), { 'system.pdvRolls.2': 3 });
});

test('PDV: nível já rolado pede confirmação; recusar não rola nem grava', async () => {
    reset();
    answerDialogs(false);
    const actor = oniActor({ level: 2, pdvRolls: { 2: 4 } });
    await actions.rollPdv.call(sheetFor(actor), {}, { dataset: { level: '2' } });
    assert.equal(log.dialogs, 1);
    assert.deepEqual(log.rolls, []);
    assert.equal(actor.updates.length, 0);
});

test('PDV: nível já rolado, confirmado, rola e substitui o valor', async () => {
    reset();
    answerDialogs(true);
    nextRolls({ total: 2 });
    const actor = oniActor({ level: 2, pdvRolls: { 2: 4 } });
    await actions.rollPdv.call(sheetFor(actor), {}, { dataset: { level: '2' } });
    assert.deepEqual(log.rolls, [ONI_LEVEL_GAINS[2].pdvDice]);
    assert.deepEqual(lastUpdate(actor), { 'system.pdvRolls.2': 2 });
});

test('Desarmado: luta usa FOR e garras usa DEX; o nível 5 tem a linha de 1d6', async () => {
    reset();
    const row = unarmedAt(5);
    assert.match(row.luta, /1d6/);
    nextRolls({ total: 9 }, { total: 9 });
    const actor = oniActor({ level: 5 });
    await actions.unarmedDamage.call(sheetFor(actor), {}, { dataset: { kind: 'luta' } });
    await actions.unarmedDamage.call(sheetFor(actor), {}, { dataset: { kind: 'garras' } });
    assert.deepEqual(log.rolls, ['1d6 + 3', '1d6 + 3']);
});

test('Desarmado: Exaustão de nível 1 soma o −1 fixo depois dos dados', async () => {
    reset();
    nextRolls({ total: 4 });
    const actor = oniActor({ level: 5, exhaustion: 1 });
    await actions.unarmedDamage.call(sheetFor(actor), {}, { dataset: { kind: 'luta' } });
    assert.deepEqual(log.rolls, ['1d6 + 3 - 1']);
});

test('Esquiva com Exaustão 8 leva o −3 no teste (defesa não esconde a penalidade)', async () => {
    reset();
    nextRolls({ total: 12 });
    const actor = oniActor({ exhaustion: 8 });
    await actions.defenseRoll.call(sheetFor(actor), { shiftKey: true }, { dataset: { channel: 'esquiva' } });
    assert.equal(log.rolls.length, 1);
    assert.match(log.rolls[0], / - 3/, `fórmula com −3: ${log.rolls[0]}`);
});

test('Esquiva sem Exaustão 8 não leva penalidade', async () => {
    reset();
    nextRolls({ total: 12 });
    const actor = oniActor({ exhaustion: 0 });
    await actions.defenseRoll.call(sheetFor(actor), { shiftKey: true }, { dataset: { channel: 'esquiva' } });
    assert.doesNotMatch(log.rolls[0], / - 3/);
});

test('Regeneração: teste de VIT passa, cura o dado + VIT e soma ao PDV atual', async () => {
    reset();
    nextRolls({ total: 14 }, { total: 9 });
    const actor = oniActor({ level: 5, pdv: 10, pdvMax: 20 });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(log.rolls, ['1d20 + 4', '1d6 + 4']);
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdv.value': 19 });
});

test('Regeneração: a cura nunca passa do máximo', async () => {
    reset();
    nextRolls({ total: 14 }, { total: 9 });
    const actor = oniActor({ level: 5, pdv: 18, pdvMax: 20 });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdv.value': 20 });
});

test('Regeneração: teste de VIT falha e não cura', async () => {
    reset();
    nextRolls({ total: 8 });
    const actor = oniActor({ level: 5, pdv: 10 });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.equal(log.rolls.length, 1);
    assert.equal(actor.updates.length, 0);
});

test('Regeneração: Necrótico pendente baixa o teto da cura (máximo − Necrótico)', async () => {
    reset();
    nextRolls({ total: 15 }, { total: 9 });
    const actor = oniActor({ level: 5, pdv: 10, pdvMax: 20, necrotic: 5 });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdv.value': 15 });
});

test('Regeneração: Exaustão 8 e janela Solar de dois turnos (lock 2) bloqueiam sem rolar', async () => {
    reset();
    await actions.regeneration.call(sheetFor(oniActor({ exhaustion: 8 })), {});
    await actions.regeneration.call(sheetFor(oniActor({ solarLock: 2 })), {});
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, 2);
});

test('Regeneração: morto, Supressão de Cura, Regeneração Suprimida e dano desde o último turno bloqueiam sem rolar', async () => {
    reset();
    const blocked = [
        { statuses: ['morto'] },
        { statuses: ['supressao_cura'] },
        { statuses: ['regeneracao_suprimida'] },
        { hitSinceTurn: 1 },
    ];
    for (const opts of blocked) {
        await actions.regeneration.call(sheetFor(oniActor(opts)), {});
    }
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, blocked.length);
});

test('Regeneração: o turno livre da janela Solar (lock 1) não bloqueia', async () => {
    reset();
    nextRolls({ total: 14 }, { total: 9 });
    const actor = oniActor({ level: 5, solarLock: 1, pdv: 10, pdvMax: 20 });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.equal(log.rolls.length, 2);
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdv.value': 19 });
});

test('Regeneração: Corrupção pela metade na cura (9 vira 4) e posta a nota', async () => {
    reset();
    nextRolls({ total: 14 }, { total: 9 });
    const actor = oniActor({ level: 5, pdv: 10, pdvMax: 20, statuses: ['corrupcao'] });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdv.value': 14 });
    assert.equal(log.cards.length, 1);
    assert.match(log.cards[0], /pela metade/);
});

test('Habilidade 1 da Origem: debita o custo em PDK e posta o card', async () => {
    reset();
    const id = Object.keys(ONI_ORIGINS).find((o) => {
        const c = originAbilityCost(originEntry(o));
        return c !== null && c <= 5;
    });
    assert.ok(id, 'há uma Origem com custo simples até 5 PDK');
    const cost = originAbilityCost(originEntry(id));
    const actor = oniActor({ pdk: 5, originId: id });
    await actions.useOriginAbility.call(sheetFor(actor), {});
    assert.equal(lastUpdate(actor)['system.resources.pdk.value'], 5 - cost);
    assert.equal(log.cards.length, 1);
});

test('Kekkijutsu: Usar debita o custo e posta o card; sem PDK suficiente não debita', async () => {
    reset();
    const kek = [{ name: 'Lâmina', rank: 'C', cost: 2, action: 'Ataque', damage: '2d6', effect: 'Corte' }];
    const actor = oniActor({ pdk: 5, kekkijutsu: kek });
    await actions.useKekkijutsu.call(sheetFor(actor), {}, { dataset: { index: '0' } });
    assert.deepEqual(lastUpdate(actor), { 'system.resources.pdk.value': 3 });
    assert.equal(log.cards.length, 1);

    const poor = oniActor({ pdk: 1, kekkijutsu: kek });
    await actions.useKekkijutsu.call(sheetFor(poor), {}, { dataset: { index: '0' } });
    assert.equal(poor.updates.length, 0);
    assert.equal(log.warns.length >= 1, true);
});

test('Habilidade de Oni: Pressão gasta 2 PDK, marca o uso e bloqueia a 2ª vez na rodada', async () => {
    reset();
    const actor = oniActor({ level: 6, pdk: 9 });
    await actions.useAbility.call(sheetFor(actor), {}, { dataset: { id: 'pressao_demoniaca' } });
    assert.deepEqual(actor.updates[0], {
        'system.abilityUses': ['pressao_demoniaca'],
        'system.resources.pdk.value': 7,
    });
    assert.deepEqual(log.rolls, [], 'o alvo faz o teste, não o Oni');
    const again = oniActor({ level: 6, pdk: 9, abilityUses: ['pressao_demoniaca'] });
    await actions.useAbility.call(sheetFor(again), {}, { dataset: { id: 'pressao_demoniaca' } });
    assert.equal(again.updates.length, 0);
    assert.equal(log.warns.length >= 1, true);
});

test('Habilidade de Oni: Semente sem limite na fonte não grava uso e rola 1d20 + FDV contra CD 18', async () => {
    reset();
    nextRolls({ total: 20 });
    const actor = oniActor({ level: 10, pdk: 9 });
    await actions.useAbility.call(sheetFor(actor), {}, { dataset: { id: 'semente_demoniaca' } });
    assert.deepEqual(log.rolls, ['1d20 + 2']);
    assert.equal(actor.updates[0]['system.abilityUses'], undefined, 'sem limite: nada é gravado em abilityUses');
    assert.equal(actor.updates[0]['system.resources.pdk.value'], 4);
    assert.match(log.cards.at(-1), /CD 18/);
});

test('Habilidade de Oni: abaixo do nível da fonte não usa', async () => {
    reset();
    const actor = oniActor({ level: 5, pdk: 9 });
    await actions.useAbility.call(sheetFor(actor), {}, { dataset: { id: 'pressao_demoniaca' } });
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
});

test('Ação Lendária: nível 17 libera 2; o card traz os textos I e II da fonte', async () => {
    reset();
    const actor = oniActor({ level: 17, legendarySpent: 0 });
    await actions.useLegendary.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), { 'system.legendarySpent': 1 });
    assert.match(log.cards.at(-1), /Ação Lendária I/);
    assert.match(log.cards.at(-1), /Ação Lendária II/);
});

test('Ação Lendária: sem Ações livres no round não gasta', async () => {
    reset();
    const actor = oniActor({ level: 13, legendarySpent: 1 });
    await actions.useLegendary.call(sheetFor(actor), {});
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
});

test('Nova rodada limpa só o uso por rodada e zera as Ações Lendárias; Novo combate limpa tudo', async () => {
    reset();
    const actor = oniActor({
        level: 17,
        abilityUses: ['pressao_demoniaca', 'aura_predatoria', 'dominio_demoniaco'],
        legendarySpent: 2,
    });
    await actions.newRound.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), {
        'system.abilityUses': ['aura_predatoria', 'dominio_demoniaco'],
        'system.legendarySpent': 0,
    });
    await actions.newCombat.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), { 'system.abilityUses': [], 'system.legendarySpent': 0 });
});

test('Julgamento do Sangue: 20 natural conta 2 sucessos e avança para o teste 1 de 3', async () => {
    reset();
    nextRolls({ total: 20, natural: 20 });
    const actor = oniActor({ level: 10, metamorphosis: { bloodSource: 'lua_superior' } });
    await actions.metamorphosisTest.call(sheetFor(actor), {}, { dataset: { path: 'int' } });
    assert.deepEqual(log.rolls, ['1d20 + 1']);
    assert.deepEqual(lastUpdate(actor), {
        'system.metamorphosis.tests': 1,
        'system.metamorphosis.successes': 2,
        'system.metamorphosis.failures': 0,
    });
});

test('Julgamento do Sangue: o terceiro teste posta o resultado final', async () => {
    reset();
    nextRolls({ total: 15, natural: 15 });
    const actor = oniActor({
        level: 10,
        metamorphosis: { bloodSource: 'lua_superior', tests: 2, successes: 1, failures: 1 },
    });
    await actions.metamorphosisTest.call(sheetFor(actor), {}, { dataset: { path: 'car' } });
    assert.equal(lastUpdate(actor)['system.metamorphosis.tests'], 3);
    assert.match(log.cards.at(-1), /Besta Acorrentada/, 'total 15 contra CD 22 falha: 1 sucesso = Besta Acorrentada');
});

test('Julgamento do Sangue: não passa de 3 testes e não rola', async () => {
    reset();
    const actor = oniActor({ metamorphosis: { tests: 3 } });
    await actions.metamorphosisTest.call(sheetFor(actor), {}, { dataset: { path: 'vit' } });
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, 1);
});

test('Teste de Estabilidade: falha posta o Frenesi, sucesso posta estável (1d20 + FDV, CD 15)', async () => {
    reset();
    nextRolls({ total: 13 });
    const actor = oniActor();
    await actions.metamorphosisStability.call(sheetFor(actor), {});
    assert.deepEqual(log.rolls, ['1d20 + 2']);
    assert.match(log.cards.at(-1), /Frenesi/);

    nextRolls({ total: 16 });
    await actions.metamorphosisStability.call(sheetFor(actor), {});
    assert.match(log.cards.at(-1), /Estável/);
});

test('Criação do Oni: sem a estrutura destravada, avisa e não abre o app', async () => {
    reset();
    const actor = oniActor();
    await actions.openCreation.call(sheetFor(actor, { unlocked: false }), {});
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /Destrave/);
});
