/**
 * Respiração do Vagalume, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Vagalume.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível: o dado "1d4" de Brilho Incógnito, por exemplo, não é citado pelo Nível 1 (que não o tem). A Variação
 * Brilho da Luz do Dia é Item próprio (mesmo groupKey). A Centelha é um acúmulo por inimigo (não é status do contrato):
 * fica como recurso da passiva, sem máximo nem limpeza escritos na fonte, e as demais regras ficam em pendência.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, patamar, recurso, recursoPassiva, ganho, status, teste } from './base.mjs';

export const KEY = 'vagalume';
export const FILE = 'Respiração do Vagalume.md';
/** Linhas que não viram Item: frontmatter, estrutura e origem (1-22). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 32,
        kind: 'introducao',
        title: 'Frontmatter, estrutura, origem e restrição de armas da Respiração do Vagalume',
    },
]);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ATAQUE_ESPECIAL = manobra('Ataque + Especial', 'and', ['ataque', 'especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const COMPLETA_UNICA = manobra('Completa + Única', 'and', ['completa', 'única']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
/** Nome do recurso de Centelha: o mesmo na passiva e em cada Forma que aplica Centelhas. */
const CENTELHA = 'Acúmulos de Centelha';
/** Centelhas por Nível (tabelas da ficha): 1ª (L68-L71), 2ª (L84-L87), 4ª (L140-L143). */
const CENTELHAS_1 = [3, 3, 4, 5];
const CENTELHAS_2 = [2, 2, 3, 4];
const CENTELHAS_4 = [1, 2, 3, 4];
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Acúmulo de Centelha',
        sheet: 'L33-L55',
        kind: 'passiva',
        order: 1,
        src: 'L36;L38;L40;L44;L45;L46;L47;L48;L49;L50;L51;L52;L53;L54;L55',
        resources: [
            recursoPassiva({
                name: CENTELHA,
                unit: 'Acúmulo',
                cap: null,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'cada Forma aplica a quantidade de Centelhas da sua tabela (uma unidade por Centelha); ligado a um único inimigo (L36)',
                    }),
                ],
                tiers: [
                    patamar(5, {
                        note: 'Adiciona metade do CAR ao dano de Veneno aplicado (L44); se Kakushi, reduz as curas do inimigo no mesmo valor',
                    }),
                    patamar(10, {
                        buff: [
                            buff('acerto', 1, {
                                target: 'self',
                                duration: 'turno',
                                condition: '+1 de acerto contra o inimigo com Centelhas (L45)',
                            }),
                        ],
                    }),
                    patamar(20, {
                        note: 'Adiciona CAR completo ao dano de Veneno (L46); se Kakushi, reduz as curas do inimigo (L46)',
                    }),
                    patamar(30, {
                        buff: [
                            buff('acerto', -2, {
                                target: 'alvo',
                                duration: 'turno',
                                condition: 'inimigo tem −2 nas rolagens de acerto (L47)',
                            }),
                        ],
                    }),
                    patamar(40, {
                        note: '2 pontos de Exaustão no inimigo (L48)',
                    }),
                    patamar(50, {
                        note: 'todos os ataques do usuário aplicam metade do dano como Dano Necrótico (L49)',
                    }),
                    patamar(60, {
                        note: 'todos os ataques do usuário causam Dano Necrótico completo (L50)',
                    }),
                    patamar(70, {
                        note: '+1 ataque padrão no turno do usuário (L51)',
                    }),
                    patamar(80, {
                        note: 'acertos críticos causam paralisia de 1 turno e o inimigo não pode mais se curar em combate (L52)',
                    }),
                    patamar(90, {
                        note: '+1 ataque padrão adicional; crítico diminuído em −1; se Kakushi, o próximo ataque de respiração aplica o dobro de Centelhas (L53)',
                    }),
                    patamar(100, {
                        note: 'o Oni se apaga em vagalumes ao invés de poeira negra (L54)',
                    }),
                    patamar(200, {
                        note: 'uso gratuito de duas formas à escolha (L55)',
                    }),
                ],
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L36: acúmulos são efeito de contato e não se transferem entre alvos (sem campo de contato).',
            'L38: todos os estilos, exceto o 3º (sem variação) e o 8º, aplicam acúmulo ao acertar (regra por Forma, lida em cada Item).',
            'L26-L29: Respiração Restritiva: não pode ser usada com armas que usam só FOR (ou requisito de FOR), armas de duas mãos, Katana, Katana Serrilhada, Cutelos Gêmeos, Nagamaki e Soqueiras; nas demais armas, o dano vira Perfurante com ferrão (restrição de arma sem campo no contrato).',
            'L44-L53: "Kakushi" é citado nos níveis 5, 20 e 90 sem definição neste arquivo (termo não tipado).',
            'L40: a fonte não diz se os acúmulos somem ao fim do combate; a limpeza fica sem campo (recurso sem clearsAt definido).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Brilho Incógnito: Ataque; 2 a 4 ataques; metade do dano padrão + 1d4 (+ metade de CAR ou +CAR); 2 a 4 PDR; 3 a 5 Centelhas. */
    forma({
        ordinal: 1,
        itemKey: 'vagalume.1',
        catalogId: 'vagalume_02',
        name: 'Brilho Incógnito',
        nameJp: 'Ichi no Kata Shiraki',
        sheet: `${FILE}:L59-L71`,
        maneuver: ATAQUE,
        levels: [
            ['L68', 2, 2, null, []],
            ['L69', 3, 2, '1d4', []],
            ['L70', 3, 3, '1d4', ['metade de CAR']],
            ['L71', 4, 4, '1d4', ['CAR']],
        ].map(([line, pdr, ataques, die, extras], i) =>
            nivel(i + 1, `${line};L62;L66`, 'ataque-multiplo', {
                cost: {
                    pdr,
                },
                resource: [
                    recurso(CENTELHA, {
                        target: 'inimigo',
                        gain: CENTELHAS_1[i],
                        when: 'acerto',
                    }),
                ],
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: ataques,
                    perAttackRoll: true,
                },
                damage: die
                    ? [
                          dmg(die, {
                              type: 'indefinido',
                              attrs: extras.includes('CAR') ? ['CAR'] : [],
                              scope: 'alvo',
                              when: 'acerto',
                          }),
                      ]
                    : [],
                unresolved: [
                    `${line}: Centelhas por acerto (tabela da L66); o dano passa a ser "metade do dano padrão" (dano da arma pela metade, sem campo de fração)${extras.length ? `, com ${extras.join(' e ')} (sem campo de metade do atributo no dano)` : ''}.`,
                ],
            })
        ),
        unresolved: [
            'L64: o dado de 1d4 + CAR (ou metade) é também efeito de contato; o tipo do dano não é dito na ficha (tipo indefinido).',
        ],
    }),
    /* 2º Vagalumes do Céu Noturno: Ataque + Especial; DEX CD 14 para executar; mortal que desloca 5 m para trás sem Ataque de Oportunidade; 2d8 a 3d12 + DEX; 3 a 5 PDR. */
    forma({
        ordinal: 2,
        itemKey: 'vagalume.2',
        catalogId: 'vagalume_03',
        name: 'Vagalumes do Céu Noturno',
        nameJp: 'Ni no Kata Yozora no Hotaru',
        sheet: `${FILE}:L75-L87`,
        maneuver: ATAQUE_ESPECIAL,
        levels: [
            ['L84', 3, '2d8', false],
            ['L85', 4, '2d8', true],
            ['L86', 4, '3d8', true],
            ['L87', 5, '3d12', true],
        ].map(([line, pdr, die, comDex], i) =>
            nivel(i + 1, `${line};L78;L80;L82`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                buff: [
                    buff('acerto', 0, {
                        target: 'self',
                        attr: 'CAR',
                        attrHalf: true,
                        duration: 'ataque',
                        condition: 'bônus de Acerto de metade do CAR, arredondada para cima (L80)',
                    }),
                ],
                resource: [
                    recurso(CENTELHA, {
                        target: 'inimigo',
                        gain: CENTELHAS_2[i],
                        when: 'acerto',
                    }),
                ],
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        attrs: comDex ? ['DEX'] : [],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                move: {
                    distance: 5,
                    noOA: true,
                },
                test: teste(
                    'DEX',
                    {
                        base: 14,
                        attrs: [],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'nada',
                        once: 'nenhum',
                        who: 'self',
                    }
                ),
                unresolved: [
                    `${line}: ${CENTELHAS_2[i]} Centelhas por acerto (tabela, L${84 + i}) estão no recurso acima; o dano segue o ataque mortal (L80).`,
                ],
            })
        ),
        unresolved: [
            'L80: o mortal desloca o praticante 5 m para trás, sem Ataque de Oportunidade; o teste de DEX CD 14 é para executar (o teste é do praticante).',
        ],
    }),
    /* 3º Brilho da Meia-Noite: Completa; Esquiva +2 a +3 contra 2 a 5 ataques cobertos; 2 a 5 PDR. */
    forma({
        ordinal: 3,
        itemKey: 'vagalume.3',
        groupKey: 'vagalume.3',
        catalogId: 'vagalume_04',
        name: 'Brilho da Meia-Noite',
        nameJp: 'San no Kata Mayonaka no Kagayaki',
        sheet: `${FILE}:L91-L103`,
        maneuver: COMPLETA,
        levels: [
            ['L100', 2, 2, 2],
            ['L101', 3, 2, 3],
            ['L102', 4, 3, 4],
            ['L103', 5, 3, 5],
        ].map(([line, pdr, esquiva, ataques], i) =>
            nivel(i + 1, `${line};L94;L96;L98`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('esquiva', esquiva, {
                        target: 'self',
                        duration: 'turno',
                        condition: `bônus de Esquiva contra até ${ataques} ataques (limite de ataques cobertos, L${100 + i})`,
                    }),
                ],
                unresolved: [
                    `${line}: limite de ataques cobertos (${ataques}) sem campo no contrato: o bônus de Esquiva vale só para esse número de ataques.`,
                ],
            })
        ),
        unresolved: [
            'L96: o usuário para todo movimento e defende, bloqueia e corta com velocidade imperceptível; golpes numerosos podem passar do limite de ataques cobertos (regra de limite sem campo).',
        ],
    }),
    /* 3º Variação Brilho da Luz do Dia: Completa + Única; custo fixo 8 PDR; 1 a 5 acertos com 1d4 + 1 a 5d4 + 10 e 2 a 6 Centelhas (tabela). */
    forma({
        ordinal: 3,
        itemKey: 'vagalume.3.2',
        catalogId: '',
        groupKey: 'vagalume.3',
        variantLabel: 'Variação Brilho da Luz do Dia',
        name: 'Brilho da Meia-Noite',
        nameJp: 'San no Kata Nikkō Kagayaki',
        sheet: `${FILE}:L107-L127`,
        maneuver: COMPLETA_UNICA,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L111;L109;L113;L116;L119', 'texto', {
                cost: {
                    pdr: 8,
                },
                unresolved: [
                    'Brilho da Luz do Dia: barragem por acertos com tabela de dano e Centelhas (L123-L127) sem campo por número de acertos; ver pendências do Item.',
                ],
            })
        ),
        unresolved: [
            'L113: variação ofensiva do Brilho da Meia-Noite: o praticante inicia a 3ª Forma e aparece atrás do oponente sem gastar o PDR do Meia-Noite (custo fixo de 8 PDR, L111).',
            'L116: se já usou o 3º Estilo comum no combate, ganha oportunidade de 5 ataques e bônus de Acerto igual aos bônus de Esquiva da variação comum (troca de Esquiva por Acerto).',
            'L119: o número de Centelhas é igual ao número de acertos acumulados; os acúmulos de cada acerto não se somam.',
            'L123-L127: tabela por número de acertos (1 a 5): dano 1d4 + 1, 2d4 + 2, 3d4 + 4, 4d4 + 8, 5d4 + 10; Centelhas 2 a 6. A tabela não cabe em níveis fixos.',
        ],
    }),
    /* 4º Dança do Vagalume: Reação; redução de dano 1 + DEX/2 a 2 + DEX; 1 a 4 Centelhas; 3 a 5 PDR. */
    forma({
        ordinal: 4,
        itemKey: 'vagalume.4',
        catalogId: 'vagalume_05',
        name: 'Dança do Vagalume',
        nameJp: 'Shi no Kata Hotarubu',
        sheet: `${FILE}:L131-L143`,
        maneuver: REACAO,
        levels: [
            ['L140', 3, 1, true],
            ['L141', 3, 1, true],
            ['L142', 4, 1, false],
            ['L143', 5, 2, false],
        ].map(([line, pdr, base, metade], i) =>
            nivel(i + 1, `${line};L134;L136;L138`, 'utilidade', {
                cost: {
                    pdr,
                },
                resource: [
                    recurso(CENTELHA, {
                        target: 'inimigo',
                        gain: CENTELHAS_4[i],
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('rd', base, {
                        attr: 'DEX',
                        attrHalf: metade,
                        target: 'self',
                        duration: 'ataque',
                        condition: metade
                            ? 'Redução de Dano recebido: 1 + metade de DEX, arredondada para cima (seta da ficha)'
                            : 'Redução de Dano recebido: valor fixo + DEX',
                    }),
                ],
                unresolved: [
                    `${line}: Centelhas por Redução de Dano (tabela L138); a Centelha é acúmulo no alvo (ver passiva).`,
                ],
            })
        ),
        unresolved: [
            'L136: o usuário empunha a arma invertida e injeta Centelha no inimigo que chegar perto (efeito de contato sem campo).',
        ],
    }),
    /* 5º Universo Brilhante: Completa; 6 golpes; exige 25 Acúmulos; N1 e N2 não é possível; N3 3d8 e N4 5d8 de Dano Necrótico; 5 a 6 PDR. */
    forma({
        ordinal: 5,
        itemKey: 'vagalume.5',
        catalogId: 'vagalume_06',
        name: 'Universo Brilhante',
        nameJp: 'Go no Kata Akarui Banshō',
        sheet: `${FILE}:L147-L162`,
        maneuver: COMPLETA,
        uncertain: [
            'L161: 3d8 é por golpe ou total? São seis golpes (L152) e a tabela não diz; o contrato aplica o dado a cada um dos seis (count 6), a confirmar.',
        ],
        levels: [
            gap(1, 'L159'),
            gap(2, 'L160'),
            ...[
                ['L161', 5, '3d8', 6],
                ['L162', 6, '5d8', 7],
            ].map(([line, pdr, die], i) =>
                nivel(i + 3, `${line};L150;L152;L154;L157`, 'ataque-multiplo', {
                    cost: {
                        pdr,
                    },
                    resource: [
                        recurso(CENTELHA, {
                            target: 'inimigo',
                            gain: i === 0 ? 6 : 7,
                            when: 'acerto',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'recurso-minimo',
                            value: 'Acúmulos de Centelha:25',
                        },
                    ],
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        count: 6,
                        perAttackRoll: true,
                    },
                    damage: [
                        dmg(die, {
                            type: 'Necrótico',
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                    ],
                    unresolved: [
                        `${line}: ${i === 0 ? 6 : 7} Centelhas, que só valem depois do Dano Necrótico (L152).`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L152: 6 golpes que injetam Centelha; os acúmulos desta técnica só têm efeito depois do Dano Necrótico.',
            'L155: requisito de no mínimo 25 Acúmulos de Centelha no alvo.',
        ],
    }),
    /* 6º Serenidade dos Vagalumes Brilhantes: Ataque; VIT CD 10/12/14 + CAR; fora de combate Atordoado 10 min; em combate Paralisia; 5 a 7 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'vagalume.6',
        catalogId: 'vagalume_07',
        name: 'Serenidade dos Vagalumes Brilhantes',
        nameJp: 'Roku no Kata Kagayaku Hotaru no Shizukesa',
        sheet: `${FILE}:L166-L178`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L175'),
            ...[
                ['L176', 5, 10],
                ['L177', 6, 12],
                ['L178', 7, 14],
            ].map(([line, pdr, cd], i) =>
                nivel(i + 2, `${line};L169;L171;L173`, 'ataque-teste-alvo', {
                    cost: {
                        pdr,
                    },
                    test: teste(
                        'VIT',
                        {
                            base: cd,
                            attrs: ['CAR'],
                        },
                        {
                            onSuccess: 'nada',
                            onFail: 'status',
                            once: 'nenhum',
                            who: 'alvo',
                        }
                    ),
                    apply: [
                        status('atordoado', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'falha-no-teste',
                        }),
                        status('paralisado', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'falha-no-teste',
                        }),
                    ],
                    unresolved: [
                        `${line}: fora de combate, Atordoado por 10 minutos; em combate, Paralisia por número de turnos igual ao Nível de Respiração (contexto de combate sem campo; as duas condições estão listadas e o contexto decide).`,
                        ...(i === 2
                            ? [
                                  'L178: se o alvo tiver 30 ou mais Acúmulos, o teste sai com Desvantagem (sem campo de desvantagem no teste do alvo).',
                              ]
                            : []),
                    ],
                })
            ),
        ],
    }),
    /* 7º Cem Vagalumes: Completa + Única; custo fixo 10 PDR; exige 40 Acúmulos; N3 10d8 e N4 10d10 + DEX, mais 1 por Acúmulo; 10 PDR. */
    forma({
        ordinal: 7,
        itemKey: 'vagalume.7',
        catalogId: 'vagalume_08',
        name: 'Cem Vagalumes',
        nameJp: 'Shichi no Kata Hyakukei',
        sheet: `${FILE}:L182-L200`,
        maneuver: COMPLETA_UNICA,
        levelsShared: true,
        levels: [
            gap(1, 'L197'),
            gap(2, 'L198'),
            ...[
                ['L199', '10d8', false],
                ['L200', '10d10', true],
            ].map(([line, die, comDex], i) =>
                nivel(i + 3, `${line};L186;L188;L191;L193`, 'ataque', {
                    cost: {
                        pdr: 10,
                    },
                    requires: [
                        {
                            kind: 'recurso-minimo',
                            value: 'Acúmulos de Centelha:40',
                        },
                    ],
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                    },
                    damage: [
                        dmg(die, {
                            type: 'indefinido',
                            attrs: comDex ? ['DEX'] : [],
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                        dmg('', {
                            flatPerUnit: 1,
                            perUnit: {
                                unit: 'acumulo-de-centelha',
                                attr: '',
                                min: 0,
                                max: null,
                            },
                            type: 'indefinido',
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                    ],
                    unresolved: [
                        `${line}: o dano escala com o Momento (deslocamento em linha reta, L193; bônus de deslocamento sem campo).`,
                        `${line}: o inimigo não pode usar habilidades de cura por turnos = metade do deslocamento percorrido (sem campo de cura).`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L193: a execução exige gastar todo o deslocamento em linha reta; se houver obstáculo grande, teste de DEX CD 18 (sem campo de teste condicional).',
            'L189: requisito de no mínimo 40 Acúmulos de Centelha no alvo.',
        ],
    }),
    /* 8º Campo de Vagalumes: Especial; penalidade de Acerto ao inimigo = metade (N1 e N2) ou SAB completa (N3 e N4); 2 a 3 PDR. */
    forma({
        ordinal: 8,
        itemKey: 'vagalume.8',
        catalogId: 'vagalume_09',
        name: 'Campo de Vagalumes',
        nameJp: 'Hachi no Kata Hotaru Hata',
        sheet: `${FILE}:L204-L216`,
        maneuver: ESPECIAL,
        levels: [1, 2, 3, 4].map((n) => {
            const metade = n <= 2;
            return nivel(n, `${metade ? 'L213' : 'L214'};L209;L211`, 'utilidade', {
                cost: {
                    pdr: metade ? 2 : 3,
                },
                buff: [
                    buff('acerto', 0, {
                        target: 'alvo',
                        attr: 'SAB',
                        attrHalf: metade,
                        attrNeg: true,
                        duration: 'turno',
                        condition: metade
                            ? 'penalidade de Acerto do inimigo = metade da SAB do usuário, arredondada para cima (L213)'
                            : 'penalidade de Acerto do inimigo = SAB completa do usuário (L214)',
                    }),
                ],
                unresolved: [
                    'L209: duração de metade de FDV ou CAR (à escolha, arredondada para cima); o valor da duração não tem campo no buff.',
                ],
            });
        }),
        unresolved: [
            'L209: imagens posteriores desviam de ataques contra inimigos com boa visão: efeito sem campo (a penalidade se aplica aos ataques dos inimigos afetados).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas extras (variações e combinações) */
export const COMBOS = Object.freeze([]);
