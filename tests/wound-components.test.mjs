/**
 * Dano de Ferida como parte de um golpe (Tipos de Dano; Vida e Morte §9, §10, §11, §13): only the indicated component
 * lowers the maximum PDV, and no point is applied twice. Pure functions first, then the card and the actor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

import {
    answerDialogs,
    clickCard,
    log,
    makeActor,
    nextRolls,
    reset,
    setTargets,
} from './helpers/foundry-stubs.mjs';

const {
    cardComponents,
    damageBuckets,
    damageFormulas,
    entriesFormula,
    halveComponents,
    splitWound,
} = await import('../module/core/damage.mjs');
const { FORMS, formDamage } = await import('../module/core/breathing.mjs');
const actions = await import('../module/apps/combat-actions.mjs');
actions.registerCombatAutomation();

const sum = (parts) => parts.reduce((n, p) => n + p.amount, 0);

test('damageBuckets: Ferida e dano comum ficam separados, sem ponto repetido', () => {
    assert.deepEqual(
        damageBuckets([
            { amount: 10, types: ['cortante'] },
            { amount: 5, types: ['ferida'] },
        ]),
        {
            common: 10,
            types: ['cortante'],
            wound: 5,
            hasWound: true,
            ambiguous: false,
        }
    );
    assert.deepEqual(
        damageBuckets([
            { amount: 8, types: ['Concussivo'] },
            { amount: 2, types: ['fogo', 'concussao'] },
        ]),
        {
            common: 10,
            types: ['concussao', 'fogo'],
            wound: 0,
            hasWound: false,
            ambiguous: false,
        }
    );
});

test('damageBuckets: Ferida + outro tipo num valor só é ambíguo e fica tudo comum', () => {
    assert.deepEqual(damageBuckets([{ amount: 12, types: ['ferida', 'cortante'] }]), {
        common: 12,
        types: ['cortante'],
        wound: 0,
        hasWound: true,
        ambiguous: true,
    });
});

test('damageBuckets: sem componentes, negativo ou inválido vale 0', () => {
    const empty = { common: 0, types: [], wound: 0, hasWound: false, ambiguous: false };
    assert.deepEqual(damageBuckets(), empty);
    assert.deepEqual(damageBuckets([{ amount: -4, types: [] }, { amount: 'x' }]), empty);
});

test('damageBuckets: componente de Ferida que ficou em 0 não conta como Ferida', () => {
    const half = halveComponents([
        { amount: 6, types: [] },
        { amount: 1, types: ['ferida'] },
    ]);
    assert.deepEqual(damageBuckets(half), {
        common: 3,
        types: [],
        wound: 0,
        hasWound: false,
        ambiguous: false,
    });
});

test('splitWound: metade arredonda para cima; número é limitado ao total', () => {
    assert.deepEqual(splitWound(9, 'half', ['ferida']), [
        { amount: 4, types: [] },
        { amount: 5, types: ['ferida'] },
    ]);
    assert.deepEqual(splitWound(9, 3, ['cortante', 'ferida']), [
        { amount: 6, types: ['cortante'] },
        { amount: 3, types: ['ferida'] },
    ]);
    assert.deepEqual(
        splitWound(2, 5),
        [{ amount: 2, types: ['ferida'] }],
        'a parcela nunca passa do total'
    );
    assert.deepEqual(
        splitWound(7, 0, ['ferida']),
        [{ amount: 7, types: [] }],
        'parcela 0: nada é Ferida'
    );
    assert.deepEqual(splitWound(7, -2), [{ amount: 7, types: [] }]);
    assert.deepEqual(splitWound(0, 'half'), [{ amount: 0, types: [] }]);
});

test('halveComponents: as partes somam a metade do total e o ponto ímpar não vira Ferida', () => {
    for (let c = 0; c <= 9; c++)
        for (let w = 0; w <= 9; w++) {
            const half = halveComponents([
                { amount: c, types: ['cortante'] },
                { amount: w, types: ['ferida'] },
            ]);
            assert.equal(sum(half), Math.floor((c + w) / 2), `${c}+${w}`);
            assert.equal(half[1].amount, Math.floor(w / 2), `Ferida de ${c}+${w}`);
        }
    assert.deepEqual(halveComponents([{ amount: 5, types: ['ferida'] }]), [
        { amount: 2, types: ['ferida'] },
    ]);
});

test('cardComponents: lê os componentes e volta para o par plano em cartão antigo ou valor quebrado', () => {
    const parts = [
        { amount: 6, types: [] },
        { amount: 5, types: ['ferida'] },
    ];
    assert.deepEqual(
        cardComponents({ components: JSON.stringify(parts), amount: '11', types: 'ferida' }),
        parts
    );
    const flat = [{ amount: 11, types: ['cortante', 'ferida'] }];
    for (const components of [undefined, '', '{', '[]', '[{"amount":"5"}]', '"x"'])
        assert.deepEqual(
            cardComponents({ components, amount: '11', types: 'cortante,ferida' }),
            flat,
            String(components)
        );
});

// ---------------------------------------------------------------- damageFormulas / formDamage

test('damageFormulas: entrada só de Ferida rola separada; sozinha, continua sendo a rolagem principal', () => {
    const cut = { label: 'Corte', formula: '1d8', fixed: 2, attrs: [], types: ['cortante'] };
    const wound = { label: 'Ferida', formula: '1d4', fixed: 0, attrs: [], types: ['ferida'] };
    const both = damageFormulas([cut, wound], {});
    assert.deepEqual(
        { types: both.types, invalid: both.invalid },
        { types: ['cortante'], invalid: [] }
    );
    assert.ok(both.formula.includes('1d8') && !both.formula.includes('1d4'), both.formula);
    assert.ok(
        both.woundFormula.includes('1d4') && !both.woundFormula.includes('1d8'),
        both.woundFormula
    );
    const alone = damageFormulas([wound], {});
    assert.deepEqual(
        { types: alone.types, woundFormula: alone.woundFormula },
        { types: ['ferida'], woundFormula: '' }
    );
    assert.ok(alone.formula.includes('1d4'), alone.formula);
    assert.deepEqual(
        damageFormulas([{ ...cut, formula: 'abc+' }, wound], {}).invalid,
        entriesFormula([{ ...cut, formula: 'abc+' }, wound], {}).invalid
    );
});

test('formDamage: metade, atributo do componente, dados próprios ou nada', () => {
    const at = { for: 3, fdv: 4 };
    assert.deepEqual(formDamage({ damage: '3d6', wound: 'half' }, at), {
        formula: '3d6',
        wound: 'half',
        woundFormula: '',
    });
    assert.deepEqual(formDamage({ damage: '1d8 + @for', wound: '@for' }, at), {
        formula: '1d8 + 3',
        wound: 3,
        woundFormula: '',
    });
    assert.deepEqual(formDamage({ damage: '1d8 + @for', wound: '@for' }, {}), {
        formula: '1d8',
        wound: 0,
        woundFormula: '',
    });
    assert.deepEqual(formDamage({ damage: '2d4 + FOR', wound: '2d4' }, at), {
        formula: '3',
        wound: null,
        woundFormula: '2d4',
    });
    assert.deepEqual(formDamage({ damage: '2d4 + FOR', wound: '2d4' }, {}), {
        formula: '0',
        wound: null,
        woundFormula: '2d4',
    });
    assert.deepEqual(formDamage({ damage: '2d6' }, at), {
        formula: '2d6',
        wound: null,
        woundFormula: '',
    });
    assert.deepEqual(formDamage(null, at), { formula: '', wound: null, woundFormula: '' });
});

// ---------------------------------------------------------------- Card and actor

/** Dataset of a button of the last posted card containing `marker`, as the browser would hand it over. */
function cardTag(marker, buttonAttr) {
    const html = log.cards
        .map((c) => (typeof c === 'string' ? c : c.content))
        .filter((c) => c.includes(marker))
        .at(-1);
    const tag = html.match(new RegExp(`<button[^>]*${buttonAttr}[^>]*>`))[0];
    const dataset = {};
    for (const [, name, value] of tag.matchAll(/data-([\w-]+)="([^"]*)"/g))
        dataset[name.replace(/-(\w)/g, (_, c) => c.toUpperCase())] = value
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&');
    return { html, dataset };
}
/** Button of the last damage card (`data-nas-apply`). */
function cardButton(kind) {
    return cardTag('nas-damage-card', `data-nas-apply="${kind}"`);
}
/** Forms that roll the hit first: the "Dano da Forma" button of the form card (`data-nas-form-damage`). */
function formDamageButton() {
    return cardTag('data-nas-form-damage', 'data-nas-form-damage="');
}
// O clique do Mestre ativo aplica pelo livro do relay (H2): o teste roda como Mestre local.
const apply = async (target, dataset) => {
    setTargets(target);
    game.user.isGM = true;
    try {
        await clickCard('[data-nas-apply]', dataset);
    } finally {
        game.user.isGM = false;
    }
};
const state = (a) => ({
    pdv: a.system.resources.pdv.value,
    wounds: a.system.death.wounds,
    falls: a.system.death.falls,
});
const mixed = {
    name: 'Golpe',
    reminders: [],
    pdr: 0,
    entries: [
        { label: 'Corte', formula: '1d10', fixed: 0, attrs: [], types: ['cortante'] },
        { label: 'Ferida', formula: '1d6', fixed: 0, attrs: [], types: ['ferida'] },
    ],
};
/** Rolls the mixed hit and returns the dataset of one of its buttons. */
async function rollMixed(common, wound, kind = 'damage', extra = {}) {
    nextRolls({ total: common }, { total: wound });
    await actions.rollDamageEntries(makeActor({ name: 'Atacante' }), {
        ...structuredClone(mixed),
        ...extra,
    });
    return cardButton(kind);
}

