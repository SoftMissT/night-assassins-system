import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clickCard,
    fireHook,
    log,
    makeActor,
    nextRolls,
    reset,
    setTargets,
} from './helpers/foundry-stubs.mjs';
import { oniRollDerived } from '../module/core/oni.mjs';
// Automação do Oni (combat-actions.mjs: combatTurnChange) e dano pelo card, rodados com os stubs de Foundry.
// Não é gate de runtime: prova os ramos do sistema (início/fim do turno, trava, teto, card, recusa do relay).
const actions = await import('../module/apps/combat-actions.mjs');
const { OniSheet } = await import('../module/sheets/oni-sheet.mjs');
actions.registerCombatAutomation();
const ATTRS = {
    vit: 4,
    dex: 3,
    for: 3,
    car: 2,
    fdv: 2,
    int: 1,
    sab: 1,
};

function oni({
    pdv = 30,
    max = 50,
    originId = 'oni_comum',
    statuses = [],
    death = {},
    ticks = [],
    level = 5,
} = {}) {
    const actor = makeActor({
        name: 'Oni Teste',
        statuses,
        isOwner: true,
        system: {
            level,
            originId,
            attributes: {
                ...ATTRS,
            },
            derived: oniRollDerived(ATTRS, 0),
            resources: {
                pdv: {
                    value: pdv,
                    max,
                },
            },
            death: {
                wounds: 0,
                necrotic: 0,
                exhaustion: 0,
                solarLock: 0,
                hitSinceTurn: 0,
                ...death,
            },
            passives: {
                flameHeat: 0,
            },
            kekkijutsu: [],
            ticks,
            resistances: [],
            vulnerabilities: [],
        },
    });
    actor.type = 'oni';
    return actor;
}

function caçador(name = 'Caçador') {
    return makeActor({
        name,
    });
}
/**
 * Combate mínimo: combatants (com get por id), turns (lista) e o combatente da vez. `combatantIds` mapeia os atores.
 * O id do combatente segue o uuid do ator (c-<uuid>), igual ao que o Foundry usa como combatantId.
 */
function combatOf(...actors) {
    const byId = new Map(
        actors.map((actor) => [
            `c-${actor.uuid}`,
            {
                actor,
                id: `c-${actor.uuid}`,
            },
        ])
    );
    return {
        combatants: {
            get: (id) => byId.get(id),
        },
        turns: actors.map((actor) => ({
            actor,
            id: `c-${actor.uuid}`,
        })),
        combatant: null,
        setCurrent(actor) {
            this.combatant = {
                actor,
                id: `c-${actor.uuid}`,
            };
            return this;
        },
    };
}
/**
 * Passa a vez de `from` para `to`, como o Foundry dispara combatTurnChange. Voltar na ordem (último → primeiro) é uma
 * nova rodada: o round sobe, como no Foundry.
 */
