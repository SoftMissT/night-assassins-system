import test from 'node:test';
import assert from 'node:assert/strict';
import { answerDialogs, log, makeActor, nextRolls, reset } from './helpers/foundry-stubs.mjs';
import { oniRollDerived } from '../module/core/oni.mjs';
// Handlers da ficha do Oni rodados com os stubs de Foundry. Não é gate de runtime: prova os ramos do sistema.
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
/** Oni sem PDR (o schema do Oni não tem recurso pdr) e sem reminders, como o dado real. */
function oniActor({ exhaustion = 0, kekkijutsu = [], items = [] } = {}) {
    const actor = makeActor({
        name: 'Oni Teste',
        items,
    });
    actor.type = 'oni';
    actor.system = {
        level: 5,
        attributes: {
            ...ATTRS,
        },
        derived: oniRollDerived(ATTRS, exhaustion),
        resources: {
            pdv: {
                value: 20,
                max: 20,
                bonus: 0,
            },
            pdk: {
                value: 5,
                max: 5,
                bonus: 0,
            },
        },
        death: {
            wounds: 0,
            necrotic: 0,
            exhaustion,
            solarLock: 0,
        },
        passives: {
            flameHeat: 0,
        },
        kekkijutsu,
        ticks: [],
        resistances: [],
        vulnerabilities: [],
    };
    return actor;
}
/** Instância sem render: herda os métodos da classe (_canEditStructure) e recebe só o estado usado pelos handlers. */
function sheetFor(actor, { unlocked = false } = {}) {
    return Object.assign(Object.create(OniSheet.prototype), {
        document: actor,
        isEditable: true,
        _unlocked: unlocked,
    });
}
test('rolagem de atributo do Oni em combate roda sem PDR e registra a rolagem', async () => {
    reset();
    nextRolls({
        total: 12,
        natural: 12,
    });
    const actor = oniActor();
    await actions.attribute.call(
        sheetFor(actor),
        {
            shiftKey: true,
        },
        {
            dataset: {
                attribute: 'dex',
            },
        }
    );
    assert.equal(log.errors.length, 0);
    assert.equal(log.rolls.length, 1);
    assert.match(log.rolls[0], /1d20/);
});
test('Acerto com Força do Oni roda em combate com Exaustão e sem PDR', async () => {
    reset();
    nextRolls({
        total: 9,
        natural: 9,
    });
    const actor = oniActor({
        exhaustion: 1,
    });
    await actions.combatRoll.call(
        sheetFor(actor),
        {
            shiftKey: true,
        },
        {
            dataset: {
                attribute: 'for',
            },
        }
    );
    assert.equal(log.errors.length, 0);
    assert.equal(log.rolls.length, 1);
});
test('dano de Kekkijutsu com Exaustão de nível 1 rola com o −1 fixo depois dos dados', async () => {
    reset();
    nextRolls({
        total: 7,
    });
    const actor = oniActor({
        exhaustion: 1,
        items: [
            kekItem('k1', 'Lâmina', {
                damage: '2d6 Cortante',
                cost: 1,
            }),
        ],
    });
    await actions.kekkijutsuDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.deepEqual(log.rolls, ['2d6 - 1']);
});
test('dano de Kekkijutsu inválido avisa e não rola', async () => {
    reset();
    const actor = oniActor({
        items: [
            kekItem('k1', 'Vazia', {
                damage: '—',
            }),
        ],
    });
    await actions.kekkijutsuDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.deepEqual(log.rolls, []);
    assert.equal(log.warns.length, 1);
});
test('dano de um Item que não é Kekkijutsu não rola', async () => {
    reset();
    const actor = oniActor({
        items: [
            {
                id: 'w1',
                name: 'Espada',
                type: 'weapon',
                system: {
                    damage: '2d6 Cortante',
                },
            },
        ],
    });
    await actions.kekkijutsuDamage.call(
        sheetFor(actor),
        {},
        {
            dataset: {
                itemId: 'w1',
            },
        }
    );
    assert.deepEqual(log.rolls, []);
});
test('remover Kekkijutsu com a estrutura travada não abre diálogo nem apaga o Item', async () => {
    reset();
    answerDialogs(true);
    const k = kekItem('k1', 'A');
    const actor = oniActor({
        items: [k, kekItem('k2', 'B')],
    });
    await actions.removeKekkijutsu.call(
        sheetFor(actor, {
            unlocked: false,
        }),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.equal(log.dialogs, 0);
    assert.equal(k.deleted, false);
});
test('remover Kekkijutsu com confirmação recusada não apaga o Item', async () => {
    reset();
    answerDialogs(false);
    const k = kekItem('k1', 'A');
    const actor = oniActor({
        items: [k],
    });
    await actions.removeKekkijutsu.call(
        sheetFor(actor, {
            unlocked: true,
        }),
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.equal(log.dialogs, 1);
    assert.equal(k.deleted, false);
});
test('remover Kekkijutsu com confirmação aceita apaga só o Item pedido', async () => {
    reset();
    answerDialogs(true);
    const [a, b, c] = [kekItem('k1', 'A'), kekItem('k2', 'B'), kekItem('k3', 'C')];
    const actor = oniActor({
        items: [a, b, c],
    });
    await actions.removeKekkijutsu.call(
        sheetFor(actor, {
            unlocked: true,
        }),
        {},
        {
            dataset: {
                itemId: 'k2',
            },
        }
    );
    assert.equal(log.dialogs, 1);
    assert.deepEqual([a.deleted, b.deleted, c.deleted], [false, true, false]);
});
