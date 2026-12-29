/**
 * Respiração da Neve, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Neve.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha: a primeira é a linha do próprio nível, que vira `note`). Valores que a ficha
 * não diz ficam em `unresolved`/`uncertain` com `Lnnn`. Custo de PDR = o escrito no nível; sem PDR escrito, null.
 *
 * Congelar (acúmulos no inimigo) é recurso de passiva com patamares 1, 3 e 5. Estado de Frio Extremo, Ressonância
 * Glacial e as intensificações da 4ª e da 6ª entram como passiva ou Item irmão com o mesmo `groupKey`.
 */
import {
    buff,
    dmg,
    extra,
    forma,
    gap,
    ganho,
    manobra,
    nivel,
    passiva,
    patamar,
    perda,
    recurso,
    recursoPassiva,
    status,
    teste,
} from './base.mjs';
export const KEY = 'neve';
export const FILE = 'Respiração da Neve.md';
/** Linhas que não viram Item: frontmatter e introdução (lore), declaradas. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Neve',
    },
    {
        from: 12,
        to: 27,
        kind: 'introducao',
        title: 'Introdução da Respiração da Neve',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const REACAO = manobra('Reação', 'one', ['reação']);
/** Congelar no alvo: acúmulos de 1 em 1 (até o limite da passiva). */
const congelar = (gain, when, condition = '') =>
    recurso('Congelar', {
        target: 'inimigo',
        gain,
        when,
        condition,
    });