async function passTurn(combat, from, to) {
    const fromIndex = combat.turns.findIndex((t) => t.actor === from);
    const toIndex = combat.turns.findIndex((t) => t.actor === to);
    const round = combat.round ?? 1;
    const nextRound = toIndex > fromIndex ? round : round + 1;
    combat.round = nextRound;
    combat.setCurrent(to);
    await fireHook(
        'combatTurnChange',
        combat,
        {
            round,
            turn: fromIndex,
            combatantId: `c-${from.uuid}`,
        },
        {
            round: nextRound,
            turn: toIndex,
            combatantId: `c-${to.uuid}`,
        }
    );
}
test('início do turno do Oni (Origem Comum): regenera 2 PDV e posta card curto', async () => {
    reset();
    const o = oni({
        pdv: 30,
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o);
    assert.equal(o.system.resources.pdv.value, 32);
    assert.ok(
        log.cards.some(
            (c) =>
                c.includes('Regeneração Sombria') && c.includes('+2 PDV') && c.includes('30 → 32')
        )
    );
});
test('Regeneração Sombria: teto no máximo e sem card quando nada muda', async () => {
    reset();
    const o = oni({
        pdv: 50,
        max: 50,
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o);
    assert.equal(o.system.resources.pdv.value, 50);
    assert.equal(log.cards.filter((c) => c.includes('Regeneração Sombria')).length, 0);
});
test('dano desde o último turno do Oni bloqueia a regeneração do turno (sem card)', async () => {
    reset();
    const o = oni({
        pdv: 30,
        death: {
            hitSinceTurn: 1,
        },
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o);
    assert.equal(o.system.resources.pdv.value, 30);
    assert.equal(log.cards.filter((c) => c.includes('Regeneração Sombria')).length, 0);
});
test('a marca de dano sai no fim do turno do Oni, não no início (a Regeneração Oni ação lê a mesma marca)', async () => {
    reset();
    const o = oni({
        pdv: 30,
        death: {
            hitSinceTurn: 1,
        },
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o); // início do turno do Oni: marca ainda de pé
    assert.equal(o.system.death.hitSinceTurn, 1);
    await passTurn(combat, o, s); // fim do turno do Oni: marca sai
    assert.equal(o.system.death.hitSinceTurn, 0);
});
test('fim do turno do Oni não regenera: só o início do turno regenera', async () => {
    reset();
    const o = oni({
        pdv: 30,
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, o, s); // o Oni sai da vez; o Caçador entra
    assert.equal(o.system.resources.pdv.value, 30);
    assert.equal(log.cards.filter((c) => c.includes('Regeneração Sombria')).length, 0);
});
test('o Oni que abre o combate também regenera (o guard de rodada não o bloqueia)', async () => {
    reset();
    const o = oni({
        pdv: 30,
    });
    const s = caçador();
    const combat = combatOf(s, o).setCurrent(o);
    await fireHook(
        'combatTurnChange',
        combat,
        {
            round: 0,
            turn: null,
            combatantId: null,
        },
        {
            round: 1,
            turn: 1,
            combatantId: `c-${o.uuid}`,
        }
    );
    assert.equal(o.system.resources.pdv.value, 32);
});
test('janela Solar: −1 no início de cada turno do Oni; suprime enquanto ≥ 2 e libera no turno livre', async () => {
    reset();
    const o = oni({
        pdv: 30,
        statuses: ['regeneracao_suprimida'],
        death: {
            solarLock: 4,
        },
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o); // lock 3: suprimido
    assert.equal(o.system.death.solarLock, 3);
    assert.equal(o.system.resources.pdv.value, 30);
    assert.ok(o.statuses.has('regeneracao_suprimida'));
    await passTurn(combat, o, s);
    await passTurn(combat, s, o); // lock 2: ainda suprimido (dois turnos do Oni)
    assert.equal(o.system.death.solarLock, 2);
    assert.equal(o.system.resources.pdv.value, 30);
    await passTurn(combat, o, s);
    await passTurn(combat, s, o); // lock 1: turno livre, status sai e regenera
    assert.equal(o.system.death.solarLock, 1);
    assert.equal(o.statuses.has('regeneracao_suprimida'), false);
    assert.equal(o.system.resources.pdv.value, 32);
});
test('dano por turno do Oni roda no início do turno (applyTicks) depois da regeneração', async () => {
    reset();
    nextRolls({
        total: 3,
    });
    const o = oni({
        pdv: 30,
        ticks: [
            {
                id: 'sangramento',
                formula: '1d4',
                turns: 2,
            },
        ],
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o);
    assert.equal(o.system.resources.pdv.value, 29); // +2 de regeneração, −3 de sangramento
    assert.equal(o.system.ticks[0].turns, 1);
    // Y10: o card mostra o nome do status, não o id interno.
    assert.ok(log.cards.some((c) => c.includes('Sangramento') && c.includes('3')));
    assert.ok(!log.cards.some((c) => c.includes('(sangramento)')));
});
test('Origem sem regeneração de turno (ex.: Passado Triste): só ticks, sem cura', async () => {
    reset();
    const o = oni({
        pdv: 30,
        originId: 'passado_triste',
    });
    const s = caçador();
    const combat = combatOf(s, o);
    await passTurn(combat, s, o);
    assert.equal(o.system.resources.pdv.value, 30);
});
test('Glicínia e Nichirin no diálogo marcam o Oni (hitSinceTurn) sem entrar na divisão de Ferida', async () => {
    reset();
    const o = oni({
        pdv: 30,
    });
    const out = await actions.applyToActor(o, 4, false, [], {
        force: true,
        components: [
            {
                amount: 4,
                types: ['glicinia'],
            },
        ],
    });
    assert.equal(out.applied, true);
    assert.equal(o.system.death.hitSinceTurn, 1);
    assert.equal(o.system.resources.pdv.value, 26);
    reset();
    const p = oni({
        pdv: 30,
    });
    await actions.applyToActor(p, 5, false, [], {
        force: true,
        components: [
            {
                amount: 5,
                types: ['ferida', 'nichirin'],
            },
        ],
    });
    assert.equal(log.warns.length, 0, 'Ferida + Nichirin não é "não diz quanto" de Ferida');
    assert.equal(p.system.death.hitSinceTurn, 1);
});
test('aplicador devolve applied:false com o motivo quando recusa (jogador não dono), e true quando aplica', async () => {
    reset();
    const alheio = oni({
        pdv: 30,
    });
    alheio.isOwner = false;
    const recusa = await actions.applyToActor(alheio, 3, false, [], {});
    assert.equal(recusa.applied, false);
    assert.match(recusa.reason, /só o Mestre ou o dono aplica/);
    assert.equal(alheio.system.resources.pdv.value, 30);
    const dono = oni({
        pdv: 30,
    });
    assert.equal((await actions.applyToActor(dono, 3, false, [], {})).applied, true);
});
test('card do dano desarmado do Oni traz Aplicar/Metade/Curar e rola sem somar o fixo duas vezes', async () => {
    reset();
    nextRolls({
        total: 6,
    });
    const o = oni({
        level: 5,
    });
    o.system.derived.bonuses = {
        danoFixo: {
            total: 2,
            sources: [],
        },
    };
    const sheet = Object.assign(Object.create(OniSheet.prototype), {
        document: o,
        isEditable: true,
    });
    await OniSheet.DEFAULT_OPTIONS.actions.unarmedDamage.call(
        sheet,
        {},
        {
            dataset: {
                kind: 'luta',
            },
        }
    );
    assert.ok(
        log.cards.some(
            (c) =>
                c.includes('data-nas-apply="damage"') &&
                c.includes('data-nas-apply="half"') &&
                c.includes('data-nas-apply="heal"')
        )
    );
    assert.deepEqual(log.rolls, ['1d6 + 3 + 2']);
});
test('card do Kekkijutsu com dano traz os botões e grava o tipo quando o rótulo é tipo conhecido', async () => {
    reset();
    nextRolls({
        total: 7,
    });
    const kek = {
        id: 'k1',
        name: 'Lâmina',
        type: 'kekkijutsu',
        system: {
            damage: '2d6 Cortante',
            cost: 0,
            action: '',
            rank: '',
            description: '',
            effect: '',
            detail: '',
            range: '',
            test: '',
        },
    };
    const o = oni({
        pdv: 30,
    });
    o.items = {
        get: (id) => (id === 'k1' ? kek : undefined),
    };
    const sheet = Object.assign(Object.create(OniSheet.prototype), {
        document: o,
        isEditable: true,
    });
    await OniSheet.DEFAULT_OPTIONS.actions.kekkijutsuDamage.call(
        sheet,
        {},
        {
            dataset: {
                itemId: 'k1',
            },
        }
    );
    assert.ok(
        log.cards.some((c) => c.includes('data-nas-apply="damage"') && c.includes('Cortante'))
    );
    assert.deepEqual(log.rolls, ['2d6']);
});
test('jogador que não é dono do alvo sem Mestre ativo: aviso e nenhum dano aplicado', async () => {
    reset();
    const alheio = oni({
        pdv: 30,
    });
    alheio.isOwner = false;
    setTargets(alheio);
    // Clique no botão de dano de um card (mesmo caminho de renderChatMessageHTML). O stub não tem Mestre com id.
    // H3: o valor vem da flag do card (não do botão): o card precisa ter sido rolado com a flag gravada.
    const { buildDamageCard } = await import('../module/core/damage-relay.mjs');
    log.cardFlags.push({
        'night-assassins': {
            damageCard: buildDamageCard({
                total: 7,
                parts: [
                    {
                        amount: 7,
                        types: [],
                    },
                ],
            }),
        },
    });
    await clickCard('[data-nas-apply]', {
        nasApply: 'damage',
        amount: '7',
        components: '[]',
    });
    assert.ok(log.warns.some((w) => /Sem Mestre ativo/.test(w)));
    assert.equal(alheio.system.resources.pdv.value, 30);
});