test('golpe misto: 10 comum + 5 Ferida em 50/50 deixa 40 de PDV e só 5 a menos no máximo', async () => {
    reset();
    const { html, dataset } = await rollMixed(10, 5);
    assert.equal(log.rolls.length, 2);
    assert.match(html, /<strong>15<\/strong> de dano/);
    assert.match(html, /<strong>10<\/strong> comum \+ <strong>5<\/strong> Ferida/);
    assert.equal(dataset.amount, '15');
    assert.equal(dataset.types, 'cortante,ferida');
    const target = makeActor();
    await apply(target, dataset);
    assert.deepEqual(state(target), { pdv: 40, wounds: 5, falls: 0 });
    assert.deepEqual(log.warns, []);
});

test('golpe misto: crítico dobra os dois componentes', async () => {
    reset();
    await rollMixed(20, 10, 'damage', { crit: true });
    assert.equal(log.rolls.length, 2);
    for (const formula of log.rolls) assert.match(formula, /\* 2/);
    assert.ok(log.rolls[0].includes('1d10') && log.rolls[1].includes('1d6'), log.rolls.join(' | '));
});

test('golpe misto: "Metade" reparte 15 em 5 comum + 2 Ferida', async () => {
    reset();
    const { dataset } = await rollMixed(10, 5, 'half');
    assert.equal(dataset.amount, '7');
    const target = makeActor();
    await apply(target, dataset);
    assert.deepEqual(state(target), { pdv: 45, wounds: 2, falls: 0 });
});

