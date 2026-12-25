import assert from 'node:assert/strict';
import { test } from 'node:test';
import { levelUpChatLine, shortMilestoneLabel } from '../module/core/milestone-summary.mjs';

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
    assert.equal(shortMilestoneLabel('Escolha da Classe/Especialização'), 'Escolha da Classe/Especialização');
    assert.equal(shortMilestoneLabel(undefined), '');
    assert.equal(shortMilestoneLabel(''), '');
});

test('level-up chat is one mechanical line', () => {
    const line = levelUpChatLine({
        before: { pdv: 150, pdr: 69 },
        after: { pdv: 169, pdr: 75 },
        folego: 6,
        stageLabel: 'Patente',
        patente: 'Kinoe',
        breathingLevel: 3,
        marks: ['Mundo Transparente Grau III'],
    });
    assert.equal(
        line,
        'PDV 150→169 · PDR 69→75 · Fôlego 6 · Patente Kinoe · Respiração N3 · Mundo Transparente Grau III'
    );
    assert.equal(line.includes('\n'), false);
});

test('level-up chat without marks has no trailing separator and skips empty marks', () => {
    const line = levelUpChatLine({
        before: { pdv: 10, pdr: 4 },
        after: { pdv: 12, pdr: 5 },
        folego: 3,
        stageLabel: 'Estágio',
        patente: 'Tsuchinoe',
        breathingLevel: 2,
        marks: [null, '', 'Rank B'],
    });
    assert.equal(line, 'PDV 10→12 · PDR 4→5 · Fôlego 3 · Estágio Tsuchinoe · Respiração N2 · Rank B');
    const bare = levelUpChatLine({
        before: { pdv: 1, pdr: 1 },
        after: { pdv: 2, pdr: 2 },
        folego: 1,
        stageLabel: 'Patente',
        patente: 'Civil',
        breathingLevel: 1,
    });
    assert.equal(bare.endsWith('·'), false);
});
