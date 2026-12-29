import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BREATHINGS, formsFor, resolveBreathing } from '../module/core/breathing.mjs';
import { CLASS_IDS } from '../module/core/classes.mjs';
import {
    breathingId,
    compatCost,
    pairCompatibility,
    secondaryBreathingLevel,
    variationSlots,
} from '../module/core/dual-breathing.mjs';
import {
    allowedTypes,
    breathingOptions,
    dualBreathingContext,
    newVariationId,
    removeVariation,
    saveVariation,
    secondaryUpdate,
    toDraft,
    variationFormHtml,
    baseFormGroups,
} from '../module/sheets/dual-breathing-ui.mjs';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const lang = JSON.parse(read('lang/pt-BR.json'));
const nameOf = (word) => BREATHINGS.find((b) => b.name.includes(word)).name;
const METAL = nameOf('Metal'),
    SANGUE = nameOf('Sangue'),
    CHAMAS = nameOf('Chamas'),
    NEVE = nameOf('Neve'),
    PEDRA = nameOf('Pedra');
/** Actor system data with the same derived values data/slayer.mjs prepares. */
function sys(level, { breathing = METAL, secondaryBreathing = SANGUE, pair = {}, ...rest } = {}) {
    const classId = rest.classId ?? CLASS_IDS.duasRespiracoes;
    const custom = rest.customBreathing ?? {
        name: '',
        forms: [],
    };
    const customSecondaryBreathing = rest.customSecondaryBreathing ?? {
        name: '',
        forms: [],
    };
    const breathingPair = {
        compat: '',
        compatNote: '',
        approved: false,
        ...pair,
    };
    const primary = resolveBreathing(breathing, custom) ?? null;
    const secondary = resolveBreathing(secondaryBreathing, customSecondaryBreathing) ?? null;
    const p = pairCompatibility(
        primary ?? breathing,
        secondary ?? secondaryBreathing,
        breathingPair.compat
    );
    return {
        variations: [],
        ...rest,
        classId,
        breathing,
        secondaryBreathing,
        customBreathing: custom,
        customSecondaryBreathing,
        breathingPair,
        derived: {
            breathing: primary,
            breathingLevel: 4,
            secondaryBreathing: secondary,
            secondaryLevel: secondaryBreathingLevel(level, classId),
            variationSlots: variationSlots(level, classId),
            classRank: 'C',
            breathingPair: {
                ...p,
                cost: compatCost(p.compat),
            },
        },
    };
}
const firstForm = (name, level = 1) =>
    formsFor(resolveBreathing(name), level).find((f) => f.unlocked && !f.passive);
