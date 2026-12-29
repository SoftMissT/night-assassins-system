/**
 * Respiração do Sangue, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Sangue.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Pactos com modos ou variações viram Itens próprios (mesmo groupKey): 1º, 6º, 7º (Colapso) e 8º.
 * O 4º Pacto não escreve níveis (custo fixo 3 PDR): os quatro níveis do contrato têm o mesmo efeito (incerto).
 * Gotas de Vida é recurso da passiva com patamares; a cura de Maré Crescente fica em nota e pendência.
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
export const KEY = 'sangue';
export const FILE = 'Respiração do Sangue.md';
/** Linhas que não viram Item: frontmatter, introdução, exemplos de combate, resumo de mesa e notas de revisão. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 38,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração do Sangue',
    },
    {
        from: 40,
        to: 57,
        kind: 'introducao',
        title: 'Introdução da Respiração do Sangue',
    },
    {
        from: 400,
        to: 410,
        kind: 'exemplo',
        title: 'Exemplo A O médico fica mais forte ao resistir',
    },
    {
        from: 412,
        to: 414,
        kind: 'exemplo',
        title: 'Exemplo B Um aliado cai a 0 PDV',
    },
    {
        from: 416,
        to: 418,
        kind: 'exemplo',
        title: 'Exemplo C A Exaustão não é automática',
    },
    {
        from: 422,
        to: 456,
        kind: 'resumo',
        title: 'RESUMO DE MESA',
    },
    {
        from: 458,
        to: 504,
        kind: 'notas',
        title: 'Notas de revisão, autoria e fontes',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
/** Maré Crescente (5º Pacto, L261): cura extra por alvo conforme as Gotas de Vida do próprio usuário. */
const MARE = [
    recurso('PDV', {
        target: 'aliado',
        gain: 0,
        when: 'uso',
        dice: '1d4',
        trigger: {
            quem: 'self',
            resource: 'Gotas de Vida',
            status: '',
            min: 2,
            max: 3,
        },
        condition: 'Maré Crescente: 2 ou 3 Gotas (L261); as Gotas não são consumidas',
    }),
    recurso('PDV', {
        target: 'aliado',
        gain: 0,
        when: 'uso',
        dice: '2d4',
        trigger: {
            quem: 'self',
            resource: 'Gotas de Vida',
            status: '',
            min: 4,
            max: 5,
        },
        condition: 'Maré Crescente: 4 ou 5 Gotas (L261)',
    }),
    recurso('PDV', {
        target: 'aliado',
        gain: 0,
        when: 'uso',
        dice: '3d4',
        trigger: {
            quem: 'self',
            resource: 'Gotas de Vida',
            status: '',
            min: 6,
            max: 7,
        },
        condition: 'Maré Crescente: 6 ou 7 Gotas (L261)',
    }),
];
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ATAQUE_OU_UNICA = manobra('Ataque ou Única', 'or', ['ataque', 'única']);
// Hemodiálise a partir do nível 3 (Respiração do Sangue.md:171 e :185): a Reação entra como alternativa à escolha.
const ATAQUE_UNICA_OU_REACAO = manobra('Ataque, Única ou Reação', 'or', [
    'ataque',
    'única',
    'reação',
]);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Aura de Sangue',
        sheet: `${FILE}:L59-L114`,
        kind: 'recurso',
        order: 1,
        src: 'L65;L66;L67;L68;L69;L75;L77;L79;L81;L83;L85;L87;L89;L97;L99;L101;L105;L109;L111;L113',
        limits: {
            perRound: 3,
        },
        resources: [
            recursoPassiva({
                name: 'Gotas de Vida',
                unit: 'gota',
                cap: 7,
                gains: [
                    ganho('dano-sofrido', 1, {
                        faixa: {
                            min: 1,
                            max: 9,
                        },
                        condition:
                            'dano hostil efetivo de 1 a 9 PDV, depois de reduções e defesas (L81)',
                    }),
                    ganho('dano-sofrido', 2, {
                        faixa: {
                            min: 10,
                            max: 19,
                        },
                        condition: 'dano efetivo de 10 a 19 PDV (L83)',
                    }),
                    ganho('dano-sofrido', 3, {
                        faixa: {
                            min: 20,
                            max: null,
                        },
                        condition: 'dano efetivo de 20 PDV ou mais (L85)',
                    }),
                    ganho('turno', 1, {
                        faixa: {
                            min: 1,
                            max: 9,
                        },
                        condition:
                            'Sangramento ou Hemorragia de Pactos que retira 1 a 9 PDV no início do turno do inimigo (L77)',
                    }),
                    ganho('turno', 2, {
                        faixa: {
                            min: 10,
                            max: 19,
                        },
                        condition: 'Sangramento ou Hemorragia de Pactos: 10 a 19 PDV (L77, L83)',
                    }),
                    ganho('turno', 3, {
                        faixa: {
                            min: 20,
                            max: null,
                        },
                        condition: 'Sangramento ou Hemorragia de Pactos: 20 PDV ou mais (L85)',
                    }),
                ],
                losses: [
                    perda(
                        'inconsciente-beira-morte',
                        'reserva zerada ao ficar Inconsciente ou À Beira da Morte (L69)'
                    ),
                    perda('combate', 'reserva zerada ao fim do combate (L69)'),
                ],
                tiers: [
                    patamar(2, {
                        note: 'Maré Crescente (5º Pacto, L97): +1d4 PDV por alvo elegível, sem consumir Gotas.',
                    }),
                    patamar(4, {
                        note: 'Maré Crescente (L99): +2d4 PDV por alvo.',
                    }),
                    patamar(6, {
                        note: 'Maré Crescente (L101): +3d4 PDV por alvo; o Banho de Sangue exige 7 Gotas (L116).',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        uncertain: [
            'L87: exemplo de geração (3 Gotas no teto da rodada): o limite de 3 por rodada é o limit perRound da passiva.',
        ],
        unresolved: [
            'L89: não geram Gotas autolesão, PDV pago para amplificar Pactos, dano direto de ataques comuns ou da Drenagem: exclusões de geração não têm campo.',
            'L105: exemplo de cura com 6 Gotas (1d6 + 3 + 3d4): cura de Maré não tem campo no contrato; os patamares dão só a nota.',
            'L109-L113: manifestação visível; não revela criaturas ocultas nem confere percepção especial.',
        ],
    }),
    passiva({
        name: 'Estado supremo: Banho de Sangue',
        sheet: `${FILE}:L116-L131`,
        kind: 'estado',
        order: 2,
        src: 'L118;L119;L120;L121;L123;L125;L127;L129;L131',
        limits: {
            perCombat: 1,
        },
        states: [
            {
                name: 'Modo Veia Medicina de Guerra',
                effects: [],
            },
            {
                name: 'Modo Artéria Pressão Escarlate',
                effects: [],
            },
        ],
        unresolved: [
            'L120-L121: requisito de 7 Gotas e 3 PDR disponíveis; ativação por Ação Especial com 3 PDR: custo e requisito de passiva não têm campo.',
            'L127: Modo Veia Medicina de Guerra: recupera 1d8 + VIT ao escolhido (si ou aliado a 6 m), duas vezes (turno da ativação e o seguinte), sem Gotas: cura de estado não tipada.',
            'L129: Modo Artéria Pressão Escarlate: +2d6 de dano em Pacto ofensivo e recupera metade do dano adicional efetivo, limitado à VIT: dano e cura de estado não tipados.',
            'L123 e L131: duração até o fim do próximo turno e sem gastar Gotas: duração de passiva não tipada.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas (Pactos) */
export const FORMAS = [
    /* 1º Pacto Coagulação Sanguínea, modo ofensivo: +1d8 a +4d8 no próximo ataque que acertar, duração de 2 turnos. */
    forma({
        ordinal: 1,
        itemKey: 'sangue.1.1',
        groupKey: 'sangue.1',
        variantLabel: 'Modo Lâmina Coagulada',
        name: 'Coagulação Sanguínea',
        nameJp: 'Saisho no Kyotei Ketsueki Gyōko',
        sheet: `${FILE}:L135-L153`,
        maneuver: ESPECIAL,
        unresolved: [
            'L141: duração de 2 turnos da Lâmina Coagulada: duração de Forma sem campo; a restrição de uma aplicação de contato por ação está no texto (L148).',
        ],
        levels: [
            ['L150', 1, '1d8'],
            ['L151', 2, '2d8'],
            ['L152', 3, '3d8'],
            ['L153', 4, '4d8'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L139;L141;L148`, 'dano-proximo-ataque', {
                cost: {
                    pdr,
                },
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
            })
        ),
    }),
    /* 1º Pacto, modo protetor: reduz 1d4 a 4d4 + metade da VIT, uma vez por turno, 2 turnos. */
    forma({
        ordinal: 1,
        itemKey: 'sangue.1.2',
        groupKey: 'sangue.1',
        variantLabel: 'Modo Coagulação Protetora',
        name: 'Coagulação Sanguínea',
        nameJp: 'Saisho no Kyotei Ketsueki Gyōko',
        sheet: `${FILE}:L155-L164`,
        maneuver: ESPECIAL,
        unresolved: [
            'L155-L156: os modos não são acumulativos entre si na mesma ativação: regra de exclusão entre Itens da mesma Forma não tipada.',
            'L157-L162: Coagulação Protetora: encerra um Sangramento comum no alvo nos níveis 2 a 4 (L155); a redução não excede o dano recebido.',
            'L164: amplificação com PDV igual ao PDR gasto e Bloqueio igual à VIT: custo voluntário não tipado.',
        ],
        levels: [
            ['L157', 1, '1d4'],
            ['L158', 2, '2d4'],
            ['L159', 3, '3d4'],
            ['L160', 4, '4d4'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L155;L162`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('rd', 0, {
                        attr: 'VIT',
                        attrHalf: true,
                        dice: die,
                        target: 'aliado',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition:
                            'uma vez por turno, ao sofrer dano direto redutível; não acumula consigo (L162)',
                    }),
                ],
            })
        ),
    }),
    /* 2º Pacto Hemodiálise: Ataque ou Única; cura 1d6 a 2d8 + VIT; remove condições conforme o nível. */
    forma({
        ordinal: 2,
        itemKey: 'sangue.2',
        name: 'Hemodiálise',
        nameJp: 'Dai Ni Kyotei Ketsueki Tōseki',
        sheet: `${FILE}:L168-L189`,
        maneuver: ATAQUE_OU_UNICA,
        levels: [
            ['L177', 2, '1d6', 'remove Envenenamento ativo (L177)'],
            ['L179', 2, '1d8', 'remove Envenenamento e Sangramento ativos (L179)'],
            [
                'L181',
                3,
                '2d6',
                'remove Envenenamento e Sangramento, e 1 efeito negativo removível de técnica ou Kekkijutsu (L181)',
            ],
            [
                'L183',
                4,
                '2d8',
                'remove Envenenamento, Sangramento e 1 efeito negativo removível; e 1 nível de Exaustão (L183)',
            ],
        ].map(([line, pdr, die, remocao], i) => {
            const lvl = nivel(i + 1, `${line};L173;L175;L185;L189`, 'recurso', {
                cost: {
                    pdr,
                },
                remove: i === 0 ? ['envenenado'] : ['envenenado', 'sangramento'],
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        when: 'uso',
                        dice: die,
                        attrs: ['VIT'],
                        condition: `usuário ou aliado a até 1,5 m; ${remocao}`,
                    }),
                ],
                limits: {
                    perRound: 1,
                },
            });
            // Nível 3 e 4 também aceitam Reação (L185); nível 1 e 2 seguem só Ataque ou Única.
            if (i >= 2) lvl.maneuver = ATAQUE_UNICA_OU_REACAO;
            return lvl;
        }),
        unresolved: [
            'L187: amplificação com 2 PDV para +1d6 de cura: dado de amplificação fora desta linha, não tipado.',
            'L189: limites: Dano Necrótico, Ferida e Corrupção não são curados; Cura em 0 PDV aplica as consequências (regra geral).',
        ],
    }),
    /* 3º Pacto Dose de Hemorragia: Única; VIT contra CD 12 + CAR; Sangramento de 1d6 a 3d6 por 2 ou 3 turnos. */
    forma({
        ordinal: 3,
        itemKey: 'sangue.3',
        name: 'Dose de Hemorragia',
        nameJp: 'Dai San Kyotei Shukketsu-ryō',
        sheet: `${FILE}:L193-L214`,
        maneuver: UNICA,
        levels: [
            ['L204', 2, '1d6', 2],
            ['L206', 2, '2d6', 2],
            ['L208', 3, '3d6', 2],
            ['L210', 3, '3d6', 3],
        ].map(([line, pdr, die, turnos], i) =>
            nivel(i + 1, `${line};L197;L199;L202;L212;L214`, 'status-no-alvo', {
                cost: {
                    pdr,
                },
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('sangramento', {
                        dice: die,
                        perTurn: true,
                        duration: {
                            turns: turnos,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                        stacking: 'renova',
                    }),
                ],
                requires: [
                    {
                        kind: 'forma-anterior',
                        value: 'ter acertado um ataque padrão ou técnica ofensiva no alvo neste turno (L197)',
                    },
                ],
                unresolved: [
                    'L214: amplificação com 2 PDV: Regeneração Suprimida até o fim do próximo turno do alvo: efeito voluntário não tipado.',
                ],
            })
        ),
    }),
    /* 4º Pacto Drenagem: Especial; custo fixo 3 PDR; acúmulos de Drenagem até 3; bônus pelo VIT do inimigo não tipado. */
    forma({
        ordinal: 4,
        itemKey: 'sangue.4',
        levelsShared: true,
        name: 'Drenagem',
        nameJp: 'Dai Shi Kyotei Haisui',
        sheet: `${FILE}:L218-L240`,
        maneuver: ESPECIAL,
        uncertain: [
            'A ficha não escreve níveis para o 4º Pacto: o custo fixo (3 PDR, L222) e o efeito valem para os quatro níveis do contrato; a entrega a aliado começa no nível 2 (L236), não tipada.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L222;L226;L228;L230;L232;L234;L236;L240', 'recurso', {
                cost: {
                    pdr: 3,
                },
                resource: [
                    recurso('Acúmulos de Drenagem', {
                        target: 'self',
                        gain: 1,
                        cap: 3,
                        when: 'acerto',
                        condition:
                            'primeiro acerto válido do turno; máximo 3; uma aplicação por ação (L226)',
                    }),
                ],
                unresolved: [
                    'L228-L232: bônus de dano pelo VIT do inimigo (+0, +2, +4 conforme os acúmulos): o bônus depende de atributo do alvo, não tipado.',
                    'L234: recupera PDV igual à metade do bônus causado, limitado a VIT do usuário + nível de Respiração por turno: recuperação de drenagem não tipada.',
                    'L236-L238: entrega a recuperação a um aliado a até 3 m a partir do nível 2; amplificação com 2 PDV para +1d4 na recuperação transferida: não tipadas.',
                ],
            })
        ),
    }),
    /* 5º Pacto Gotas de Sangue: Completa; área de 6 m; cura 1d4 a 3d6 + VIT por alvo elegível, incluindo o usuário. */
    forma({
        ordinal: 5,
        itemKey: 'sangue.5',
        name: 'Gotas de Sangue',
        nameJp: 'Dai Go Kyotei Chi no Shizuku',
        sheet: `${FILE}:L242-L269`,
        maneuver: COMPLETA,
        unresolved: [
            'L265: amplificação com 2 PDV: +1d4 à cura de um único alvo: dado de amplificação não tipado.',
            'L267: restrições: a cura não ultrapassa o PDV máximo; 0 PDV aplica +1 Exaustão, Desequilibrado e ausência de Reação (regra de vida e morte).',
            'L269: exemplo com 3d6 + 3 + 3d4: dados do exemplo não são aplicados ao contrato.',
        ],
        levels: [
            ['L253', 3, '1d4', 1],
            ['L255', 3, '1d6', 2],
            ['L257', 4, '2d6', 3],
            ['L259', 5, '3d6', 4],
        ].map(([line, pdr, die, n]) =>
            nivel(n, `${line};L249;L251;L261;L263;L267`, 'recurso', {
                cost: {
                    pdr,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: true,
                    turns: null,
                },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        when: 'uso',
                        dice: die,
                        attrs: ['VIT'],
                        condition: 'cada alvo elegível na área de 6 m, incluindo o usuário (L249)',
                    }),
                    ...MARE,
                    recurso('PDR', {
                        target: 'aliados-compativeis',
                        gain: 1,
                        when: 'uso',
                        per: 1,
                        condition:
                            'Sinergia de Recuperação (L263): aliado de Água, Amor, Veneno ou Luz que recupera PDV; uma vez por uso',
                    }),
                ],
            })
        ),
    }),
    /* 6º Pacto Genética Aprimorada, Modo Fortalecimento: bônus por VIT turnos; N3 e N4 imunidades não tipadas. */
    forma({
        ordinal: 6,
        itemKey: 'sangue.6.1',
        groupKey: 'sangue.6',
        variantLabel: 'Modo Fortalecimento',
        name: 'Genética Aprimorada',
        nameJp: 'Dai Roku Kyotei Kyōka Sareta Iden-gaku',
        sheet: `${FILE}:L273-L295`,
        maneuver: ESPECIAL,
        unresolved: [
            'L295: a redução não vale para Dano Trovejante, Sangramento contínuo nem tipos que proíbam redução; o contrato não tem exclusão por tipo.',
        ],
        levels: [
            ['L287', 2, 1, 1],
            ['L289', 3, 2, 2],
            ['L291', 3, 2, 2],
            ['L293', 4, 2, 2],
        ].map(([line, pdr, esquiva, rd], i) =>
            nivel(i + 1, `${line};L283;L285;L295`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('esquiva', esquiva, {
                        target: 'self',
                        duration: 'turno',
                        turnsAttr: 'VIT',
                        stacking: 'nao-acumula',
                        condition:
                            'Esquiva ou Bloqueio, à escolha; duração igual à VIT na ativação (L285)',
                    }),
                    buff('rd', rd, {
                        target: 'self',
                        duration: 'turno',
                        turnsAttr: 'VIT',
                        stacking: 'nao-acumula',
                        condition:
                            'redução por acerto redutível (L287); não reduz Trovejante nem Sangramento contínuo (L295)',
                    }),
                ],
                choice: ['Esquiva', 'Bloqueio'],
                unresolved: [
                    ...(i >= 2
                        ? [
                              'L291-L293: imune a novas aplicações de Vulnerável e Exaustão durante a duração: imunidade não tipada.',
                          ]
                        : []),
                    ...(i === 3
                        ? [
                              'L293: deslocamento padrão dobrado: multiplicador de deslocamento não tipado.',
                          ]
                        : []),
                ],
            })
        ),
    }),
    /* 6º Pacto Genética Aprimorada, Modo Regeneração: 1d4 a 1d10 PDV no início de cada um dos dois turnos do alvo. */
    forma({
        ordinal: 6,
        itemKey: 'sangue.6.2',
        groupKey: 'sangue.6',
        variantLabel: 'Modo Regeneração',
        name: 'Genética Aprimorada',
        nameJp: 'Dai Roku Kyotei Kyōka Sareta Iden-gaku',
        sheet: `${FILE}:L297-L311`,
        maneuver: ESPECIAL,
        unresolved: [
            'L309: não acumula consigo; sob Regeneração Suprimida a regeneração de Pacto sofre redução de 50%; amplificação de +2 PDV (L311): não tipadas.',
        ],
        levels: [
            ['L301', 2, '1d4', 'self'],
            ['L303', 3, '1d6', 'aliado'],
            ['L305', 3, '1d8', 'aliado'],
            ['L307', 4, '1d10', 'aliado'],
        ].map(([line, pdr, die, alvo], i) =>
            nivel(i + 1, `${line};L299;L309;L311`, 'recurso', {
                cost: {
                    pdr,
                },
                resource: [
                    recurso('PDV', {
                        target: alvo,
                        gain: 0,
                        when: 'turno',
                        dice: die,
                        condition:
                            'início de cada um dos dois próximos turnos do alvo, a partir do primeiro início de turno (L299)',
                    }),
                ],
            })
        ),
    }),
    /* 7º Pacto Supressão: Ataque; bônus de Acerto = FDV (não tipado); VIT CD 12 + CAR; N1 não é possível. */
    forma({
        ordinal: 7,
        itemKey: 'sangue.7.1',
        groupKey: 'sangue.7',
        name: 'Supressão',
        nameJp: 'Dai Shichi Kyotei Yokusei',
        sheet: `${FILE}:L315-L332`,
        maneuver: ATAQUE,
        uncertain: [
            'L324: o Acerto soma a FDV do praticante como bônus (atributo): o bônus do ataque é int, então não é tipado aqui.',
        ],
        levels: [
            gap(1, 'L326'),
            nivel(2, 'L328;L318;L320;L322;L324;L326', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                    attrs: ['FDV'],
                },
                damage: [
                    dmg('4d12', {
                        type: 'indefinido',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('amedrontado', {
                        duration: {
                            turns: 3,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
                requires: [
                    {
                        kind: 'forma-anterior',
                        value: 'acertou o mesmo alvo no turno anterior (L319)',
                    },
                ],
            }),
            nivel(3, 'L330;L318;L320;L322;L324;L326', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                    attrs: ['FDV'],
                },
                damage: [
                    dmg('6d12', {
                        type: 'indefinido',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('amedrontado', {
                        duration: {
                            turns: 3,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
                requires: [
                    {
                        kind: 'forma-anterior',
                        value: 'acertou o mesmo alvo no turno anterior (L319)',
                    },
                ],
            }),
            nivel(4, 'L332;L318;L320;L322;L324;L326', 'ataque-teste-alvo', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                    attrs: ['FDV'],
                },
                damage: [
                    dmg('6d12', {
                        type: 'indefinido',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('amedrontado', {
                        duration: {
                            turns: 3,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                    status('exaustao', {
                        condition: 'falha-no-teste',
                    }),
                ],
                requires: [
                    {
                        kind: 'forma-anterior',
                        value: 'acertou o mesmo alvo no turno anterior (L319)',
                    },
                ],
            }),
        ],
        unresolved: [
            'L319: requisito de acerto no turno anterior sem campo de memória de turno além de forma-anterior.',
        ],
    }),
    /* 7º Pacto, variação Colapso Circulatório: exige 6 Gotas e Sangramento do usuário; Exaustão no lugar de Amedrontado. */
    forma({
        ordinal: 7,
        itemKey: 'sangue.7.2',
        groupKey: 'sangue.7',
        variantLabel: 'Colapso Circulatório',
        name: 'Supressão',
        nameJp: 'Dai Shichi Kyotei Yokusei',
        sheet: `${FILE}:L334-L344`,
        maneuver: ATAQUE,
        uncertain: [
            'Colapso Circulatório: sem PDR próprio (herda o custo da Supressão); PDR nulo de propósito nos níveis da variação (L338-L339).',
        ],
        levels: [
            gap(1, ''),
            nivel(2, 'L338;L336;L340;L342;L344', 'status-no-alvo', {
                apply: [
                    status('exaustao', {
                        condition: 'falha-no-teste',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '6 Gotas de Vida (L336)',
                    },
                    {
                        kind: 'estado-ativo',
                        value: 'Sangramento provocado pelo usuário no alvo (L336)',
                    },
                ],
                unresolved: [
                    'L338: a Exaustão alternativa só pode ser aplicada uma vez por alvo no combate: limite por alvo não tipado.',
                ],
            }),
            nivel(3, 'L338;L336;L340;L342;L344', 'status-no-alvo', {
                apply: [
                    status('exaustao', {
                        condition: 'falha-no-teste',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '6 Gotas de Vida (L336)',
                    },
                    {
                        kind: 'estado-ativo',
                        value: 'Sangramento provocado pelo usuário no alvo (L336)',
                    },
                ],
                unresolved: [
                    'L338: a Exaustão alternativa só pode ser aplicada uma vez por alvo no combate: limite por alvo não tipado.',
                ],
            }),
            nivel(4, 'L339;L336;L340;L342;L344', 'status-no-alvo', {
                apply: [
                    status('exaustao', {
                        condition: 'falha-no-teste',
                    }),
                    status('restricao', {
                        duration: {
                            turns: null,
                            until: 'proximo-turno',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '6 Gotas de Vida (L336)',
                    },
                    {
                        kind: 'estado-ativo',
                        value: 'Sangramento provocado pelo usuário no alvo (L336)',
                    },
                ],
                unresolved: [
                    'L339: no Nível 4, a Restrição de Movimentos pode substituir o Amedrontado; a Exaustão do Pacto é conservada: escolha entre status não tipada.',
                ],
            }),
        ],
    }),
    /* 8º Pacto O Último Sacrifício, Modo I Última Transfusão: Completa; 6 PDR; cura 3d8 a 5d8 + VIT, área de 6 m. */
    forma({
        ordinal: 8,
        itemKey: 'sangue.8.1',
        catalogId: 'sangue_10',
        groupKey: 'sangue.8',
        variantLabel: 'Modo I Última Transfusão',
        name: 'O Último Sacrifício',
        nameJp: 'Dai Hachi Kyotei Saigo no Gisei',
        sheet: `${FILE}:L348-L376`,
        maneuver: COMPLETA,
        unresolved: [
            'L372: Maré Crescente se aplica expressamente à Última Transfusão, sem consumir Gotas: bônus de cura por faixa não tem campo.',
            'L374: amplificação com 2 PDV para +2d8 à cura de um aliado: dado de amplificação não tipado.',
        ],
        levels: [
            gap(1, 'L364'),
            nivel(2, 'L366;L353;L362;L372;L376', 'recurso', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: true,
                    turns: null,
                },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        when: 'uso',
                        dice: '3d8',
                        attrs: ['VIT'],
                        condition:
                            'cada aliado elegível a até 6 m, inclusive o usuário; sem sacrifício de PDV (L362)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
            }),
            nivel(3, 'L368;L353;L362;L372;L376', 'recurso', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: true,
                    turns: null,
                },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        when: 'uso',
                        dice: '4d8',
                        attrs: ['VIT'],
                        condition:
                            'cada aliado elegível a até 6 m, inclusive o usuário; sem sacrifício de PDV (L362)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
            }),
            nivel(4, 'L370;L353;L362;L372;L376', 'recurso', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: true,
                    turns: null,
                },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        when: 'uso',
                        dice: '5d8',
                        attrs: ['VIT'],
                        condition:
                            'cada aliado elegível a até 6 m, inclusive o usuário; sem sacrifício de PDV (L362)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
            }),
        ],
    }),
    /* 8º Pacto O Último Sacrifício, Modo II Sacrifício Escarlate: Completa; 6 PDR; 10d20 a 12d20 por inimigo na área de 6 m. */
    forma({
        ordinal: 8,
        itemKey: 'sangue.8.2',
        catalogId: 'sangue_09',
        groupKey: 'sangue.8',
        variantLabel: 'Modo II Sacrifício Escarlate',
        name: 'O Último Sacrifício',
        nameJp: 'Dai Hachi Kyotei Saigo no Gisei',
        sheet: `${FILE}:L378-L396`,
        maneuver: COMPLETA,
        uncertain: [
            'L392: "Teste de Morte com vantagem" é lido como rolar duas vezes e escolher o resultado mais favorável (correção da ficha): a vantagem do Teste de Morte não tem campo no contrato.',
        ],
        unresolved: [
            'L390: a escolha FOR ou DEX (4 × atributo) é do praticante: o contrato tipa FOR; a troca por DEX depende de ctx.escolha no adaptador.',
            'L386-L394: consequências de cair a 0 PDV, À Beira da Morte, Teste de Morte, permanência com 1 PDV e desmaio: regras de vida e morte não têm campo.',
            'L382: obstáculos sólidos bloqueiam o efeito; a explosão atinge inimigos na área visível: sem campo de visibilidade.',
            'L396: a exceção de 50 Aura não é convertida para 7 Gotas (decisão de balanceamento): nota de revisão.',
        ],
        levels: [
            gap(1, 'L384'),
            nivel(2, 'L386;L353;L380;L382;L392', 'ataque-area', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                damage: [
                    dmg('10d20', {
                        type: 'indefinido',
                        scope: 'area',
                        when: 'sempre',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: 'PDV ≥ 5 e VIT ≥ 3 ao ativar (L382)',
                    },
                ],
                limits: {
                    perCombat: 1,
                },
            }),
            nivel(3, 'L388;L353;L380;L382;L392', 'ataque-area', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                damage: [
                    dmg('12d20', {
                        type: 'indefinido',
                        scope: 'area',
                        when: 'sempre',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: 'PDV ≥ 5 e VIT ≥ 3 ao ativar (L382)',
                    },
                ],
                limits: {
                    perCombat: 1,
                },
            }),
            nivel(4, 'L390;L353;L380;L382;L392', 'ataque-area', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                damage: [
                    dmg('12d20', {
                        type: 'indefinido',
                        scope: 'area',
                        when: 'sempre',
                    }),
                    dmg('', {
                        type: 'indefinido',
                        scope: 'area',
                        when: 'sempre',
                        flatPerUnit: 4,
                        perUnit: {
                            unit: 'attr',
                            attr: 'FOR',
                            min: 0,
                            max: null,
                        },
                    }),
                ],
                choice: ['FOR', 'DEX'],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: 'PDV ≥ 5 e VIT ≥ 3 ao ativar (L382)',
                    },
                ],
                limits: {
                    perCombat: 1,
                },
            }),
        ],
    }),
];
export const COMBOS = [];
