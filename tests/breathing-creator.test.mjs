import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formsFor, normalizeCustomBreathing, resolveBreathing } from '../module/core/breathing.mjs';
const valid = () => ({
    name: 'Respiração da Maré de Sangue',
    description: 'Homebrew de teste.',
    forms: [
        {
            name: 'Onda Vermelha',
            nameJp: 'Ichi no Kata',
            requiredBreathingLevel: 1,
            actionId: 'unica',
            baseDamageType: 'cortante, perfurante',
            description: 'Um corte que acompanha a maré.',
            requirement: 'Precisa de arma cortante.',
            levels: [
                {
                    level: 1,
                    cost: 1,
                    damage: '1d8',
                    effect: '1d8 de dano.',
                    status: '',
                },
                {
                    level: 2,
                    cost: 2,
                    damage: '2d8',
                    effect: '2d8 de dano.',
                    status: 'Sangramento',
                },
                {
                    level: 3,
                    cost: 0,
                    damage: '',
                    effect: '',
                    status: '',
                },
                {
                    level: 4,
                    cost: 0,
                    damage: '',
                    effect: '',
                    status: '',
                },
            ],
        },
    ],
});
test('Breathing creator: valid homebrew keeps action, levels and damage types', () => {
    const result = normalizeCustomBreathing(valid());
    assert.equal(result.ok, true, result.errors.join(' '));
    const form = result.value.forms[0];
    assert.equal(form.id, 'custom_1_onda_vermelha');
    assert.equal(form.action.label, 'Ação Única');
    assert.deepEqual(form.action.keys, ['unica']);
    assert.deepEqual(
        form.levels.map((l) => l.level),
        [1, 2],
        'blank levels are dropped'
    );
    assert.deepEqual(form.levels[0].damageTypes, ['cortante', 'perfurante']);
});
test('Breathing creator: refuses missing name, missing Form and empty levels', () => {
    const noName = normalizeCustomBreathing({
        ...valid(),
        name: ' ',
    });
    assert.equal(noName.ok, false);
    assert.match(noName.errors.join(' '), /nome.*Respiração/i);
    const noForms = normalizeCustomBreathing({
        name: 'X',
        forms: [],
    });
    assert.equal(noForms.ok, false);
    assert.match(noForms.errors.join(' '), /pelo menos uma Forma/i);
    const empty = valid();
    empty.forms[0].levels = [];
    const noLevels = normalizeCustomBreathing(empty);
    assert.equal(noLevels.ok, false);
    assert.match(noLevels.errors.join(' '), /pelo menos um nível/i);
});
test('Breathing creator: level below the Form minimum is an error', () => {
    const data = valid();
    data.forms[0].requiredBreathingLevel = 3;
    data.forms[0].levels = [
        {
            level: 2,
            cost: 2,
            damage: '2d8',
            effect: '',
            status: '',
        },
    ];
    const result = normalizeCustomBreathing(data);
    assert.equal(result.ok, false);
    assert.match(result.errors.join(' '), /abaixo do mínimo 3/);
});
test('Breathing creator: custom Breathing resolves by name and unlocks forms by level', () => {
    const custom = normalizeCustomBreathing(valid()).value;
    const resolved = resolveBreathing('respiracao da mare de sangue', custom);
    assert.equal(resolved?.custom, true);
    assert.equal(resolved?.forms.length, 1);
    const form1 = formsFor(resolved, 1)[0];
    assert.equal(form1.unlocked, true);
    assert.equal(form1.entry.level, 1);
    const form2 = formsFor(resolved, 2)[0];
    assert.equal(form2.entry.level, 2);
    assert.equal(form2.available.length, 2);
    assert.equal(
        resolveBreathing('Respiração da Água', custom)?.key,
        'agua',
        'different name falls back to the catalog'
    );
});
