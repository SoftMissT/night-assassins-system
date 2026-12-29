/**
 * Buffs de Forma no motor: usar a Forma aplica o lembrete ou a RD, a rolagem consome o uso, o turno do dono conta o
 * tempo, a RD corta o dano físico e o fim do combate limpa o que tem relógio. Usa os stubs do Foundry (ver
 * tests/helpers/foundry-stubs.mjs). Os atributos do ator têm valores que não colidem com os bônus testados, porque a
 * fórmula escreve cada termo como "+ N".
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {
    clickCard,
    fireHook,
    lastChatButtonDataset,
    log,
    makeActor,
    reset,
} from './helpers/foundry-stubs.mjs';
const actions = await import('../module/apps/combat-actions.mjs');
const { FORMS } = await import('../module/core/breathing.mjs');
actions.registerCombatAutomation();
const formOf = (id) => ({
    ...Object.values(FORMS)
        .flat()
        .find((f) => f.id === id),
    unlocked: true,
});
const FREE_ACTIONS = {
    movimento: false,
    ataque: false,
    especial: false,
    unica: false,
    completa: false,
    reacao: false,
};
const userOf = (key = 'neve', extra = {}) =>
    makeActor({
        system: {
            derived: {
                breathingLevel: 5,
                breathing: {
                    key,
                },
                attributes: {
                    vit: 2,
                    dex: 7,
                    for: 5,
                    car: 1,
                    fdv: 6,
                    int: 1,
                    sab: 1,
                },
            },
            ...extra,
        },
    });
const lastFormula = () => log.rolls.at(-1) ?? '';
const reminderOf = (actor, source) => actor.system.reminders.filter((r) => r.source === source);
const freeActions = (actor) =>
    actor.update({
        'system.actions': {
            ...FREE_ACTIONS,
        },
    });
/** Início do turno do dono (prior → current, avançando um turno). */
const ownerTurn = (actor, i) =>
    fireHook(
        'combatTurnChange',
        {
            combatant: {
                actor,
            },
        },
        {
            round: 1,
            turn: i,
        },
        {
            round: 1,
            turn: i + 1,
        }
    );