const base = `primaria:${firstForm(METAL).id}`;
const draft = (over = {}) => ({
    name: 'Corte Rubro',
    type: 'menor',
    base,
    traits: ['elemento'],
    limitation: '1x por cena',
    ...over,
});
const stored = (id, over = {}) => ({
    id,
    name: id,
    type: 'menor',
    baseBreathing: 'primaria',
    baseFormId: firstForm(METAL).id,
    influenceBreathing: 'secundaria',
    traits: ['elemento'],
    action: '',
    extraCost: 0,
    targetArea: '',
    effect: '',
    limitation: 'x',
    description: '',
    approved: true,
    learnedAtRank: 'C',
    ...over,
});
test('painel só existe para Usuário de Duas Respirações e abre com a Secundária liberada', () => {
    assert.equal(
        dualBreathingContext(
            sys(20, {
                classId: CLASS_IDS.kakushi,
            })
        ),
        null
    );
    assert.equal(
        dualBreathingContext(sys(1), {
            editable: true,
        }).canChoose,
        false
    );
    const ctx = dualBreathingContext(sys(6), {
        editable: true,
        isGM: true,
    });
    assert.equal(ctx.canChoose, true);
    assert.equal(ctx.level, 2);
    assert.equal(ctx.options.filter((o) => o.selected).length, 1);
    assert.equal(breathingId(ctx.options.find((o) => o.selected).name), breathingId(SANGUE));
    assert.equal(ctx.options.find((o) => o.disabled).name, METAL);
});
test('compatibilidade: tabela, pendência e decisão do Mestre com o custo', () => {
    const view = (over) => dualBreathingContext(sys(6, over));
    const ok = view({});
    assert.equal(ok.compat.label, 'NA.Dual.Compat.compativel');
    assert.deepEqual(ok.cost, {
        pdr: 1,
        pdv: 0,
        pending: false,
    });
    const bad = view({
        breathing: CHAMAS,
        secondaryBreathing: NEVE,
    });
    assert.equal(bad.compat.label, 'NA.Dual.Compat.incompativel');
    assert.deepEqual(bad.cost, {
        pdr: 2,
        pdv: 2,
        pending: false,
    });
    const none = view({
        secondaryBreathing: PEDRA,
    });
    assert.equal(none.compat.label, 'NA.Dual.Compat.pendente');
    assert.equal(none.cost.pending, true);
    assert.ok(none.warnings.includes('NA.Dual.Warning.compatibilidade'));
    const forced = view({
        pair: {
            compat: 'incompativel',
        },
    });
    assert.equal(forced.compat.table, 'NA.Dual.Compat.compativel');
    assert.equal(forced.compat.label, 'NA.Dual.Compat.incompativel');
    assert.equal(forced.compat.fromGM, true);
});
test('campos do Mestre exigem Mestre e ficha editável', () => {
    assert.equal(
        dualBreathingContext(sys(6), {
            editable: true,
        }).gmEditable,
        false
    );
    assert.equal(
        dualBreathingContext(sys(6), {
            isGM: true,
        }).gmEditable,
        false
    );
    assert.equal(
        dualBreathingContext(sys(6), {
            editable: true,
            isGM: true,
        }).gmEditable,
        true
    );
    const hbs = read('templates/actor/parts/dual-breathing.hbs');
    const gm = hbs.slice(
        hbs.indexOf('{{#if gmEditable}}'),
        hbs.indexOf('{{else}}{{#if compat.note}}')
    );
    assert.equal(
        [...hbs.matchAll(/name="system\./g)].length,
        [...gm.matchAll(/name="system\.breathingPair\./g)].length
    );
});
test('Secundária: recusa repetida e zera a aprovação do par ao trocar', () => {
    assert.deepEqual(secondaryUpdate(sys(6), METAL), {
        ok: false,
        errors: ['NA.Dual.Error.mesma-respiracao'],
        update: null,
    });
    const approved = sys(6, {
        pair: {
            approved: true,
            compat: 'compativel',
            compatNote: 'x',
        },
        variations: [stored('a')],
    });
    const { update } = secondaryUpdate(approved, PEDRA);
    assert.deepEqual(update['system.breathingPair'], {
        compat: '',
        compatNote: '',
        approved: false,
    });
    assert.equal(update['system.variations'][0].approved, false);
    assert.deepEqual(Object.keys(secondaryUpdate(approved, SANGUE).update), [
        'system.secondaryBreathing',
    ]);
    assert.equal(secondaryUpdate(approved, '').update['system.breathingPair'].approved, false);
});
test('duas Respirações próprias só colidem quando têm o mesmo nome', () => {
    const forms = resolveBreathing(PEDRA).forms ?? formsFor(resolveBreathing(PEDRA), 4);
    const own = sys(6, {
        breathing: 'Respiração do Trovão Negro',
        customBreathing: {
            name: 'Respiração do Trovão Negro',
            forms,
        },
    });
    assert.equal(secondaryUpdate(own, 'Respiração do Trovão Negro').ok, false);
    assert.equal(secondaryUpdate(own, 'Respiração da Lua Partida').ok, true);
});
test('seletor mantém a Respiração própria ou desconhecida que já está gravada', () => {
    const own = breathingOptions({
        stored: 'Respiração Minha',
        custom: {
            name: 'Respiração Minha',
            forms: [{}],
        },
    });
    assert.deepEqual(
        own.filter((o) => o.selected).map((o) => [o.name, o.own]),
        [['Respiração Minha', true]]
    );
    assert.equal(
        breathingOptions({
            stored: 'Antiga',
        }).find((o) => o.selected).name,
        'Antiga'
    );
    assert.equal(
        breathingOptions().some((o) => o.selected),
        false
    );
});
test('Variação nova: id único, influência da outra Respiração e array inteiro', () => {
    const system = sys(6, {
        variations: [stored('var-x')],
    });
    const ids = ['x', 'y'];
    const { ok, variations } = saveVariation(system, draft(), {
        random: () => ids.shift(),
    });
    assert.equal(ok, true);
    assert.equal(variations.length, 2);
    assert.equal(variations[1].id, 'var-y-1');
    assert.equal(variations[1].influenceBreathing, 'secundaria');
    assert.equal(system.variations.length, 1);
    assert.equal(
        newVariationId([], () => 'a'),
        'var-a'
    );
    assert.equal(
        newVariationId(
            [
                {
                    id: 'var-a',
                },
            ],
            () => 'a'
        ),
        'var-a-1'
    );
    assert.deepEqual(
        removeVariation(variations, 'var-x').map((v) => v.id),
        ['var-y-1']
    );
});
test('limite de vagas por tipo; editar não gasta outra vaga', () => {
    const full = sys(6, {
        variations: [stored('a'), stored('b')],
    });
    assert.deepEqual(allowedTypes(full.variations, full.derived.variationSlots), []);
    assert.deepEqual(saveVariation(full, draft()).errors, ['NA.Dual.Error.vaga']);
    assert.equal(
        saveVariation(full, draft(), {
            id: 'a',
        }).ok,
        true
    );
    assert.ok(
        saveVariation(
            full,
            draft({
                type: 'derivada',
            }),
            {
                id: 'a',
            }
        ).errors.includes('NA.Dual.Error.vaga')
    );
    assert.equal(
        dualBreathingContext(full, {
            editable: true,
        }).canAdd,
        false
    );
    const over = dualBreathingContext(
        sys(2, {
            variations: [stored('a'), stored('b')],
        })
    );
    assert.equal(over.overLimit, true);
    assert.equal(over.variations.length, 2);
});
test('validação: nome, técnica, traços e limitação', () => {
    const errors = (over, level = 18) =>
        saveVariation(sys(level), draft(over)).errors.map((e) => e.replace('NA.Dual.Error.', ''));
    assert.deepEqual(
        errors({
            name: ' ',
        }),
        ['nome']
    );
    assert.deepEqual(
        errors({
            base: 'primaria:nada',
        }),
        ['base']
    );
    assert.deepEqual(
        errors({
            traits: [],
        }),
        ['traco']
    );
    assert.deepEqual(
        errors({
            traits: ['elemento', 'forma'],
        }),
        ['limite-menor']
    );
    assert.deepEqual(
        errors({
            traits: ['defesa'],
        }),
        ['traco-menor']
    );
    assert.deepEqual(
        errors({
            type: 'derivada',
            traits: ['defesa', 'ritmo'],
        }),
        []
    );
    assert.deepEqual(
        errors({
            type: 'derivada',
            traits: ['defesa', 'ritmo', 'forma'],
        }),
        ['limite-derivada']
    );
    assert.deepEqual(
        errors({
            limitation: '',
        }),
        ['limitacao']
    );
    assert.deepEqual(
        saveVariation(sys(6), draft(), {
            id: 'sumiu',
        }).errors,
        ['NA.Dual.Error.removida']
    );
});
test('técnica da Secundária só até o nível liberado', () => {
    const AGUA = nameOf('Água');
    const locked = formsFor(resolveBreathing(AGUA), 4).find(
        (f) => !f.passive && f.requiredBreathingLevel === 2
    );
    const save = (level, id) =>
        saveVariation(
            sys(level, {
                secondaryBreathing: AGUA,
            }),
            draft({
                base: `secundaria:${id}`,
            })
        );
    // Level 4: first Variação slot, Secundária still on level 1. Level 6: Secundária on level 2.
    assert.deepEqual(save(4, locked.id).errors, ['NA.Dual.Error.base']);
    assert.equal(save(6, locked.id).ok, true);
    const first = save(4, firstForm(AGUA).id);
    assert.equal(first.ok, true);
    assert.equal(first.variations[0].influenceBreathing, 'primaria');
});
test('só o Mestre aprova; edição do jogador devolve à aprovação', () => {
    const system = sys(6, {
        variations: [stored('a')],
    });
    assert.equal(
        saveVariation(
            system,
            draft({
                approved: true,
            }),
            {
                id: 'a',
            }
        ).variations[0].approved,
        false
    );
    assert.equal(
        saveVariation(
            system,
            draft({
                approved: true,
            }),
            {
                id: 'a',
                isGM: true,
            }
        ).variations[0].approved,
        true
    );
});
test('custos: Derivada soma +1 PDR e a Composta mostra a fórmula sem lançar erro', () => {
    const ctx = dualBreathingContext(
        sys(18, {
            variations: [
                stored('m', {
                    extraCost: 2,
                }),
                stored('d', {
                    type: 'derivada',
                }),
                stored('c', {
                    type: 'composta',
                    baseFormId: 'sumiu',
                }),
            ],
        })
    );
    assert.deepEqual(
        ctx.variations.map((v) => [v.cost.pdr, v.cost.formula]),
        [
            [3, false],
            [2, false],
            [0, true],
        ]
    );
    assert.equal(ctx.variations[2].baseMissing, true);
});
test('diálogo escapa textos e mantém a técnica que saiu do catálogo', () => {
    const t = (key) => lang[key] ?? key;
    const system = sys(6);
    const html = variationFormHtml(
        toDraft(
            stored('a', {
                name: '"><img src=x>',
                baseFormId: 'sumiu',
            })
        ),
        {
            types: ['menor'],
            groups: baseFormGroups(system),
            t,
        }
    );
    assert.equal(html.includes('<img'), false);
    assert.match(html, /value="primaria:sumiu" selected/);
    assert.equal(html.includes('name="approved"'), false);
    assert.equal(html.includes('NA.Dual.'), false);
});
test('lang: chaves usadas existem e nenhuma é folha e pai ao mesmo tempo', () => {
    const sources = [
        'templates/actor/parts/dual-breathing.hbs',
        'module/sheets/dual-breathing-ui.mjs',
        'module/apps/variation-dialog.mjs',
        'module/apps/breathing-creator.mjs',
    ]
        .map(read)
        .join('\n');
    for (const [key] of sources.matchAll(/NA\.Dual\.[\w.-]*\w(?=['"])/g)) assert.ok(lang[key], key);
    const codes = [
        ...read('module/sheets/dual-breathing-ui.mjs').matchAll(/errors\.push\('([\w-]+)'/g),
    ].map((m) => m[1]);
    for (const code of [
        ...codes,
        'removida',
        'preco',
        'limitacao',
        'classe',
        'primaria-ausente',
        'mesma-respiracao',
        'limite-menor',
        'limite-derivada',
        'limite-composta',
        'traco-menor',
        'traco-composta',
    ])
        assert.ok(lang[`NA.Dual.Error.${code}`], code);
    const keys = Object.keys(lang);
    for (const key of keys)
        assert.equal(
            keys.some((k) => k.startsWith(`${key}.`)),
            false,
            key
        );
});
test('partial registrado, incluído uma vez e com ações ligadas na ficha', () => {
    assert.match(
        read('module/night-assassins.mjs'),
        /'nas-dual-breathing': `systems\/.*parts\/dual-breathing\.hbs`/
    );
    assert.equal(
        read('templates/actor/slayer-sheet.hbs').split('{{> nas-dual-breathing}}').length,
        2
    );
    const sheet = read('module/sheets/slayer-sheet.mjs');
    for (const [, action] of read('templates/actor/parts/dual-breathing.hbs').matchAll(
        /data-action="(\w+)"/g
    ))
        assert.match(sheet, new RegExp(`\\b${action}: this\\._on`), action);
});