test('golpe misto: resistência a cortante não reduz a Ferida, e a de Ferida não reduz o corte', async () => {
    reset();
    const { dataset } = await rollMixed(10, 6);
    const cut = makeActor({ system: { resistances: ['cortante'] } });
    await apply(cut, dataset);
    // 10 → 5 comum (resistência), máximo cai para 44 e o PDV que sobrou acompanha o novo teto.
    assert.deepEqual(state(cut), { pdv: 44, wounds: 6, falls: 0 });
    const wound = makeActor({ system: { resistances: ['ferida'] } });
    await apply(wound, dataset);
    assert.deepEqual(state(wound), { pdv: 40, wounds: 3, falls: 0 });
});

test('Ferida pura em 50/50: o PDV só acompanha o novo teto', async () => {
    reset();
    const target = makeActor();
    await actions.applyToActor(target, 5, false, ['ferida']);
    assert.deepEqual(state(target), { pdv: 45, wounds: 5, falls: 0 });
});

test('golpe misto: o dano comum que zera o PDV é uma queda, com a Ferida gravada', async () => {
    reset();
    const { dataset } = await rollMixed(10, 5);
    const target = makeActor({ system: { resources: { pdv: { value: 8, max: 50 } } } });
    await apply(target, dataset);
    assert.deepEqual(state(target), { pdv: 0, wounds: 5, falls: 1 });
    assert.ok(target.statuses.has('beira_da_morte'));
    assert.ok(!target.statuses.has('morto'));
});

test('§11/§13: Ferida que zera o máximo é uma morte só, sem queda nem segundo cartão', async () => {
    reset();
    const { dataset } = await rollMixed(10, 5);
    log.cards.length = 0;
    const target = makeActor({ system: { resources: { pdv: { value: 5, max: 5 } } } });
    await apply(target, dataset);
    assert.deepEqual(state(target), { pdv: 0, wounds: 5, falls: 0 });
    assert.ok(target.statuses.has('morto'));
    assert.equal(log.cards.length, 1);
});

