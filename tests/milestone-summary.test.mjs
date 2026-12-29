import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
    levelUpChatLines,
    ruleNumbers,
    shortMilestoneLabel,
} from '../module/core/milestone-summary.mjs';
test('milestone label drops the parenthetical rule note', () => {
    assert.equal(
        shortMilestoneLabel('Mundo Transparente Grau I (elegível; requer cena e atributo 5+)'),
        'Mundo Transparente Grau I'
    );
    assert.equal(
        shortMilestoneLabel('Respiração Secundária nível 2 (Usuário de Duas Respirações)'),
        'Respiração Secundária nível 2'
    );
});
test('milestone label without a note is kept, and empty input is empty', () => {
    assert.equal(
        shortMilestoneLabel('Escolha da Classe/Especialização'),
        'Escolha da Classe/Especialização'
    );
    assert.equal(shortMilestoneLabel(undefined), '');
    assert.equal(shortMilestoneLabel(''), '');
});
test('level-up chat: vitals and stage on their own lines, one line per mark', () => {
    const lines = levelUpChatLines({
        before: {
            pdv: 150,
            pdr: 69,
        },
        after: {
            pdv: 169,
            pdr: 75,
        },
        folego: 6,
        stageLabel: 'Patente',
        patente: 'Kinoe',
        breathingLevel: 3,
        marks: ['Mundo Transparente Grau III'],
    });
    assert.deepEqual(lines, [
        'PDV 150→169 · PDR 69→75 · Fôlego 6',
        'Patente Kinoe · Respiração N3',
        'Mundo Transparente Grau III',
    ]);
});
test('level-up chat without marks has only the two base lines; empty marks are dropped', () => {
    const lines = levelUpChatLines({
        before: {
            pdv: 10,
            pdr: 4,
        },
        after: {
            pdv: 12,
            pdr: 5,
        },
        folego: 3,
        stageLabel: 'Estágio',
        patente: 'Tsuchinoe',
        breathingLevel: 2,
        marks: [null, '', 'Rank B'],
    });
    assert.deepEqual(lines, [
        'PDV 10→12 · PDR 4→5 · Fôlego 3',
        'Estágio Tsuchinoe · Respiração N2',
        'Rank B',
    ]);
    const bare = levelUpChatLines({
        before: {
            pdv: 1,
            pdr: 1,
        },
        after: {
            pdv: 2,
            pdr: 2,
        },
        folego: 1,
        stageLabel: 'Patente',
        patente: 'Civil',
        breathingLevel: 1,
    });
    assert.equal(bare.length, 2);
});
test('ruleNumbers copies the numbers the rule text states, unique and in order', () => {
    assert.deepEqual(
        ruleNumbers(
            'Gaste **2 PDR** para abrir. Causa **+2d6** de dano em alvo a até 9m. Repita: 2 PDR.'
        ),
        ['2 PDR', '+2d6', '9m']
    );
    assert.deepEqual(ruleNumbers('Você ganha 3 cargas de Pólvora; cada carga vale 10%.'), [
        '3 cargas',
        '10%',
    ]);
});
test('ruleNumbers ignores plain numbers and words that only start with m', () => {
    assert.deepEqual(ruleNumbers('Nível 6 e 1 natural; use duas mãos com a arma.'), []);
    assert.deepEqual(ruleNumbers(''), []);
    assert.deepEqual(ruleNumbers(undefined), []);
});
test('ruleNumbers caps the list at the limit', () => {
    assert.deepEqual(ruleNumbers('1d4 2d6 3d8 4d10', 2), ['1d4', '2d6']);
});