const pdv = (actor) => actor.system.resources.pdv.value;
/** Todos os cartões do teste: a Forma posta o seu cartão antes do cartão de dano dela. */
const cards = () => log.cards.join('\n');
/* ------------------------------------------------------------------ */
/* Acerto desta técnica: neve_01 e neve_05                             */
/* ------------------------------------------------------------------ */
test('Fluxo de Neve e Avalanche Negativa: cada nível dá o Acerto da técnica, e o uso sai na primeira rolagem', async () => {
    const cases = [
        ['neve_01', 1, 2],
        ['neve_01', 2, 2],
        ['neve_01', 3, 2],
        ['neve_01', 4, 2],
        ['neve_05', 1, 1],
        ['neve_05', 2, 1],
        ['neve_05', 3, 2],
        ['neve_05', 4, 2],
    ];
    for (const [id, level, bonus] of cases) {
        reset();
        const actor = userOf();
        await actions.useForm(actor, formOf(id), level);
        const [entry] = reminderOf(actor, `forma:${id}`);
        assert.equal(entry?.scope, 'acerto', `${id} N${level}: escopo`);
        assert.equal(entry.bonus, `+${bonus}`, `${id} N${level}: bônus`);
        assert.equal(entry.uses, 1, `${id} N${level}: uso único`);
        await actions.rollCheck(actor, {
            label: 'Acerto',
            attrId: 'for',
            channel: 'acerto',
        });
        assert.ok(lastFormula().includes(`+ ${bonus}`), `${id} N${level}: ${lastFormula()}`);
        assert.equal(reminderOf(actor, `forma:${id}`).length, 0, `${id} N${level}: saiu`);
        await actions.rollCheck(actor, {
            label: 'Acerto',
            attrId: 'for',
            channel: 'acerto',
        });
        assert.ok(
            !lastFormula().includes(`+ ${bonus}`),
            `${id} N${level}: segunda rolagem sem bônus`
        );
    }
});
test('Usar a mesma Forma de novo troca o lembrete, não acumula', async () => {
    reset();
    const actor = userOf();
    await actions.useForm(actor, formOf('neve_01'), 1);
    await freeActions(actor);
    await actions.useForm(actor, formOf('neve_01'), 2);
    const list = reminderOf(actor, 'forma:neve_01');
    assert.equal(list.length, 1, 'um lembrete só, o do nível novo');
    assert.equal(list[0].label, 'Fluxo de Neve N2: +2 em Acerto nesta técnica');
    assert.equal(list[0].bonus, '+2');
});
/* ------------------------------------------------------------------ */
/* Coração de Gelo: neve_04 (Esquiva/Bloqueio 2 turnos, Acerto N3-N4) */
/* ------------------------------------------------------------------ */
test('Coração de Gelo: Esquiva e Bloqueio em todos os níveis, Acerto só do N3; o canal de defesa responde aos dois', async () => {
    const cases = [
        [1, 1, 0],
        [2, 2, 0],
        [3, 2, 1],
        [4, 2, 2],
    ];
    for (const [level, def, acc] of cases) {
        reset();
        const actor = userOf();
        await actions.useForm(actor, formOf('neve_04'), level);
        const defense = reminderOf(actor, 'forma:neve_04').filter((r) => r.scope === 'defesa');
        const attack = reminderOf(actor, 'forma:neve_04').filter((r) => r.scope === 'acerto');
        assert.deepEqual(
            defense.map((r) => [r.bonus, r.turns, r.uses]),
            [[`+${def}`, 2, 0]],
            `N${level}: defesa`
        );
        assert.equal(attack.length, acc ? 1 : 0, `N${level}: Acerto só a partir do N3`);
        if (acc) assert.deepEqual([attack[0].bonus, attack[0].turns], [`+${acc}`, 2]);
        await actions.rollCheck(actor, {
            label: 'Esquiva',
            attrId: 'dex',
            channel: 'esquiva',
        });
        assert.ok(lastFormula().includes(`+ ${def}`), `N${level}: Esquiva ${lastFormula()}`);
        await actions.rollCheck(actor, {
            label: 'Bloqueio',
            attrId: 'dex',
            channel: 'bloqueio',
        });
        assert.ok(lastFormula().includes(`+ ${def}`), `N${level}: Bloqueio ${lastFormula()}`);
        // Usos 0: as rolagens não consomem; o que sai é o relógio de turnos.
        assert.equal(reminderOf(actor, 'forma:neve_04').length, defense.length + attack.length);
    }
});
test('Coração de Gelo N3: dura 2 inícios do turno do dono, e sai no segundo', async () => {
    reset();
    const actor = userOf();
    await actions.useForm(actor, formOf('neve_04'), 3);
    assert.deepEqual(
        reminderOf(actor, 'forma:neve_04').map((r) => r.turns),
        [2, 2]
    );
    await ownerTurn(actor, 0);
    assert.deepEqual(
        reminderOf(actor, 'forma:neve_04').map((r) => r.turns),
        [1, 1]
    );
    await ownerTurn(actor, 1);
    assert.equal(reminderOf(actor, 'forma:neve_04').length, 0);
});
/* ------------------------------------------------------------------ */
/* Ondulação da Chama: chamas_04 (Bloqueio contra o ataque anunciado)  */
/* ------------------------------------------------------------------ */
test('Ondulação da Chama: +N só no Bloqueio (não na Esquiva), e sai no primeiro Bloqueio', async () => {
    for (const level of [1, 2, 3, 4]) {
        reset();
        const actor = userOf('chamas');
        await actions.useForm(actor, formOf('chamas_04'), level);
        await actions.rollCheck(actor, {
            label: 'Esquiva',
            attrId: 'dex',
            channel: 'esquiva',
        });
        assert.ok(
            !lastFormula().includes(`+ ${level}`),
            `N${level}: Esquiva não recebe ${lastFormula()}`
        );
        assert.equal(reminderOf(actor, 'forma:chamas_04').length, 1, `N${level}: ainda guardado`);
        await actions.rollCheck(actor, {
            label: 'Bloqueio',
            attrId: 'dex',
            channel: 'bloqueio',
        });
        assert.ok(lastFormula().includes(`+ ${level}`), `N${level}: Bloqueio ${lastFormula()}`);
        assert.equal(reminderOf(actor, 'forma:chamas_04').length, 0, `N${level}: uso consumido`);
    }
});
/* ------------------------------------------------------------------ */
/* Abaixo de Zero: neve_06 (FDV em Acerto e dano, 3 turnos)            */
/* ------------------------------------------------------------------ */
test('Abaixo de Zero N1: FDV só no Acerto; N2 também no dano; ambos com 3 turnos', async () => {
    reset();
    const n1 = userOf();
    await actions.useForm(n1, formOf('neve_06'), 1);
    assert.deepEqual(
        reminderOf(n1, 'forma:neve_06').map((r) => [r.scope, r.bonus, r.turns]),
        [['acerto', '+6', 3]]
    );
    await actions.rollCheck(n1, {
        label: 'Acerto',
        attrId: 'for',
        channel: 'acerto',
    });
    assert.ok(lastFormula().includes('+ 6'), lastFormula());
    reset();
    const n2 = userOf();
    await actions.useForm(n2, formOf('neve_06'), 2);
    assert.deepEqual(
        reminderOf(n2, 'forma:neve_06').map((r) => [r.scope, r.bonus, r.turns]),
        [
            ['acerto', '+6', 3],
            ['dano', '+6', 3],
        ]
    );
});
test('Abaixo de Zero: o FDV dura 3 inícios do turno do dono e sai no terceiro', async () => {
    reset();
    const actor = userOf();
    await actions.useForm(actor, formOf('neve_06'), 2);
    await ownerTurn(actor, 0);
    assert.deepEqual(
        reminderOf(actor, 'forma:neve_06').map((r) => r.turns),
        [2, 2]
    );
    await ownerTurn(actor, 1);
    assert.deepEqual(
        reminderOf(actor, 'forma:neve_06').map((r) => r.turns),
        [1, 1]
    );
    await ownerTurn(actor, 2);
    assert.equal(reminderOf(actor, 'forma:neve_06').length, 0);
});
test('Abaixo de Zero N4: a explosão de 6d4 não leva o FDV da própria Forma', async () => {
    reset();
    const actor = userOf();
    await actions.useForm(actor, formOf('neve_06'), 4);
    // Abaixo de Zero rola o acerto primeiro: a explosão sai pelo botão "Dano da Forma", depois do acerto.
    await clickCard('[data-nas-form-damage]', lastChatButtonDataset('data-nas-form-damage'));
    // Controle: o lembrete de dano existe no ator; quem o tira da explosão é a própria Forma.
    assert.ok(
        reminderOf(actor, 'forma:neve_06').some((r) => r.scope === 'dano' && r.bonus === '+6')
    );
    assert.ok(lastFormula().includes('6d4'), `rolagem da explosão: ${lastFormula()}`);
    assert.ok(!lastFormula().includes('+ 6'), `explosão sem FDV: ${lastFormula()}`);
});
test('Abaixo de Zero N3 e N4: recuperação e explosão ficam listadas como aplicar à mão', async () => {
    reset();
    const n3 = userOf();
    await actions.useForm(n3, formOf('neve_06'), 3);
    assert.match(cards(), /Sem automação \(aplicar à mão\):<\/strong> recupera 2 PDV ou 1 PDR/);
    reset();
    const n4 = userOf();
    await actions.useForm(n4, formOf('neve_06'), 4);
    assert.match(
        cards(),
        /recupera 2 PDV ou 1 PDR[^<]*a explosão de 6d4 só quando um inimigo chega a 5 Congelar/
    );
});
/* ------------------------------------------------------------------ */
/* Armadura do Rei: magma_06 (RD fixa contra físico, 1 turno)          */
/* ------------------------------------------------------------------ */
test('Armadura do Rei: RD 4 corta o físico que chega ao Slayer, não o fogo, e cai no início do próximo turno', async () => {
    reset();
    const magma = userOf('magma');
    await actions.useForm(magma, formOf('magma_06'), 2);
    assert.equal(magma.system.passives.formRd.amount, 4);
    assert.equal(magma.system.passives.formRd.turns, 1);
    assert.equal(magma.system.passives.formRd.source, 'forma:magma_06');
    await actions.applyToActor(magma, 10, false, ['cortante']);
    assert.equal(pdv(magma), 44, 'cortante 10 - RD 4 = 6');
    assert.ok(
        log.infos.some((m) => /Redução de Dano 4/.test(m)),
        'aviso da RD'
    );
    await actions.applyToActor(magma, 10, false, ['fogo']);
    assert.equal(pdv(magma), 34, 'fogo passa inteiro');
    // O fogo deixa Em Chamas (1d4 por turno, no início do turno). Tira o tique aqui para o turno não mexer no PDV.
    await magma.update({
        'system.ticks': [],
    });
    await ownerTurn(magma, 0);
    assert.equal(magma.system.passives.formRd.turns, 0);
    await actions.applyToActor(magma, 10, false, ['cortante']);
    assert.equal(pdv(magma), 24, 'sem RD no turno seguinte');
});
test('Armadura do Rei N3 e N4: a RD sobe para 6 e 8 (mesma Forma troca), e a retaliação fica listada', async () => {
    reset();
    const magma = userOf('magma');
    await actions.useForm(magma, formOf('magma_06'), 3);
    assert.equal(magma.system.passives.formRd.amount, 6);
    assert.match(cards(), /retaliação de 1d6 de Concussão/);
    await freeActions(magma);
    await actions.useForm(magma, formOf('magma_06'), 4);
    assert.equal(magma.system.passives.formRd.amount, 8);
});
/* ------------------------------------------------------------------ */
/* Fogo Desconhecido: chamas_02 fica texto                             */
/* ------------------------------------------------------------------ */
test('Fogo Desconhecido N2: o Ataque Padrão extra fica como texto, sem lembrete nem RD', async () => {
    reset();
    const actor = userOf('chamas');
    await actions.useForm(actor, formOf('chamas_02'), 2);
    assert.deepEqual(actor.system.reminders, []);
    assert.equal(actor.system.passives.formRd, undefined);
    assert.match(cards(), /Sem automação \(aplicar à mão\):<\/strong> 1 Ataque Padrão adicional/);
});
/* ------------------------------------------------------------------ */
/* Fim do combate                                                      */
/* ------------------------------------------------------------------ */
test('Fim do combate: tira os lembretes com turno e zera a RD, e mantém o lembrete manual', async () => {
    reset();
    const manual = {
        id: 'manual-1',
        label: 'Bênção',
        scope: 'todos',
        channel: '',
        mode: '',
        bonus: '+1',
        uses: 0,
        turns: 0,
        source: 'manual',
    };
    const actor = userOf('neve', {
        reminders: [manual],
    });
    await actions.useForm(actor, formOf('neve_04'), 3);
    await freeActions(actor);
    await actions.useForm(actor, formOf('magma_06'), 2);
    assert.ok(actor.system.reminders.some((r) => r.turns > 0));
    assert.equal(actor.system.passives.formRd.turns, 1);
    await fireHook('deleteCombat', {
        combatants: [
            {
                actor,
            },
        ],
    });
    assert.deepEqual(
        actor.system.reminders.map((r) => r.id),
        ['manual-1']
    );
    assert.equal(actor.system.passives.formRd.turns, 0);
    assert.equal(actor.system.passives.formRd.amount, 0);
});
/* ------------------------------------------------------------------ */
/* Caminho com arma e uso que ninguém rolou                            */
/* ------------------------------------------------------------------ */
const katana = () => ({
    id: 'w1',
    type: 'weapon',
    name: 'Katana',
    system: {
        equipped: true,
        key: '',
        heat: 0,
        breakRating: 20,
        profile: {
            name: 'Principal',
            hitAttrs: ['for'],
            damageTypes: ['cortante'],
        },
        hitAttrs: ['for'],
        damage: '1d8',
        damageTypes: ['cortante'],
    },
});
test('Abaixo de Zero N2 com arma: +FDV no Acerto e no dano da arma revestida', async () => {
    reset();
    const actor = userOf();
    await actions.useForm(actor, formOf('neve_06'), 2);
    await actions.attackWithWeapon(actor, katana(), {
        attrId: 'for',
    });
    assert.ok(lastFormula().includes('+ 6'), `Acerto com a arma: ${lastFormula()}`);
    // O caminho direto do dano da arma passa os lembretes de dano do ator (ver attackWithWeapon → confirmHit).
    const ids = actor.system.reminders.filter((r) => r.scope === 'dano').map((r) => r.id);
    assert.equal(ids.length, 1, 'o lembrete de dano está guardado');
    await actions.rollDamageEntries(
        actor,
        {
            name: 'Katana',
            entries: [
                {
                    label: 'Katana',
                    formula: '1d8',
                    types: ['cortante'],
                },
            ],
            pdr: 0,
            crit: false,
            reminders: ids,
        },
        {
            item: katana(),
            fromHit: true,
        }
    );
    assert.ok(lastFormula().includes('+ 6'), `Dano da arma: ${lastFormula()}`);
});
test('Uso único que ninguém rolou sai no início do próximo turno do dono', async () => {
    const cases = [
        ['neve_01', 1, 'neve'],
        ['neve_01', 4, 'neve'],
        ['neve_05', 1, 'neve'],
        ['chamas_04', 1, 'chamas'],
    ];
    for (const [id, level, key] of cases) {
        reset();
        const actor = userOf(key);
        await actions.useForm(actor, formOf(id), level);
        assert.equal(reminderOf(actor, `forma:${id}`).length, 1, `${id} N${level}: guardado`);
        await ownerTurn(actor, 0);
        assert.equal(
            reminderOf(actor, `forma:${id}`).length,
            0,
            `${id} N${level}: saiu sem rolagem`
        );
    }
});