/** Reaquecimento ao fim do Estado de Frio Extremo (L146, L148): 2d8 no Nível 3 e 3d8 no Nível 4, ao PDV atual. */
const REAQUECIMENTO = [
    dmg('2d8', {
        type: 'indefinido',
        scope: 'self',
        when: 'fim-do-estado',
        breathingLevel: 3,
    }),
    dmg('3d8', {
        type: 'indefinido',
        scope: 'self',
        when: 'fim-do-estado',
        breathingLevel: 4,
    }),
];
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Congelar',
        sheet: `${FILE}:L46-L63`,
        kind: 'passiva',
        order: 1,
        src: 'L48;L50;L52;L54;L56;L58;L60',
        resources: [
            recursoPassiva({
                name: 'Congelar',
                unit: 'acúmulo',
                cap: 5,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'ataque ou técnica da Neve que aplica Congelar (linhas de cada Forma)',
                    }),
                ],
                losses: [
                    perda(
                        'turno-sem-aplicacao',
                        'Degelo Gradual: após um turno completo sem nova aplicação, perde 1 acúmulo ao fim de cada turno do inimigo, até zero; nova aplicação interrompe (L60)'
                    ),
                    perda(
                        'patamar-5',
                        'Prisão Glacial consome os 5 acúmulos ao ser aplicada (L54)'
                    ),
                ],
                tiers: [
                    patamar(1, {
                        buff: [
                            buff('acerto', -1, {
                                target: 'alvo',
                                duration: 'enquanto-acumulo',
                                stacking: 'soma',
                                condition: '1 a 2 acúmulos (L50)',
                            }),
                        ],
                    }),
                    patamar(3, {
                        buff: [
                            buff('acerto', -2, {
                                target: 'alvo',
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: '3 a 4 acúmulos; substitui a penalidade anterior (L52)',
                            }),
                        ],
                    }),
                    patamar(5, {
                        apply: [
                            status('restricao', {
                                duration: {
                                    turns: null,
                                    until: 'proximo-turno',
                                },
                                condition: 'ao-atingir-patamar',
                                test: teste(
                                    'FOR',
                                    {
                                        base: 8,
                                        attrs: ['CAR'],
                                    },
                                    {
                                        onSuccess: 'evita',
                                        onFail: 'nada',
                                        who: 'alvo',
                                    }
                                ),
                            }),
                        ],
                        note: 'Prisão Glacial (L56): Restrição de Movimentos até o fim do próximo turno do inimigo; ele gasta a Ação de Ataque para teste de FOR contra CD 8 + CAR e se liberta.',
                    }),
                ],
            }),
        ],
        unresolved: [
            'L58: enquanto preso, o inimigo não acumula novos pontos de Congelar: o contrato não tem bloqueio de acúmulo.',
        ],
    }),
    passiva({
        name: 'Estado de Frio Extremo',
        sheet: `${FILE}:L134-L152`,
        kind: 'estado',
        order: 2,
        src: 'L136;L138;L140;L142;L144;L146;L148;L150;L152',
        // Uma vez por combate, compartilhada pelas duas intensificações (ativação por Coração de Gelo ou Abaixo de Zero).
        limits: {
            perCombat: 1,
        },
        // O reaquecimento (2d8 no Nível 3, 3d8 no Nível 4, ao PDV atual) vive nos Itens de intensificação, que ativam o Estado.
        uncertain: [
            'L142: duração proposta de 2 turnos, incluindo o da ativação; não tipada como duração fixa.',
            'L140: o limite de 1 por combate é compartilhado pelas duas intensificações (Coração de Gelo e Abaixo de Zero).',
        ],
        unresolved: [
            'L150: o reaquecimento não é reduzido por Resistência ou RD, não aplica Hipotermia e não é Dano de Ferida: o contrato de dano não tem essas flags.',
        ],
    }),
    passiva({
        name: 'Ressonância Glacial',
        sheet: `${FILE}:L164-L172`,
        kind: 'passiva',
        order: 3,
        src: 'L166;L168;L170;L172',
        limits: {
            perTurn: 1,
        },
        resources: [
            recursoPassiva({
                name: 'Congelar',
                unit: 'acúmulo',
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'Congelamento Direcionado (L168): ao afetar um inimigo com sucesso com outra Forma, durante o Estado de Frio Extremo',
                    }),
                ],
            }),
        ],
        states: [
            {
                name: 'Proteção Térmica',
                effects: [
                    buff('rd', 3, {
                        target: 'aliado',
                        duration: 'proximo-ataque',
                        stacking: 'soma',
                        condition:
                            'ao proteger ou ocultar aliado com outra Forma, durante o Estado (L170); até o início do próximo turno do usuário',
                    }),
                ],
            },
        ],
        unresolved: [
            'L166: a Ressonância usa uma vez por intervalo entre o início do turno e o início do próximo; o limite fica em perTurn 1, sem distinguir a Reação.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Fluxo de Neve: ataque corpo a corpo ou a até 5 m, Acerto com +2, 1 Congelar. */
    forma({
        ordinal: 1,
        itemKey: 'neve.1',
        name: 'Fluxo de Neve',
        nameJp: 'Ichi no Kata - Yuki no Nagare',
        sheet: `${FILE}:L28-L44`,
        maneuver: ESPECIAL,
        levels: [
            ['L38', '2d4', 1],
            ['L40', '2d6', 1],
            ['L42', '2d8', 2],
            ['L44', '2d10', 2],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L34;L36`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    bonus: 2,
                },
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                range: {
                    m: 5,
                    target: 'inimigo',
                },
                resource: [congelar(1, 'acerto')],
            })
        ),
    }),
    /* 2ª Inverno Sombrio: área de 5 m, Esquiva dos inimigos contra o Acerto do usuário, penalidades por 2 turnos. */
    forma({
        ordinal: 2,
        itemKey: 'neve.2',
        name: 'Inverno Sombrio',
        nameJp: 'Ni no Kata - Yūtsuna Fuyu',
        sheet: `${FILE}:L64-L88`,
        maneuver: ESPECIAL,
        levels: [
            ['L76', 2, -1, -1],
            ['L78', 2, -2, -2],
            ['L80', 3, -3, -3],
            ['L82', 4, -3, -4],
        ].map(([line, pdr, acerto, dano], i) =>
            nivel(i + 1, `${line};L70;L72;L74;L84;L86`, 'utilidade', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'esquiva',
                },
                test: teste(
                    'ESQUIVA',
                    {
                        fromRoll: 'acerto',
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                area: {
                    shape: 'circulo',
                    radius: 5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                resource: [congelar(1, 'falha-no-teste')],
                buff: [
                    buff('acerto', acerto, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        when: 'falha-no-teste',
                        condition:
                            'só quem falha na Esquiva; não se acumula com Congelar: vale só a maior penalidade (L86)',
                    }),
                    buff('dano-final', dano, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        when: 'falha-no-teste',
                        condition:
                            'penalidade de dano; só quem falha na Esquiva; não se acumula com Congelar (L86)',
                    }),
                ],
                limits: {
                    cooldown: 3,
                },
            })
        ),
    }),
    /* 3ª Nevasca (Única): Furtividade a aliado na área, uma vez por rodada; duração igual ao CAR. */
    forma({
        ordinal: 3,
        itemKey: 'neve.3',
        name: 'Nevasca',
        nameJp: 'San no Kata - Burizado',
        sheet: `${FILE}:L92-L112`,
        maneuver: UNICA,
        uncertain: [
            'L98: a nevasca dura um número de turnos igual ao CAR; a duração proposta de 2 a 4 turnos não é regra fixa (tipada como CAR).',
        ],
        levels: [
            ['L102', 0, 'concede Furtividade a um aliado por rodada'],
            [
                'L104',
                0,
                'efeito anterior; o aliado pode usar movimentação normal enquanto a cobertura o mantiver oculto (não tipado)',
            ],
            ['L106', 1, 'efeito anterior; +1 em testes de Furtividade realizados na nevasca'],
            ['L108', 2, 'efeitos anteriores; +2 em testes de Furtividade realizados na nevasca'],
        ].map(([line, bonus, cond], i) =>
            nivel(i + 1, `${line};L100;L110;L112`, 'utilidade', {
                cost: {
                    pdr: 3,
                },
                buff: [
                    buff('furtividade', bonus, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        turnsAttr: 'CAR',
                        condition: cond,
                    }),
                ],
                requires: [
                    {
                        kind: 'aliado-proximo',
                        value: 'aliado na área da nevasca; nunca o próprio usuário (L100)',
                    },
                ],
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 2,
                        when: 'uso',
                        per: 1,
                        condition:
                            'Sinergia (L110): aliado usuário de Água, Vento ou Cristal, uma vez por ativação',
                    }),
                ],
                limits: {
                    perRound: 1,
                },
                // "Efeito anterior" (L104) carrega para N3 e N4: a movimentação enquanto oculto continua pendente.
                unresolved:
                    i >= 1
                        ? [
                              'L104: movimentação normal enquanto oculto: o contrato não tem movimento condicionado à cobertura.',
                          ]
                        : [],
            })
        ),
        unresolved: [
            'L96: o raio da nevasca não é dito; a área não é tipada.',
            'L112: Furtividade concedida não é Invisibilidade; o contrato não tem status de Furtividade.',
        ],
    }),
    /* 4ª Coração de Gelo (base) e intensificação (Onda Térmica, Item irmão com o mesmo groupKey). */
    forma({
        ordinal: 4,
        itemKey: 'neve.4.1',
        groupKey: 'neve.4',
        name: 'Coração de Gelo',
        nameJp: 'Shi no Kata - Aisu Hāto',
        sheet: `${FILE}:L116-L132`,
        maneuver: ESPECIAL,
        levels: [
            [
                1,
                'L126',
                [
                    ['esquiva', 1],
                    ['bloqueio', 1],
                ],
            ],
            [
                2,
                'L128',
                [
                    ['esquiva', 2],
                    ['bloqueio', 2],
                ],
            ],
            [
                3,
                'L130',
                [
                    ['esquiva', 2],
                    ['bloqueio', 2],
                    ['acerto', 1],
                ],
            ],
            [
                4,
                'L132',
                [
                    ['esquiva', 2],
                    ['bloqueio', 2],
                    ['acerto', 2],
                ],
            ],
        ].map(([n, line, bonuses]) =>
            nivel(n, `${line};L122;L124`, 'utilidade', {
                cost: {
                    pdr: 3,
                },
                buff: bonuses.map(([stat, value]) =>
                    buff(stat, value, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition: 'durante 2 turnos',
                    })
                ),
            })
        ),
    }),
    forma({
        ordinal: 4,
        itemKey: 'neve.4.2',
        groupKey: 'neve.4',
        variantLabel: 'Intensificação - Onda Térmica',
        name: 'Coração de Gelo',
        nameJp: 'Shi no Kata - Aisu Hāto',
        sheet: `${FILE}:L154-L162`,
        maneuver: ESPECIAL,
        uncertain: [
            'L162: sem PDR próprio na intensificação; o Estado não exige PDR adicional além do custo da Forma (L152).',
        ],
        levels: [
            gap(1, ''),
            gap(2, ''),
            nivel(3, 'L158;L154;L156;L162;L136;L140;L146;L148', 'ataque-teste-alvo', {
                cost: {
                    extras: [extra('exaustao', 1, 'uso')],
                },
                area: {
                    shape: 'circulo',
                    radius: 5,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                test: teste(
                    'VIT',
                    {
                        base: 8,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'nada',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                resource: [
                    congelar(2, 'falha-no-teste', 'falha no teste de VIT'),
                    congelar(1, 'sucesso-no-teste', 'sucesso no teste de VIT'),
                ],
                damage: REAQUECIMENTO,
            }),
            nivel(4, 'L160;L154;L156;L162;L136;L140;L146;L148', 'ataque-teste-alvo', {
                cost: {
                    extras: [extra('exaustao', 1, 'uso')],
                },
                area: {
                    shape: 'circulo',
                    radius: 5,
                    length: null,
                    maxTargets: 4,
                    includesAllies: false,
                    turns: null,
                },
                test: teste(
                    'VIT',
                    {
                        base: 8,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'nada',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                resource: [
                    congelar(2, 'falha-no-teste', 'falha no teste de VIT'),
                    congelar(1, 'sucesso-no-teste', 'sucesso no teste de VIT'),
                ],
                damage: REAQUECIMENTO,
            }),
        ],
        unresolved: [
            'L158: a onda térmica acontece somente no momento da ativação; o contrato não tem gatilho de ativação único.',
        ],
    }),
    /* 5ª Avalanche Negativa: Ataque, +1/+2 em Acerto, 1 Congelar, empurrão de 1,5 m (não tipado). */
    forma({
        ordinal: 5,
        itemKey: 'neve.5',
        name: 'Avalanche Negativa',
        nameJp: 'Go no Kata - Fu no Nadare',
        sheet: `${FILE}:L176-L200`,
        maneuver: ATAQUE,
        levels: [
            ['L188', 2, 1, '2d6'],
            ['L190', 3, 1, '4d8'],
            ['L192', 4, 2, '6d10'],
            ['L194', 5, 2, '8d10'],
        ].map(([line, pdr, bonus, die], i) =>
            nivel(i + 1, `${line};L184;L186`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    bonus,
                },
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [congelar(1, 'acerto')],
                unresolved: [
                    'L186: empurra o alvo até 1,5 m para trás, se houver espaço: o contrato não tem deslocamento forçado.',
                    'L196: Sinergia com Nevasca: 1d4 de dano adicional ao aliado furtivo, uma vez por execução bem-sucedida; depende de estado do alvo.',
                    'L200: com Frio Extremo ativo, a Ressonância pode acrescentar 1 Congelar: efeito de outra passiva, não tipado aqui.',
                ],
            })
        ),
    }),
    /* 6ª Abaixo de Zero (base) e intensificação (Frio Extremo, Item irmão). */
    forma({
        ordinal: 6,
        itemKey: 'neve.6.1',
        groupKey: 'neve.6',
        name: 'Abaixo de Zero',
        nameJp: 'Roku no Kata - Zero Ika',
        sheet: `${FILE}:L206-L224`,
        maneuver: ESPECIAL,
        uncertain: [
            'L216: bônus de mesma origem não são cumulativos consigo mesmos; tipado como não acumula no próprio buff.',
        ],
        levels: [
            nivel(1, 'L218;L210;L212;L214;L216', 'utilidade', {
                cost: {
                    pdr: 2,
                },
                buff: [
                    buff('acerto', 0, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: 'rolagens de Acerto com a arma revestida (L210)',
                    }),
                ],
                resource: [
                    congelar(
                        1,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno (L214)'
                    ),
                ],
                limits: {
                    perTurn: 1,
                },
            }),
            nivel(2, 'L220;L210;L212;L214;L216', 'utilidade', {
                cost: {
                    pdr: 3,
                },
                buff: [
                    buff('acerto', 0, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: 'rolagens de Acerto com a arma revestida (L210)',
                    }),
                ],
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    congelar(
                        1,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno (L214)'
                    ),
                ],
                limits: {
                    perTurn: 1,
                },
            }),
            nivel(3, 'L222;L210;L212;L214;L216', 'utilidade', {
                cost: {
                    pdr: 3,
                },
                buff: [
                    buff('acerto', 0, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: 'rolagens de Acerto com a arma revestida (L210)',
                    }),
                ],
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    congelar(
                        1,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno (L214)'
                    ),
                ],
                choice: ['2 PDV', '1 PDR'],
                limits: {
                    perTurn: 1,
                },
                unresolved: [
                    'L222: recupera 2 PDV ou 1 PDR à escolha, uma vez por turno e até duas vezes na ativação: sem campo de escolha nem de limite por ativação; não tipado como recurso.',
                ],
            }),
            nivel(4, 'L224;L210;L212;L214;L216', 'utilidade', {
                cost: {
                    pdr: 4,
                },
                buff: [
                    buff('acerto', 0, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: 'rolagens de Acerto com a arma revestida (L210)',
                    }),
                ],
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                    dmg('6d4', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'entrada-no-patamar',
                        trigger: {
                            quem: 'alvo',
                            resource: 'congelar',
                            status: '',
                            min: 5,
                            max: null,
                        },
                    }),
                ],
                resource: [
                    congelar(
                        1,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno (L214)'
                    ),
                ],
                limits: {
                    perTurn: 1,
                },
                // N3 e N4 somam: recuperação de 2 PDV ou 1 PDR à escolha (L222) continua valendo aqui.
                choice: ['2 PDV', '1 PDR'],
                unresolved: [
                    'L222: recupera 2 PDV ou 1 PDR à escolha, uma vez por turno e até duas vezes na ativação: sem campo de escolha nem de limite por ativação; não tipado como recurso.',
                    'L224: a explosão de gelo acontece no momento em que o inimigo chega a 5 Congelar, uma vez por ativação e não desfaz a Prisão Glacial: o contrato não tem limite de dano por ativação.',
                ],
            }),
        ],
    }),
    forma({
        ordinal: 6,
        itemKey: 'neve.6.2',
        groupKey: 'neve.6',
        variantLabel: 'Intensificação - Frio Extremo',
        name: 'Abaixo de Zero',
        nameJp: 'Roku no Kata - Zero Ika',
        sheet: `${FILE}:L226-L232`,
        maneuver: ESPECIAL,
        uncertain: [
            'L230: a ficha não diferencia os níveis 3 e 4 desta intensificação; o mesmo efeito vale para os dois (L228).',
            'L230: enquanto o Estado estiver ativo, o primeiro acerto aplica 2 Congelar no lugar do 1 da 6ª base (substitui, não soma).',
            'L140: o limite de 1 por combate do Estado é compartilhado com a outra intensificação.',
        ],
        levels: [
            gap(1, ''),
            gap(2, ''),
            nivel(3, 'L228;L230;L232;L140;L146;L148', 'utilidade', {
                cost: {
                    extras: [extra('exaustao', 1, 'uso')],
                },
                resource: [
                    congelar(
                        2,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno, em Estado de Frio Extremo (L230)'
                    ),
                ],
                damage: REAQUECIMENTO,
                limits: {
                    perTurn: 1,
                },
                unresolved: [
                    'L232: a aplicação de 2 Congelar não recebe o acúmulo extra do Congelamento Direcionado: sem regra de exclusão entre fontes.',
                ],
            }),
            nivel(4, 'L228;L230;L232;L140;L146;L148', 'utilidade', {
                cost: {
                    extras: [extra('exaustao', 1, 'uso')],
                },
                resource: [
                    congelar(
                        2,
                        'acerto',
                        'primeiro ataque bem-sucedido com a arma revestida em cada turno, em Estado de Frio Extremo (L230)'
                    ),
                ],
                damage: REAQUECIMENTO,
                limits: {
                    perTurn: 1,
                },
                unresolved: [
                    'L232: a aplicação de 2 Congelar não recebe o acúmulo extra do Congelamento Direcionado: sem regra de exclusão entre fontes.',
                ],
            }),
        ],
    }),
    /* 7ª A Canção de um Dia Frio: Reação ao Kekkijutsu declarado pelo inimigo. */
    forma({
        ordinal: 7,
        itemKey: 'neve.7',
        name: 'A Canção de um Dia Frio',
        nameJp: 'Shichi no Kata - Samui Hi no Uta',
        sheet: `${FILE}:L236-L256`,
        maneuver: REACAO,
        unresolved: [
            'L256: com Frio Extremo, a RD da Proteção Térmica é aplicada ao dano restante após a redução de 50%: a ordem entre as duas reduções não é tipada.',
        ],
        levels: [
            nivel(1, 'L246;L242;L244', 'utilidade', {
                cost: {
                    pdr: 3,
                },
                requires: [
                    {
                        kind: 'ataque-recebido',
                        value: 'Kekkijutsu declarado pelo inimigo, antes da resolução dos efeitos (L242-L244)',
                    },
                ],
                buff: [
                    buff('anulacao', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'efeitos negativos do Kekkijutsu contra o usuário, exceto os de dano (L246)',
                    }),
                ],
            }),
            nivel(2, 'L248;L242;L244', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                requires: [
                    {
                        kind: 'ataque-recebido',
                        value: 'Kekkijutsu declarado pelo inimigo, antes da resolução dos efeitos (L242-L244)',
                    },
                ],
                buff: [
                    buff('anulacao', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'efeitos negativos do Kekkijutsu contra o usuário, exceto os de dano (L246)',
                    }),
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'dano que o Kekkijutsu causaria ao usuário (L248)',
                    }),
                ],
            }),
            nivel(3, 'L250;L242;L244', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                range: {
                    m: 5,
                    target: 'aliado',
                },
                choice: ['si mesmo', 'aliado'],
                buff: [
                    buff('anulacao', 1, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition:
                            'efeitos negativos do Kekkijutsu contra o aliado protegido, exceto os de dano (L246)',
                    }),
                    buff('reducao-pct', 50, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'dano que o Kekkijutsu causaria ao aliado protegido (L248)',
                    }),
                ],
                requires: [
                    {
                        kind: 'ataque-recebido',
                        value: 'Kekkijutsu declarado pelo inimigo, antes da resolução dos efeitos (L242-L244)',
                    },
                ],
                unresolved: [
                    'L254: Sinergia com Água, Vento ou Cristal: Ataque Padrão de oportunidade no responsável pelo Kekkijutsu; não tipada.',
                ],
            }),
            nivel(4, 'L252;L242;L244', 'utilidade', {
                cost: {
                    pdr: 6,
                },
                range: {
                    m: 5,
                    target: 'aliado',
                },
                choice: ['si mesmo', 'aliado'],
                buff: [
                    buff('anulacao', 1, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition:
                            'efeitos negativos do Kekkijutsu contra o aliado protegido, exceto os de dano (L246)',
                    }),
                    buff('reducao-pct', 50, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'dano que o Kekkijutsu causaria ao aliado protegido (L248)',
                    }),
                ],
                resource: [
                    congelar(
                        1,
                        'uso',
                        'inimigo que usou o Kekkijutsu, a até 5 m do usuário (L252)'
                    ),
                ],
                requires: [
                    {
                        kind: 'ataque-recebido',
                        value: 'Kekkijutsu declarado pelo inimigo, antes da resolução dos efeitos (L242-L244)',
                    },
                ],
                unresolved: [
                    'L254: Sinergia com Água, Vento ou Cristal: Ataque Padrão de oportunidade no responsável pelo Kekkijutsu; não tipada.',
                ],
            }),
        ],
    }),
];
export const COMBOS = [];
