import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FORMS } from '../module/core/breathing.mjs';
import {
    FORM_BUFFS,
    FORM_BUFF_TEXT_ONLY,
    formBuffPlan,
    nextFormRd,
    unmappedBuffs,
} from '../module/core/form-buffs.mjs';
import { flatReductionCut, tickFormRd } from '../module/core/damage.mjs';
import {
    consumeReminders,
    dropTimedReminders,
    matchingReminders,
    reminderSummary,
    tickReminderTurns,
} from '../module/core/reminders.mjs';
const ALL = Object.values(FORMS).flat();
const byId = new Map(ALL.map((form) => [form.id, form]));
const levelOf = (formId, level) => byId.get(formId).levels.find((l) => l.level === level);
const ATTRS = {
    fdv: 4,
};
/* ------------------------------------------------------------------ */
/* Contrato: o mapa só fala do que existe na ficha/catálogo            */
/* ------------------------------------------------------------------ */
test('contrato: toda linha mapeada existe no catálogo e bate com o texto do buff', () => {
    for (const [formId, levels] of Object.entries(FORM_BUFFS)) {
        assert.ok(byId.has(formId), `${formId} não existe no catálogo`);
        for (const [level, row] of Object.entries(levels)) {
            const entry = levelOf(formId, Number(level));
            const label = `${formId} N${level}`;
            assert.ok(entry, `${label} não existe no catálogo`);
            assert.ok(entry.buff, `${label} sem buff no catálogo`);
            const turns = entry.buff.match(/durante (\d+) turnos/);
            for (const e of row.effects) {
                if (e.kind === 'rd')
                    assert.match(entry.buff, new RegExp(`RD ${e.amount}\\b`), label);
                else if (e.attr) assert.match(entry.buff, /\+FDV/, label);
                else
                    assert.ok(
                        entry.buff.includes(`+${e.bonus} `),
                        `${label}: +${e.bonus} fora de "${entry.buff}"`
                    );
                if (turns && e.turns)
                    assert.equal(e.turns, Number(turns[1]), `${label}: duração diverge da ficha`);
            }
        }
    }
});
test('contrato: o que não é automatizado fica listado, com motivo', () => {
    const listed = unmappedBuffs();
    const at = (formId, level) => listed.find((x) => x.formId === formId && x.level === level);
    // chamas_02 inteiro fica texto, com o motivo declarado.
    for (const level of [2, 3, 4]) {
        assert.equal(
            at('chamas_02', level)?.reason,
            FORM_BUFF_TEXT_ONLY.chamas_02,
            `chamas_02 N${level}`
        );
        assert.equal(at('chamas_02', level)?.text, levelOf('chamas_02', level).buff);
    }
    // Partes que sobram de linhas mapeadas (recuperação, explosão, retaliação) ficam listadas.
    assert.match(at('neve_06', 3)?.text ?? '', /recupera 2 PDV/);
    assert.match(at('neve_06', 4)?.text ?? '', /6d4/);
    assert.match(at('magma_06', 3)?.text ?? '', /retaliação de 1d6/);
    assert.match(at('magma_06', 4)?.text ?? '', /retaliação de 1d8/);
    // Linha mapeada inteira não aparece na lista.
    for (const level of [1, 2, 3, 4])
        assert.equal(at('neve_01', level), undefined, `neve_01 N${level}`);
    assert.equal(at('magma_06', 2), undefined, 'magma_06 N2 é RD inteira');
});
test('contrato: a lista do que fica texto nas Formas mapeadas e no chamas_02 é exata', () => {
    const scope = new Set([...Object.keys(FORM_BUFFS), 'chamas_02']);
    assert.deepEqual(
        unmappedBuffs()
            .filter((x) => scope.has(x.formId))
            .map((x) => [x.formId, x.level]),
        [
            ['chamas_02', 2],
            ['chamas_02', 3],
            ['chamas_02', 4],
            ['magma_06', 3],
            ['magma_06', 4],
            ['neve_06', 3],
            ['neve_06', 4],
        ]
    );
});
test('contrato: o que sobra de cada nível mapeado é exato, e cada cláusula citada existe no catálogo', () => {
    const expected = {
        'neve_06|3': {
            manual: 'recupera 2 PDV ou 1 PDR ao aplicar Congelar',
            clause: 'recupera 2 PDV ou 1 PDR',
        },
        'neve_06|4': {
            manual: 'recupera 2 PDV ou 1 PDR ao aplicar Congelar; a explosão de 6d4 só quando um inimigo chega a 5 Congelar (o cartão rola o 6d4 já na ativação: aplicar só nessa condição)',
            clause: 'recupera 2 PDV ou 1 PDR',
        },
        'magma_06|3': {
            manual: 'retaliação de 1d6 de Concussão no primeiro contato corpo a corpo de cada rodada',
            clause: 'retaliação de 1d6',
        },
        'magma_06|4': {
            manual: 'retaliação de 1d8 + FDV de Concussão no primeiro contato corpo a corpo de cada rodada',
            clause: 'retaliação de 1d8 + FDV',
        },
    };
    for (const [formId, levels] of Object.entries(FORM_BUFFS)) {
        for (const level of Object.keys(levels)) {
            const key = `${formId}|${level}`;
            const plan = formBuffPlan(formId, levelOf(formId, Number(level)), {
                name: 'x',
            });
            if (!expected[key]) {
                assert.equal(plan.manual, '', `${key}: nada deveria sobrar`);
                continue;
            }
            assert.equal(plan.manual, expected[key].manual, `${key}: texto que sobra`);
            assert.ok(
                levelOf(formId, Number(level)).buff.includes(expected[key].clause),
                `${key}: cláusula fora do catálogo`
            );
        }
    }
});
test('contrato: todo buff do catálogo está mapeado ou listado, sem sobra', () => {
    const listed = unmappedBuffs();
    for (const form of ALL) {
        for (const entry of form.levels) {
            if (!entry.buff) continue;
            const mapped = FORM_BUFFS[form.id]?.[entry.level];
            const isListed = listed.some((x) => x.formId === form.id && x.level === entry.level);
            if (!mapped) {
                assert.ok(isListed, `${form.id} N${entry.level} sem mapa e sem listagem`);
                continue;
            }
            assert.equal(
                isListed,
                Boolean(mapped.manual),
                `${form.id} N${entry.level}: mapa e lista divergem`
            );
        }
    }
});
/* ------------------------------------------------------------------ */
/* O plano de cada linha: escopo, valor, usos, turnos e canal          */
/* ------------------------------------------------------------------ */
test('neve_01 e neve_05: Acerto desta técnica, uso único com 1 turno de guarda', () => {
    const n2 = formBuffPlan('neve_01', levelOf('neve_01', 2), {
        name: 'Fluxo de Neve',
    });
    assert.deepEqual(
        n2.reminders.map(({ label, scope, bonus, uses, turns, channel }) => ({
            label,
            scope,
            bonus,
            uses,
            turns,
            channel,
        })),
        [
            {
                label: 'Fluxo de Neve N2: +2 em Acerto nesta técnica',
                scope: 'acerto',
                bonus: '+2',
                uses: 1,
                turns: 1,
                channel: '',
            },
        ]
    );
    const n3 = formBuffPlan('neve_05', levelOf('neve_05', 3), {
        name: 'Avalanche Negativa',
    });
    assert.deepEqual(
        n3.reminders.map((r) => [r.bonus, r.uses, r.turns]),
        [['+2', 1, 1]]
    );
    const n1 = formBuffPlan('neve_05', levelOf('neve_05', 1), {
        name: 'Avalanche Negativa',
    });
    assert.deepEqual(
        n1.reminders.map((r) => r.bonus),
        ['+1']
    );
});
test('neve_04 N3: Esquiva e Bloqueio +2 e Acerto +1, 2 turnos, sem usos; N1 é só +1 em defesa', () => {
    const n3 = formBuffPlan('neve_04', levelOf('neve_04', 3), {
        name: 'Coração de Gelo',
    });
    assert.equal(n3.source, 'forma:neve_04');
    assert.deepEqual(
        n3.reminders.map(({ scope, bonus, uses, turns }) => ({
            scope,
            bonus,
            uses,
            turns,
        })),
        [
            {
                scope: 'defesa',
                bonus: '+2',
                uses: 0,
                turns: 2,
            },
            {
                scope: 'acerto',
                bonus: '+1',
                uses: 0,
                turns: 2,
            },
        ]
    );
    assert.equal(n3.rd, null);
    assert.equal(n3.manual, '');
    const n1 = formBuffPlan('neve_04', levelOf('neve_04', 1), {
        name: 'Coração de Gelo',
    });
    assert.deepEqual(
        n1.reminders.map((r) => [r.scope, r.bonus]),
        [['defesa', '+1']]
    );
});
test('neve_06: FDV lido na ativação; N1 só Acerto, N2+ também dano; 3 turnos; recuperação fica manual', () => {
    const n1 = formBuffPlan('neve_06', levelOf('neve_06', 1), {
        name: 'Abaixo de Zero',
        attributes: ATTRS,
    });
    assert.deepEqual(
        n1.reminders.map((r) => [r.scope, r.bonus, r.turns, r.uses]),
        [['acerto', '+4', 3, 0]]
    );
    const n2 = formBuffPlan('neve_06', levelOf('neve_06', 2), {
        name: 'Abaixo de Zero',
        attributes: ATTRS,
    });
    assert.deepEqual(
        n2.reminders.map((r) => [r.scope, r.bonus, r.turns]),
        [
            ['acerto', '+4', 3],
            ['dano', '+4', 3],
        ]
    );
    const n3 = formBuffPlan('neve_06', levelOf('neve_06', 3), {
        name: 'Abaixo de Zero',
        attributes: ATTRS,
    });
    assert.match(n3.manual, /recupera 2 PDV ou 1 PDR/);
    assert.equal(n3.reminders.length, 2);
});
test('chamas_04: Bloqueio contra o ataque anunciado (canal bloqueio), uso único com 1 turno de guarda', () => {
    for (const level of [1, 2, 3, 4]) {
        const plan = formBuffPlan('chamas_04', levelOf('chamas_04', level), {
            name: 'Ondulação',
        });
        assert.deepEqual(
            plan.reminders.map(({ scope, channel, bonus, uses, turns }) => ({
                scope,
                channel,
                bonus,
                uses,
                turns,
            })),
            [
                {
                    scope: 'defesa',
                    channel: 'bloqueio',
                    bonus: `+${level}`,
                    uses: 1,
                    turns: 1,
                },
            ]
        );
    }
});
test('magma_06: RD fixa 4/6/8 contra físico, 1 turno; retaliação fica manual; N1 não existe', () => {
    const n2 = formBuffPlan('magma_06', levelOf('magma_06', 2), {
        name: 'Armadura do Rei',
    });
    assert.deepEqual(n2.rd, {
        amount: 4,
        types: ['cortante', 'perfurante', 'concussao'],
        turns: 1,
        source: 'forma:magma_06',
    });
    assert.deepEqual(n2.reminders, []);
    assert.equal(n2.manual, '');
    const n3 = formBuffPlan('magma_06', levelOf('magma_06', 3), {
        name: 'Armadura do Rei',
    });
    assert.equal(n3.rd.amount, 6);
    assert.match(n3.manual, /retaliação de 1d6/);
    assert.equal(
        formBuffPlan('magma_06', levelOf('magma_06', 4), {
            name: 'x',
        }).rd.amount,
        8
    );
});
test('chamas_02 e formas sem mapa: nada automatizado, o texto inteiro fica como manual', () => {
    const plan = formBuffPlan('chamas_02', levelOf('chamas_02', 2), {
        name: 'Fogo Desconhecido',
    });
    assert.equal(plan.mapped, false);
    assert.deepEqual(plan.reminders, []);
    assert.equal(plan.rd, null);
    assert.equal(plan.manual, levelOf('chamas_02', 2).buff);
});
/* ------------------------------------------------------------------ */
/* Relógio por turnos: o que vale quando                               */
/* ------------------------------------------------------------------ */
test('relógio por turnos: 2 turnos do Coração de Gelo valem na ativação e em mais um início do turno do dono', () => {
    let state = formBuffPlan('neve_04', levelOf('neve_04', 3), {
        name: 'Coração de Gelo',
    }).reminders;
    assert.equal(state.length, 2, 'ativação: os dois valem');
    state = tickReminderTurns(state);
    assert.deepEqual(
        state.map((r) => r.turns),
        [1, 1],
        '1º início do turno do dono: ainda valem'
    );
    state = tickReminderTurns(state);
    assert.deepEqual(state, [], '2º início do turno do dono: acabaram');
});
test('relógio por turnos: uso único sai na rolagem, ou no início do próximo turno do dono se ninguém rolar', () => {
    const plan = formBuffPlan('neve_01', levelOf('neve_01', 1), {
        name: 'Fluxo de Neve',
    }).reminders;
    assert.deepEqual(consumeReminders(plan, [plan[0].id]), [], 'rolagem consome');
    assert.deepEqual(tickReminderTurns(plan), [], 'sem rolagem, o turno do dono encerra');
});
test('relógio por turnos: RD do Magma vale até o início do próximo turno do dono', () => {
    const rd = formBuffPlan('magma_06', levelOf('magma_06', 2), {
        name: 'Armadura do Rei',
    }).rd;
    const next = tickFormRd(rd);
    assert.equal(next.amount, 0);
    assert.equal(next.turns, 0);
    assert.deepEqual(next.types, []);
    assert.equal(tickFormRd(undefined).turns, 0);
});
test('entradas sem tempo (manuais e de passivas) não mudam com o turno', () => {
    const manual = {
        id: 'm',
        label: 'Bênção',
        scope: 'todos',
        mode: '',
        bonus: '+1',
        uses: 0,
        source: 'manual',
    };
    assert.deepEqual(tickReminderTurns([manual]), [manual]);
    assert.deepEqual(tickReminderTurns(undefined), []);
});
test('ao acabar o combate, só os lembretes com tempo saem', () => {
    const keep = {
        id: 'k',
        label: 'Vantagem',
        scope: 'defesa',
        mode: 'vantagem',
        bonus: '',
        uses: 1,
        turns: 0,
        source: 'manual',
    };
    const timed = {
        id: 't',
        label: 'Coração de Gelo',
        scope: 'defesa',
        mode: '',
        bonus: '+1',
        uses: 0,
        turns: 2,
        source: 'forma:neve_04',
    };
    assert.deepEqual(dropTimedReminders([keep, timed]), [keep]);
});
/* ------------------------------------------------------------------ */
/* Leitura: canal, resumo e RD                                         */
/* ------------------------------------------------------------------ */
test('lembrete de canal só Bloqueio não aparece para Esquiva, mesmo com escopo defesa', () => {
    const list = [
        {
            id: 'a',
            label: 'Ondulação',
            scope: 'defesa',
            channel: 'bloqueio',
            mode: '',
            bonus: '+2',
            uses: 1,
            turns: 1,
            source: 'forma:chamas_04',
        },
        {
            id: 'b',
            label: 'Duro como Aço',
            scope: 'defesa',
            channel: '',
            mode: 'vantagem',
            bonus: '',
            uses: 1,
            source: 'metal',
        },
    ];
    assert.deepEqual(
        matchingReminders(list, 'defesa', 'bloqueio').map((r) => r.id),
        ['a', 'b']
    );
    assert.deepEqual(
        matchingReminders(list, 'defesa', 'esquiva').map((r) => r.id),
        ['b']
    );
    assert.deepEqual(
        matchingReminders(list, 'defesa').map((r) => r.id),
        ['b']
    );
});
test("resumo mostra turnos e usos; 'permanente' só quando não há tempo nem uso", () => {
    assert.equal(
        reminderSummary({
            mode: '',
            bonus: '+2',
            uses: 0,
            turns: 2,
        }),
        '+2 · 2 turnos'
    );
    assert.equal(
        reminderSummary({
            mode: '',
            bonus: '+2',
            uses: 1,
            turns: 1,
        }),
        '+2 · 1 turno · 1 uso'
    );
    assert.equal(
        reminderSummary({
            mode: 'vantagem',
            bonus: '',
            uses: 1,
            turns: 0,
        }),
        'Vantagem · 1 uso'
    );
    assert.equal(
        reminderSummary({
            mode: '',
            bonus: '+1',
            uses: 0,
            turns: 0,
        }),
        '+1 · permanente'
    );
});
test('Redução de Dano fixa: só o físico comum, sem passar do dano e sem tocar em Ferida ou elemento', () => {
    const rd = {
        amount: 4,
        turns: 1,
        types: ['cortante', 'perfurante', 'concussao'],
        source: 'forma:magma_06',
    };
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 10,
                    types: ['cortante'],
                },
            ],
            rd
        ),
        4
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 3,
                    types: ['concussao'],
                },
            ],
            rd
        ),
        3,
        'não passa do dano do golpe'
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 6,
                    types: ['fogo'],
                },
            ],
            rd
        ),
        0,
        'fogo passa inteiro'
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 5,
                    types: ['ferida'],
                },
                {
                    amount: 4,
                    types: ['cortante'],
                },
            ],
            rd
        ),
        4
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 5,
                    types: ['ferida'],
                },
            ],
            rd
        ),
        0,
        'Ferida pura não é reduzida'
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 10,
                    types: ['cortante'],
                },
            ],
            {
                ...rd,
                turns: 0,
            }
        ),
        0
    );
    assert.equal(
        flatReductionCut(
            [
                {
                    amount: 10,
                    types: ['cortante'],
                },
            ],
            undefined
        ),
        0
    );
});
test('RD de Formas não acumula: a maior ativa fica; a mesma Forma troca; uma inativa cede', () => {
    const six = {
        amount: 6,
        turns: 1,
        types: [],
        source: 'forma:magma_06',
    };
    const four = {
        amount: 4,
        turns: 1,
        types: [],
        source: 'forma:outra',
    };
    assert.deepEqual(nextFormRd(undefined, four), four);
    assert.deepEqual(nextFormRd(six, four), six, 'menor não troca a ativa');
    assert.deepEqual(nextFormRd(four, six), six, 'maior troca');
    assert.deepEqual(
        nextFormRd(
            {
                ...six,
                turns: 0,
            },
            four
        ),
        four,
        'inativa cede'
    );
    const again = {
        amount: 4,
        turns: 1,
        types: [],
        source: 'forma:magma_06',
    };
    assert.deepEqual(nextFormRd(six, again), again, 'a mesma Forma troca');
});