test('§9: componente de Ferida em quem já caiu é morte iminente; o mesmo dano sem Ferida soma Marca', async () => {
    const downed = () =>
        makeActor({
            statuses: ['beira_da_morte'],
            system: { resources: { pdv: { value: 0, max: 50 } }, death: { falls: 1 } },
        });
    reset();
    const { dataset } = await rollMixed(3, 2);
    log.cards.length = 0;
    const hit = downed();
    await apply(hit, dataset);
    const imminent = JSON.stringify(log.cards);
    log.cards.length = 0;
    const plain = downed();
    await actions.applyToActor(plain, 5, false, ['cortante']);
    assert.equal(plain.system.death.marks, 1);
    assert.match(imminent, /iminente/i);
    assert.doesNotMatch(JSON.stringify(log.cards), /iminente/i);
});

test('§9: "Metade" que zera a Ferida soma Marca em quem já caiu, sem morte iminente', async () => {
    const target = makeActor({
        statuses: ['beira_da_morte'],
        system: { resources: { pdv: { value: 0, max: 50 } }, death: { falls: 1 } },
    });
    log.cards.length = 0;
    const components = halveComponents([
        { amount: 6, types: [] },
        { amount: 1, types: ['ferida'] },
    ]);
    await actions.applyToActor(target, 3, false, [], { components });
    assert.equal(target.system.death.marks, 1);
    assert.doesNotMatch(JSON.stringify(log.cards), /iminente/i);
});

test('cartão sem flag do card (antigo, só botão): nada é aplicado e pede para rolar de novo (H3: o valor vem da flag)', async () => {
    reset();
    const legacy = makeActor();
    await apply(legacy, { nasApply: 'damage', amount: '6', types: 'ferida', crit: '0' });
    assert.deepEqual(state(legacy), { pdv: 50, wounds: 0, falls: 0 });
    assert.match(log.warns.at(-1) ?? '', /role o dano de novo/);
    // Cura de um card com flag (como o card novo grava): é a única ação que sai do relay sem dano.
    const { buildDamageCard } = await import('../module/core/damage-relay.mjs');
    log.cardFlags.push({ 'night-assassins': { damageCard: buildDamageCard({ total: 7, parts: [] }) } });
    const healed = makeActor({ system: { resources: { pdv: { value: 10 } } } });
    await apply(healed, { nasApply: 'heal', amount: '7' });
    assert.equal(healed.system.resources.pdv.value, 17);
});

// ---------------------------------------------------------------- Formas (Tipos de Dano: base 68 do Sol, base 57 do Magma)

const formOf = (id) => ({
    ...Object.values(FORMS)
        .flat()
        .find((f) => f.id === id),
    unlocked: true,
});
// Magma N1–N2 não têm Ferida (docs-sistema, Respiração do Magma): o dano inteiro é comum.
// Ferida do Magma só existe em N3–N4 e é condicional (≥2 ondas acertam); o catálogo ainda não modela isso.
// magma_04 N2 não rola acerto próprio: o VIT dos alvos decide o dano, então o dano sai direto (sem "Dano da Forma").
test('magma_03 N1 e magma_04 N2: sem Ferida pelos docs, o dano inteiro é comum', async () => {
    for (const [id, level, total, comAcerto] of [
        ['magma_03', 1, 9, true],
        ['magma_04', 2, 20, false],
    ]) {
        reset();
        const actor = makeActor({
            system: { derived: { breathingLevel: 5, breathing: { key: 'magma' } } },
        });
        nextRolls(...(comAcerto ? [{ total: 15 }] : []), { total });
        await actions.useForm(actor, formOf(id), level);
        if (comAcerto) await clickCard('[data-nas-form-damage]', formDamageButton().dataset);
        const { html, dataset } = cardButton('damage');
        assert.doesNotMatch(html, /parte em Ferida/, id);
        const target = makeActor();
        await apply(target, dataset);
        assert.deepEqual(state(target), { pdv: 50 - total, wounds: 0, falls: 0 }, id);
    }
});

