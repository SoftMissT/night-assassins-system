import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
import { ONI_LEVEL_GAINS, ONI_ORIGINS, oniRollDerived } from '../module/core/oni.mjs';
import { originAbilityCost, originEntry, unarmedAt } from '../module/core/oni-catalog.mjs';
// Handlers novos da ficha do Oni rodados com os stubs de Foundry: fórmula, débito de PDK, update e cards.
// Não é gate de runtime: prova os ramos do sistema, não o comportamento do Foundry.
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
const actions = OniSheet.DEFAULT_OPTIONS.actions;
const ATTRS = {
    vit: 4,
    dex: 3,
    for: 3,
    car: 2,
    fdv: 2,
    int: 1,
    sab: 1,
};
/** Item `kekkijutsu` com os campos do DataModel (vazios por padrão). `delete` marca a remoção para o teste ver. */
function kekItem(id, name, system = {}) {
    const item = {
        id,
        name,
        type: 'kekkijutsu',
        system: {
            rank: '',
            cost: 0,
            action: '',
            damage: '',
            range: '',
            test: '',
            description: '',
            effect: '',
            detail: '',
            ...system,
        },
        deleted: false,
        delete: async () => {
            item.deleted = true;
        },
    };
    return item;
}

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
    items = [],
    originId = Object.keys(ONI_ORIGINS)[0],
    metamorphosis = {},
} = {}) {
    const actor = makeActor({
        name: 'Oni Teste',
        statuses,
        items,
    });
    actor.type = 'oni';
    actor.system = {
        level,
        originId,
        attributes: {
            ...ATTRS,
        },
        derived: oniRollDerived(ATTRS, exhaustion),
        resources: {
            pdv: {
                value: pdv,
                max: pdvMax,
                bonus: 0,
            },
            pdk: {
                value: pdk,
                max: 20,
                bonus: 0,
            },
        },
        death: {
            wounds: 0,
            necrotic,
            exhaustion,
            solarLock,
            hitSinceTurn,
        },
        passives: {
            flameHeat: 0,
        },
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
test('PDV pendente: o botão rola só os níveis sem valor gravado e grava cada total', async () => {
    reset();
    nextRolls(
        {
            total: 3,
        },
        {
            total: 4,
        }
    );
    const actor = oniActor({
        level: 4,
        pdvRolls: {
            2: 2,
        },
    });
    await actions.rollPendingPdv.call(sheetFor(actor), {}, {});
    assert.deepEqual(log.rolls, [ONI_LEVEL_GAINS[3].pdvDice, ONI_LEVEL_GAINS[4].pdvDice]);
    assert.deepEqual(actor.updates, [
        {
            'system.pdvRolls.3': 3,
            'system.resources.pdv.value': 23,
        },
        {
            'system.pdvRolls.4': 4,
            'system.resources.pdv.value': 27,
        },
    ]);
});
test('PDV pendente: não duplica o ganho de PDV atual mesmo quando pdv.max sobe durante a rolagem', async () => {
    reset();
    nextRolls({
        total: 5,
    });
    const actor = oniActor({
        level: 2,
        pdvRolls: {},
    });
    actor.system.resources.pdv = {
        value: 24,
        max: 24,
    };
    const origUpdate = actor.update;
    actor.update = async (data) => {
        await origUpdate(data);
        if (data['system.pdvRolls.2'] !== undefined) {
            actor.system.resources.pdv.max = 24 + Number(data['system.pdvRolls.2']);
        }
        return actor;
    };
    await actions.rollPendingPdv.call(sheetFor(actor), {}, {});
    assert.equal(actor.system.resources.pdv.value, 29);
    assert.equal(actor.updates.length, 1);
});
test('PDV pendente: sem nível pendente o botão não rola nem grava', async () => {
    reset();
    const actor = oniActor({
        level: 2,
        pdvRolls: {
            2: 4,
        },
    });
    await actions.rollPendingPdv.call(sheetFor(actor), {}, {});
    assert.deepEqual(log.rolls, []);
    assert.equal(actor.updates.length, 0);
});
test('PDV pendente: ficha somente leitura não rola', async () => {
    reset();
    const actor = oniActor({
        level: 2,
        pdvRolls: {},
    });
    const sheet = sheetFor(actor);
    sheet.isEditable = false;
    await actions.rollPendingPdv.call(sheet, {}, {});
    assert.deepEqual(log.rolls, []);
    assert.equal(actor.updates.length, 0);
});
test('ficha do Oni não tem mais PDV por nível (rolagem manual nem inputs system.pdvRolls.N)', () => {
    assert.equal(actions.rollPdv, undefined);
    const tpl = readFileSync(join(ROOT, 'templates/actor/oni-sheet.hbs'), 'utf8');
    assert.doesNotMatch(tpl, /system\.pdvRolls\./);
    assert.doesNotMatch(tpl, /data-action="rollPdv"/);
    assert.match(tpl, /data-action="rollPendingPdv"/);
});
test('Desarmado: luta usa FOR e garras usa DEX; o nível 5 tem a linha de 1d6', async () => {
    reset();
    const row = unarmedAt(5);
    assert.match(row.luta, /1d6/);
    nextRolls(
        {
            total: 9,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({
        level: 5,
    });
    await actions.unarmedDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                kind: 'luta',
            },
        }
    );
    await actions.unarmedDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                kind: 'garras',
            },
        }
    );
    assert.deepEqual(log.rolls, ['1d6 + 3', '1d6 + 3']);
});
test('Desarmado: Exaustão de nível 1 soma o −1 fixo depois dos dados', async () => {
    reset();
    nextRolls({
        total: 4,
    });
    const actor = oniActor({
        level: 5,
        exhaustion: 1,
    });
    await actions.unarmedDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                kind: 'luta',
            },
        }
    );
    assert.deepEqual(log.rolls, ['1d6 + 3 - 1']);
});
test('Esquiva com Exaustão 8 leva o −3 no teste (defesa não esconde a penalidade)', async () => {
    reset();
    nextRolls({
        total: 12,
    });
    const actor = oniActor({
        exhaustion: 8,
    });
    await actions.defenseRoll.call(
        sheetFor(actor),
        {
            shiftKey: true,
        },
        {
            dataset: {
                channel: 'esquiva',
            },
        }
    );
    assert.equal(log.rolls.length, 1);
    assert.match(log.rolls[0], / - 3/, `fórmula com −3: ${log.rolls[0]}`);
});
test('Esquiva sem Exaustão 8 não leva penalidade', async () => {
    reset();
    nextRolls({
        total: 12,
    });
    const actor = oniActor({
        exhaustion: 0,
    });
    await actions.defenseRoll.call(
        sheetFor(actor),
        {
            shiftKey: true,
        },
        {
            dataset: {
                channel: 'esquiva',
            },
        }
    );
    assert.doesNotMatch(log.rolls[0], / - 3/);
});
test('Regeneração: teste de VIT passa, cura o dado + VIT e soma ao PDV atual', async () => {
    reset();
    nextRolls(
        {
            total: 14,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        pdv: 10,
        pdvMax: 20,
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(log.rolls, ['1d20 + 4', '1d6 + 4']);
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdv.value': 19,
    });
});
test('Regeneração: a cura nunca passa do máximo', async () => {
    reset();
    nextRolls(
        {
            total: 14,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        pdv: 18,
        pdvMax: 20,
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdv.value': 20,
    });
});
test('Regeneração: teste de VIT falha e não cura', async () => {
    reset();
    nextRolls({
        total: 8,
    });
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        pdv: 10,
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.equal(log.rolls.length, 1);
    assert.equal(actor.updates.length, 0);
});
test('Regeneração: Necrótico pendente baixa o teto da cura (máximo − Necrótico)', async () => {
    reset();
    nextRolls(
        {
            total: 15,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        pdv: 10,
        pdvMax: 20,
        necrotic: 5,
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdv.value': 15,
    });
});
test('Regeneração: Exaustão 8 e janela Solar de dois turnos (lock 2) bloqueiam sem rolar', async () => {
    reset();
    await actions.regeneration.call(
        sheetFor(
            oniActor({ originId: 'oni_comum',
                exhaustion: 8,
            })
        ),
        {}
    );
    await actions.regeneration.call(
        sheetFor(
            oniActor({ originId: 'oni_comum',
                solarLock: 2,
            })
        ),
        {}
    );
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, 2);
});
test('Regeneração: morto, Supressão de Cura, Regeneração Suprimida e dano desde o último turno bloqueiam sem rolar', async () => {
    reset();
    const blocked = [
        {
            statuses: ['morto'],
        },
        {
            statuses: ['supressao_cura'],
        },
        {
            statuses: ['regeneracao_suprimida'],
        },
        {
            hitSinceTurn: 1,
        },
    ];
    for (const opts of blocked) {
        await actions.regeneration.call(sheetFor(oniActor({ originId: 'oni_comum', ...opts })), {});
    }
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, blocked.length);
});
test('Regeneração: o turno livre da janela Solar (lock 1) não bloqueia', async () => {
    reset();
    nextRolls(
        {
            total: 14,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        solarLock: 1,
        pdv: 10,
        pdvMax: 20,
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.equal(log.rolls.length, 2);
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdv.value': 19,
    });
});
test('Regeneração: Corrupção pela metade na cura (9 vira 4) e posta a nota', async () => {
    reset();
    nextRolls(
        {
            total: 14,
        },
        {
            total: 9,
        }
    );
    const actor = oniActor({ originId: 'oni_comum',
        level: 5,
        pdv: 10,
        pdvMax: 20,
        statuses: ['corrupcao'],
    });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdv.value': 14,
    });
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
    const actor = oniActor({
        pdk: 5,
        originId: id,
    });
    await actions.useOriginAbility.call(sheetFor(actor), {});
    assert.equal(lastUpdate(actor)['system.resources.pdk.value'], 5 - cost);
    assert.equal(log.cards.length, 1);
});
test('Kekkijutsu: Usar debita o custo e posta o card; sem PDK suficiente não debita', async () => {
    reset();
    const kek = () =>
        kekItem('k1', 'Lâmina', {
            rank: 'C',
            cost: 2,
            action: 'Ataque',
            damage: '2d6',
            effect: 'Corte',
        });
    const actor = oniActor({
        pdk: 5,
        items: [kek()],
    });
    await actions.useKekkijutsu.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.deepEqual(lastUpdate(actor), {
        'system.resources.pdk.value': 3,
    });
    assert.equal(log.cards.length, 1);
    const poor = oniActor({
        pdk: 1,
        items: [kek()],
    });
    await actions.useKekkijutsu.call(
        sheetFor(poor),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.equal(poor.updates.length, 0);
    assert.equal(log.warns.length >= 1, true);
});
test('Habilidade de Oni: Pressão gasta 2 PDK, marca o uso e bloqueia a 2ª vez na rodada', async () => {
    reset();
    const actor = oniActor({
        level: 6,
        pdk: 9,
    });
    await actions.useAbility.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                id: 'pressao_demoniaca',
            },
        }
    );
    assert.deepEqual(actor.updates[0], {
        'system.abilityUses': ['pressao_demoniaca'],
        'system.resources.pdk.value': 7,
    });
    assert.deepEqual(log.rolls, [], 'o alvo faz o teste, não o Oni');
    const again = oniActor({
        level: 6,
        pdk: 9,
        abilityUses: ['pressao_demoniaca'],
    });
    await actions.useAbility.call(
        sheetFor(again),
        {},
        {
            dataset: {
                id: 'pressao_demoniaca',
            },
        }
    );
    assert.equal(again.updates.length, 0);
    assert.equal(log.warns.length >= 1, true);
});
test('Habilidade de Oni: Semente sem limite na fonte não grava uso e rola 1d20 + FDV contra CD 18', async () => {
    reset();
    nextRolls({
        total: 20,
    });
    const actor = oniActor({
        level: 10,
        pdk: 9,
    });
    await actions.useAbility.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                id: 'semente_demoniaca',
            },
        }
    );
    assert.deepEqual(log.rolls, ['1d20 + 2']);
    assert.equal(
        actor.updates[0]['system.abilityUses'],
        undefined,
        'sem limite: nada é gravado em abilityUses'
    );
    assert.equal(actor.updates[0]['system.resources.pdk.value'], 4);
    assert.match(log.cards.at(-1), /CD 18/);
});
test('Habilidade de Oni: abaixo do nível da fonte não usa', async () => {
    reset();
    const actor = oniActor({
        level: 5,
        pdk: 9,
    });
    await actions.useAbility.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                id: 'pressao_demoniaca',
            },
        }
    );
    assert.equal(actor.updates.length, 0);
    assert.equal(log.warns.length, 1);
});
test('Ação Lendária: nível 17 libera 2; o card traz os textos I e II da fonte', async () => {
    reset();
    const actor = oniActor({
        level: 17,
        legendarySpent: 0,
    });
    await actions.useLegendary.call(sheetFor(actor), {});
    assert.deepEqual(lastUpdate(actor), {
        'system.legendarySpent': 1,
    });
    assert.match(log.cards.at(-1), /Ação Lendária I/);
    assert.match(log.cards.at(-1), /Ação Lendária II/);
});
test('Ação Lendária: sem Ações livres no round não gasta', async () => {
    reset();
    const actor = oniActor({
        level: 13,
        legendarySpent: 1,
    });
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
    assert.deepEqual(lastUpdate(actor), {
        'system.abilityUses': [],
        'system.legendarySpent': 0,
    });
});
test('Julgamento do Sangue: 20 natural conta 2 sucessos e avança para o teste 1 de 3', async () => {
    reset();
    nextRolls({
        total: 20,
        natural: 20,
    });
    const actor = oniActor({
        level: 10,
        metamorphosis: {
            bloodSource: 'lua_superior',
        },
    });
    await actions.metamorphosisTest.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                path: 'int',
            },
        }
    );
    assert.deepEqual(log.rolls, ['1d20 + 1']);
    assert.deepEqual(lastUpdate(actor), {
        'system.metamorphosis.tests': 1,
        'system.metamorphosis.successes': 2,
        'system.metamorphosis.failures': 0,
    });
});
test('Julgamento do Sangue: o terceiro teste posta o resultado final', async () => {
    reset();
    nextRolls({
        total: 15,
        natural: 15,
    });
    const actor = oniActor({
        level: 10,
        metamorphosis: {
            bloodSource: 'lua_superior',
            tests: 2,
            successes: 1,
            failures: 1,
        },
    });
    await actions.metamorphosisTest.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                path: 'car',
            },
        }
    );
    assert.equal(lastUpdate(actor)['system.metamorphosis.tests'], 3);
    assert.match(
        log.cards.at(-1),
        /Besta Acorrentada/,
        'total 15 contra CD 22 falha: 1 sucesso = Besta Acorrentada'
    );
});
test('Julgamento do Sangue: não passa de 3 testes e não rola', async () => {
    reset();
    const actor = oniActor({
        metamorphosis: {
            tests: 3,
        },
    });
    await actions.metamorphosisTest.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                path: 'vit',
            },
        }
    );
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, 1);
});
test('Teste de Estabilidade: falha posta o Frenesi, sucesso posta estável (1d20 + FDV, CD 15)', async () => {
    reset();
    nextRolls({
        total: 13,
    });
    const actor = oniActor();
    await actions.metamorphosisStability.call(sheetFor(actor), {});
    assert.deepEqual(log.rolls, ['1d20 + 2']);
    assert.match(log.cards.at(-1), /Frenesi/);
    nextRolls({
        total: 16,
    });
    await actions.metamorphosisStability.call(sheetFor(actor), {});
    assert.match(log.cards.at(-1), /Estável/);
});
test('Criação do Oni: sem a estrutura destravada, avisa e não abre o app', async () => {
    reset();
    const actor = oniActor();
    await actions.openCreation.call(
        sheetFor(actor, {
            unlocked: false,
        }),
        {}
    );
    assert.equal(log.warns.length, 1);
    assert.match(log.warns[0], /Destrave/);
});
test('Iniciativa do Oni, fora de combate: rola DEX só no chat', async () => {
    reset();
    nextRolls({
        total: 4,
    });
    const actor = oniActor({
        level: 5,
    });
    await actions.initiative.call(
        sheetFor(actor),
        {
            shiftKey: true,
        },
        {}
    );
    assert.equal(log.rolls.length, 1);
    assert.match(log.rolls[0], /^1d20/);
});
test('Iniciativa do Oni, em combate: grava 1d20 + DEX, sem o canal iniciativa da Slayer', async () => {
    reset();
    const actor = oniActor({
        level: 5,
    });
    let sent = null;
    actor.rollInitiative = async (opts) => {
        sent = opts;
    };
    const saved = globalThis.game.combat;
    globalThis.game.combat = {
        getCombatantsByActor: () => [
            {
                id: 'c1',
            },
        ],
    };
    try {
        await actions.initiative.call(
            sheetFor(actor),
            {
                shiftKey: true,
            },
            {}
        );
    } finally {
        globalThis.game.combat = saved;
    }
    // Referências @derived resolvidas em número (DEX 3 do fixture); o canal de iniciativa da Slayer não entra.
    assert.equal(sent.initiativeOptions.formula, '1d20 + 3');
    assert.equal(log.rolls.length, 0);
});

