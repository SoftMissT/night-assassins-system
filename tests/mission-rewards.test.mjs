import test from 'node:test';
import assert from 'node:assert/strict';
import { computeReward, BASE_PAY, SECONDARY_PAY } from '../module/core/mission-rewards.mjs';
const total = (reward, official) => computeReward(reward, official).perSurvivor;
const sumOf = (result) => result.breakdown.reduce((acc, line) => acc + line.value, 0);
test('tabela base do Guia §1 (C30 B50 A80 S100 SS130)', () => {
    assert.deepEqual(BASE_PAY, {
        C: 30,
        B: 50,
        A: 80,
        S: 100,
        SS: 130,
    });
});
test('§4 bônus secundário por classe (exemplo S maior = +40)', () => {
    assert.equal(SECONDARY_PAY.S.major, 40);
    assert.equal(SECONDARY_PAY.C.minor, 5);
    assert.equal(SECONDARY_PAY.SS.major, 50);
});
test('Guia §12: Classe C com 1 civil salvo = 35', () => {
    assert.equal(
        total(
            {
                civilians: 'some',
            },
            'C'
        ),
        35
    );
});
test('Guia §13: Classe B reclassificada para A com prova clara = 80; com maioria de civis = 90', () => {
    const base = {
        realClass: 'A',
        proof: 'clear',
    };
    assert.equal(total(base, 'B'), 80);
    assert.equal(
        total(
            {
                ...base,
                civilians: 'most',
            },
            'B'
        ),
        90
    );
});
test('Guia §14: Classe A com dano evitável a civis (-10) = 70', () => {
    const reward = {
        penalties: [
            {
                kind: 'civis',
                value: 10,
            },
        ],
    };
    assert.equal(total(reward, 'A'), 70);
});
test('Guia §15: Classe S com secundário Maior (+40) e bônus livre de informação (+20) = 160', () => {
    const reward = {
        secondary: [
            {
                label: 'Resgatar informante',
                size: 'major',
            },
        ],
        extras: [
            {
                label: 'Bônus de Informação',
                value: 20,
            },
        ],
    };
    assert.equal(total(reward, 'S'), 160);
});
test('§3: reclassificação parcial paga metade da diferença (B→A = 50+15 = 65)', () => {
    assert.equal(
        total(
            {
                realClass: 'A',
                proof: 'partial',
            },
            'B'
        ),
        65
    );
});
test('§3: sem prova a reclassificação não paga; Classe Real menor também não', () => {
    assert.equal(
        total(
            {
                realClass: 'A',
                proof: 'none',
            },
            'B'
        ),
        50
    );
    assert.equal(
        total(
            {
                realClass: 'C',
                proof: 'clear',
            },
            'B'
        ),
        50
    );
});
test('§3: prova parcial sobre a diferença da tabela base (metade exata)', () => {
    // C→B = 20 de diferença, parcial = 10; B→S = 50 de diferença, parcial = 25
    assert.equal(
        total(
            {
                realClass: 'B',
                proof: 'partial',
            },
            'C'
        ),
        40
    );
    assert.equal(
        total(
            {
                realClass: 'S',
                proof: 'partial',
            },
            'B'
        ),
        75
    );
});
test('§4: no máximo dois bônus secundários contam', () => {
    const reward = {
        secondary: [
            {
                size: 'minor',
            },
            {
                size: 'minor',
            },
            {
                size: 'major',
            },
        ],
    };
    assert.equal(total(reward, 'C'), 30 + 5 + 5);
});
test('§4: tamanho de bônus inválido é ignorado', () => {
    assert.equal(
        total(
            {
                secondary: [
                    {
                        size: 'gigante',
                    },
                ],
            },
            'C'
        ),
        30
    );
});
test('§6: abate com prova paga cheio; sem prova paga metade (arredonda para baixo)', () => {
    assert.equal(
        total(
            {
                kills: [
                    {
                        kind: 'elite',
                        proof: true,
                    },
                ],
            },
            'A'
        ),
        80 + 20
    );
    assert.equal(
        total(
            {
                kills: [
                    {
                        kind: 'elite',
                        proof: false,
                    },
                ],
            },
            'A'
        ),
        80 + 10
    );
    assert.equal(
        total(
            {
                kills: [
                    {
                        kind: 'minion',
                        proof: false,
                    },
                ],
            },
            'C'
        ),
        30 + 2
    );
});
test('§6: abates do mesmo tipo e prova entram agrupados no breakdown', () => {
    const result = computeReward(
        {
            kills: [
                {
                    kind: 'oni',
                    proof: true,
                },
                {
                    kind: 'oni',
                    proof: true,
                },
            ],
        },
        'B'
    );
    assert.equal(result.perSurvivor, 50 + 20);
    const line = result.breakdown.find((l) => l.label.includes('Oni comum'));
    assert.match(line.label, /×2/);
    assert.equal(line.value, 20);
});
test('§6: tipo de abate desconhecido não paga', () => {
    assert.equal(
        total(
            {
                kills: [
                    {
                        kind: 'dragao',
                        proof: true,
                    },
                ],
            },
            'C'
        ),
        30
    );
});
test('§7: penalidade de tabela e penalidade livre subtraem', () => {
    const reward = {
        penalties: [
            {
                kind: 'relatorio',
            },
            {
                kind: 'custom',
                label: 'Perdeu o diário',
                value: 3,
            },
        ],
    };
    assert.equal(total(reward, 'A'), 80 - 5 - 3);
});
test('§7: penalidade zero não aparece no breakdown', () => {
    const result = computeReward(
        {
            penalties: [
                {
                    kind: 'prova',
                    value: 0,
                },
            ],
        },
        'C'
    );
    assert.equal(result.breakdown.length, 1);
});
test('§16: piso de 50% do Salário Base, com linha explícita no breakdown', () => {
    const result = computeReward(
        {
            penalties: [
                {
                    kind: 'custom',
                    label: 'Desastre',
                    value: 100,
                },
            ],
        },
        'B'
    );
    assert.equal(result.perSurvivor, 25);
    assert.equal(result.floor, 25);
    assert.equal(sumOf(result), result.perSurvivor);
    assert.ok(result.breakdown.some((l) => l.label.includes('Piso de 50%')));
});
test('§16: exceção (traição, deserção, crime) remove o piso e nunca paga abaixo de zero', () => {
    const reward = {
        exception: 'traicao',
        penalties: [
            {
                kind: 'custom',
                label: 'x',
                value: 100,
            },
        ],
    };
    const result = computeReward(reward, 'B');
    assert.equal(result.perSurvivor, 0);
    assert.equal(result.exception, 'traicao');
    assert.equal(sumOf(result), 0);
});
test('exceção desconhecida conta como sem exceção', () => {
    const result = computeReward(
        {
            exception: 'vingança',
            penalties: [
                {
                    kind: 'custom',
                    label: 'x',
                    value: 100,
                },
            ],
        },
        'B'
    );
    assert.equal(result.perSurvivor, 25);
    assert.equal(result.exception, 'none');
});
test('extras somam livre e valores negativos não viram bônus', () => {
    assert.equal(
        total(
            {
                extras: [
                    {
                        label: 'a',
                        value: 7,
                    },
                    {
                        label: 'b',
                        value: -9,
                    },
                ],
            },
            'C'
        ),
        37
    );
});
test('classe oficial inválida cai em C', () => {
    assert.equal(computeReward({}, 'Z').breakdown[0].value, 30);
});
test('o breakdown sempre soma o total por Exterminador', () => {
    const reward = {
        realClass: 'SS',
        proof: 'clear-civis',
        civilians: 'important',
        secondary: [
            {
                size: 'major',
            },
        ],
        kills: [
            {
                kind: 'boss',
                proof: false,
            },
        ],
        penalties: [
            {
                kind: 'fuga',
            },
        ],
        extras: [
            {
                label: 'x',
                value: 4,
            },
        ],
    };
    for (const official of ['C', 'B', 'A', 'S', 'SS']) {
        const result = computeReward(reward, official);
        assert.equal(sumOf(result), result.perSurvivor, official);
    }
});