// Respiração do Sol: a 5ª Forma é Cortante e a 7ª é Perfurante; o crítico do N4 da 7ª (1d4 em Ferida) ainda é manual.
test('sol_05 N2 e sol_07 N1: sem Ferida pelos docs, o dano inteiro é comum', async () => {
    for (const [id, level, total, type] of [
        ['sol_05', 2, 9, 'cortante'],
        ['sol_07', 1, 11, 'perfurante'],
    ]) {
        reset();
        const actor = makeActor({
            flags: {
                'night-assassins': {
                    pergaminhos: { [id]: { fragmentos: 3, compreendidos: 3, aprendida: true } },
                },
            },
            system: { derived: { breathingLevel: 5, breathing: { key: 'sol' } } },
        });
        // sol_07 é "Ataque ou Reação" (Sol 7): o diálogo de qual ação gastar é respondido com Ataque; o teste é do dano.
        if (id === 'sol_07') answerDialogs(['ataque']);
        nextRolls({ total: 15 }, { total });
        await actions.useForm(actor, formOf(id), level);
        await clickCard('[data-nas-form-damage]', formDamageButton().dataset);
        const { html, dataset } = cardButton('damage');
        assert.doesNotMatch(html, /parte em Ferida/, id);
        assert.deepEqual(formOf(id).levels.find((l) => l.level === level).damageTypes, [type], id);
        const target = makeActor();
        await apply(target, dataset);
        assert.deepEqual(state(target), { pdv: 50 - total, wounds: 0, falls: 0 }, id);
    }
});

test('pedra_01 N4 (Base 48): 2d4 são Ferida, 4d6 + FOR são Concussão; N1 é 1d4 Ferida + 1d6 Concussão', async () => {
    reset();
    const stoneUser = () =>
        makeActor({ system: { derived: { breathingLevel: 5, breathing: { key: 'pedra' } } } });
    // docs-sistema, Respiração da Pedra, Nível 4: "2d4 de Ferida + 4d6 + FOR de Concussão".
    // Segundo Impacto: sem rolagem de acerto própria ("Após acertar um ataque... Não exige nova rolagem de Acerto"), o dano sai direto.
    nextRolls({ total: 10 }, { total: 7 });
    await actions.useForm(stoneUser(), formOf('pedra_01'), 4);
    assert.deepEqual(log.rolls, ['4d6 + 3', '2d4']);
    const { dataset } = cardButton('damage');
    assert.deepEqual(JSON.parse(dataset.components), [
        { amount: 10, types: ['concussao'] },
        { amount: 7, types: ['ferida'] },
    ]);
    const target = makeActor();
    await apply(target, dataset);
    assert.deepEqual(state(target), { pdv: 40, wounds: 7, falls: 0 });
    reset();
    // docs-sistema, Nível 1: "1d4 de Ferida + 1d6 de Concussão" (não é Ferida pura).
    nextRolls({ total: 5 }, { total: 4 });
    await actions.useForm(stoneUser(), formOf('pedra_01'), 1);
    assert.deepEqual(log.rolls, ['1d6', '1d4']);
    const n1 = cardButton('damage').dataset;
    assert.deepEqual(JSON.parse(n1.components), [
        { amount: 5, types: ['concussao'] },
        { amount: 4, types: ['ferida'] },
    ]);
    const mixed = makeActor();
    await apply(mixed, n1);
    assert.deepEqual(state(mixed), { pdv: 45, wounds: 4, falls: 0 });
});

test('insetos_05: os 4d10 do ataque final são dano comum', async () => {
    assert.ok(formOf('insetos_05').levels.every((l) => l.damageTypes.length === 0 && !l.wound));
});

test('catálogo: todo nível que mistura Ferida a outro tipo diz qual parte é Ferida', () => {
    // Nível só de Ferida é inteiro Ferida (isWoundOnly): não precisa de `wound`. Ambíguo é Ferida + outro tipo.
    const loose = Object.values(FORMS)
        .flat()
        .filter((f) =>
            f.levels?.some(
                (l) =>
                    l.damageTypes?.includes('ferida') &&
                    l.damageTypes.some((t) => t !== 'ferida') &&
                    !l.wound
            )
        )
        .map((f) => f.id);
    assert.deepEqual(loose, []);
    // Marcado só como Ferida, mas somando atributo: foi assim que o FOR de Concussão da Pedra 1 N4 virava Ferida.
    const hidden = Object.values(FORMS)
        .flat()
        .flatMap((f) =>
            (f.levels ?? [])
                .filter(
                    (l) =>
                        l.damageTypes?.includes('ferida') &&
                        !l.wound &&
                        /@|[A-Z]{3}/.test(l.damage ?? '')
                )
                .map((l) => `${f.id} N${l.level}`)
        );
    assert.deepEqual(hidden, []);
});