test('Regeneração: origem que não é a Comum é manual (sem rolar, sem curar, com aviso)', async () => {
    reset();
    const actor = oniActor({ level: 5, pdv: 10, pdvMax: 20, originId: 'passado_triste' });
    await actions.regeneration.call(sheetFor(actor), {});
    assert.deepEqual(log.rolls, []);
    assert.ok(log.infos.some((m) => /manual/.test(m)));
});
test('Minion Oni na ficha: _onLevelUp respeita teto 6 e mantém PDK de Cena sem pular para Oni Comum', async () => {
    reset();
    const actor = oniActor({ level: 4 });
    actor.system.originId = 'oni_comum';
    actor.system.resources.pdk = { value: 8, max: 8, bonus: -20 };
    actor.system.resources.pdv = { value: 23, max: 23, bonus: 2 };
    actor.flags = {
        'night-assassins': {
            oniCreation: { creationType: 'minion', minionTier: 'forte', minionPackage: 'bruto' },
        },
    };
    await actions.levelUp.call(sheetFor(actor, { unlocked: true }), {});
    assert.equal(actor.system.level, 5);
    assert.equal(actor.system.resources.pdv.value, 24);
    assert.equal(actor.system.resources.pdk.bonus, -26, 'compensa +6 do Oni Comum nível 5 para manter PDK=8');

    actor.system.level = 6;
    await actions.levelUp.call(sheetFor(actor, { unlocked: true }), {});
    assert.equal(actor.system.level, 6, 'não passa do nível 6');
    assert.ok(log.infos.some((m) => /6/.test(m)));
});
test('openCreation com janela já aberta reaproveita a instância, traz à frente e preserva o rascunho', async () => {
    reset();
    const actor = oniActor({ level: 1 });
    actor.id = 'oni-reuse-1';
    const appId = `nas-oni-creation-${actor.id}`;
    let broughtToFront = 0;
    let renderedOpts = null;
    const existing = {
        id: appId,
        draft: { originId: 'rastreador_de_sangue', level: 4 },
        bringToFront() {
            broughtToFront += 1;
        },
        async render(opts) {
            renderedOpts = opts;
            return this;
        },
    };
    foundry.applications.instances.set(appId, existing);
    try {
        await actions.openCreation.call(sheetFor(actor, { unlocked: true }), {});
        assert.equal(broughtToFront, 1);
        assert.deepEqual(renderedOpts, { focus: true });
        assert.equal(existing.draft.originId, 'rastreador_de_sangue', 'rascunho preservado');
        assert.equal(existing.draft.level, 4);
        assert.equal(foundry.applications.instances.get(appId), existing);
    } finally {
        foundry.applications.instances.delete(appId);
    }
});
