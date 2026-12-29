/**
 * Respiração dos Insetos, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração dos Insetos.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. A Variação Usuários de Veneno da 1ª e da 3ª Formas é Item próprio com o mesmo groupKey; nas linhas em
 * que a ficha não oferece o nível, a lacuna é intencional. Dano "2× DEX" entra como dois atributos. Passivas e
 * condições de veneno (Dose, Veneno, Ferida) ficam em pendência com a linha.
 */
import { buff, dmg, extra, forma, gap, manobra, nivel, passiva, status, teste } from './base.mjs';

export const KEY = 'insetos';
export const FILE = 'Respiração dos Insetos.md';
/** Linhas que não viram Item: frontmatter e introdução com a estrutura das técnicas (1-19). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 19,
        kind: 'introducao',
        title: 'Frontmatter e introdução da Respiração dos Insetos',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA_MOVIMENTO = manobra('Única + Movimento', 'and', ['única', 'movimento']);
/** Penalidade de dano "−N por acerto": dano da arma com o valor fixo negativo. */
const danoPenalidade = (flat) =>
    dmg('', {
        type: 'da-arma',
        flat,
        weapon: {
            mode: 'soma',
            multiplier: 1,
            attrsBefore: [],
        },
        scope: 'alvo',
        when: 'acerto',
    });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Ferrão Venenoso',
        sheet: 'L21-L30',
        kind: 'passiva',
        order: 1,
        src: 'L23;L25;L26;L27;L29;L30',
        unresolved: [
            'L23: ao aplicar dano do tipo Veneno, pode gastar 1 PDR para escolher um dos efeitos abaixo (custo de PDR da passiva sem campo de escolha).',
            'L25: o inimigo fica impossibilitado de regenerar vida durante o próximo turno dele, por qualquer fonte.',
            'L26: o inimigo perde 2 PDR (dano de PDR ao alvo, sem campo de PDR perdido).',
            'L27: concede um teste de Respiração da Recuperação a um único aliado à escolha, que deve ser usado logo; se bem-sucedido, cura metade do resultado normal (arredonda para cima).',
            'L30: aliados elegíveis: usuários de Flores, Serpente, Veneno ou Grama (sinergia com Insetos).',
        ],
    }),
    passiva({
        name: 'Dano de Veneno / Ferida por Ataque Padrão',
        sheet: 'L121-L127',
        kind: 'passiva',
        order: 2,
        src: 'L121;L122;L124;L125;L127',
        unresolved: [
            'L122: ativa desde o Nível 1, apesar de a Forma só existir a partir do Nível 3.',
            'L124: Níveis 1 e 2: ataques padrão (sem fortalecimento por técnica) causam +1 de Dano de Veneno por acerto, mesmo sem Usuário de Veneno.',
            'L125: do Nível 3 em diante, esse bônus passa a ser Dano de Ferida, aplicado diretamente nos PDV Máximos do inimigo.',
            'L127: não é efeito de contato e só se aplica uma vez por ação.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Dança das Borboletas: Gracejar: Especial; +2 a +3 ataques adicionais; −2 (N1 a N3) e −1 (N4) de dano por acerto; 2 a 3 PDR. */
    forma({
        ordinal: 1,
        itemKey: 'insetos.1',
        groupKey: 'insetos.1',
        catalogId: 'insetos_02',
        name: 'Dança das Borboletas: Gracejar',
        nameJp: 'Chō no Mai Tawamure',
        sheet: `${FILE}:L34-L48`,
        maneuver: ESPECIAL,
        levels: [
            ['L41', 2, 2, -2],
            ['L42', 2, 3, -2],
            ['L43', 3, 3, -2],
            ['L45', 3, 3, -1],
        ].map(([line, pdr, extras, flat], i) =>
            nivel(i + 1, `${line};L37;L39;L47`, 'ataque-extra', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    extraAttacks: extras,
                },
                damage: [danoPenalidade(flat)],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque da ação (L41-L45)',
                    }),
                ],
                apply: [],
                unresolved:
                    i === 2
                        ? [
                              'L43: se acertar todos os ataques, o próprio usuário faz teste de CAR contra o FDV do inimigo; sucesso = Amedrontado por CAR turnos (o teste é do usuário, com CD do alvo, e a condição "todos os ataques" e a duração por CAR não têm campo).',
                          ]
                        : i === 3
                          ? [
                                'L45: Efeitos das variações anteriores (se aplicável): o Nível 4 herda o Amedrontado (V1) e o veneno (V2) quando eles forem usados; sem campo de herança.',
                            ]
                          : [],
            })
        ),
        unresolved: [
            'L39: a tabela tem a coluna "Custo" em PDR por nível: lido por linha.',
            'L47: as duas variações do Nível 3 podem ser usadas individualmente ou juntas, pagando os custos separadamente.',
        ],
    }),
    /* 1º Variação Usuários de Veneno: só o Nível 3 e o Nível 4 existem na ficha (o Nível 3 é a V2). */
    forma({
        ordinal: 1,
        itemKey: 'insetos.1.2',
        catalogId: '',
        groupKey: 'insetos.1',
        variantLabel: 'Variação Usuários de Veneno',
        name: 'Dança das Borboletas: Gracejar',
        nameJp: 'Chō no Mai Tawamure',
        sheet: `${FILE}:L34-L48`,
        maneuver: ESPECIAL,
        levels: [
            gap(1, ''),
            gap(2, ''),
            nivel(3, 'L44;L37;L39;L47', 'ataque-extra', {
                cost: {
                    pdr: 2,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    extraAttacks: 3,
                },
                damage: [danoPenalidade(-2)],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque da ação (L44)',
                    }),
                ],
                unresolved: [
                    'L44: Dano de Veneno aumenta em CAR durante 2 turnos (dano de Veneno com CAR sem campo de tipo e de duração).',
                ],
            }),
            nivel(4, 'L45;L37;L39;L47', 'ataque-extra', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    extraAttacks: 3,
                },
                damage: [danoPenalidade(-1)],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque da ação (L45)',
                    }),
                ],
                unresolved: [
                    'L45: Efeitos das variações anteriores (se aplicável): o efeito de veneno do Nível 3 (V2) se aplica ao Nível 4 (sem campo de herança).',
                ],
            }),
        ],
    }),
    /* 2º Dança da Ferroada: Mera Vibração: Completa; acerto padrão + CAR; 2d10 + 2× DEX (N3 e N4: 3d10 + 2× DEX); Tontura; 3 a 6 PDR. */
    forma({
        ordinal: 2,
        itemKey: 'insetos.2',
        catalogId: 'insetos_03',
        name: 'Dança da Ferroada: Mera Vibração',
        nameJp: 'Hōga no Mai Manabaki',
        sheet: `${FILE}:L52-L70`,
        maneuver: COMPLETA,
        levels: [
            ['L67', 3, '2d10', ['tontura']],
            ['L68', 5, '2d10', ['tontura', 'atordoado']],
            ['L69', 5, '3d10', ['tontura']],
            ['L70', 6, '3d10', ['tontura', 'exaustao']],
        ].map(([line, pdr, die, estados], i) =>
            nivel(i + 1, i < 2 ? `${line};L57;L59;L61;L63` : i === 2 ? 'L69;L57;L59;L63' : 'L70;L69;L57;L59;L63', 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    attrs: ['CAR'],
                },
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        attrs: ['DEX', 'DEX'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                apply: estados.map((nome) => {
                    if (nome === 'tontura')
                        return status('tontura', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'falha-no-teste',
                            test: teste(
                                'FDV',
                                {
                                    base: 10,
                                    attrs: ['FDV', 'CAR'],
                                },
                                {
                                    onSuccess: 'nada',
                                    onFail: 'status',
                                    once: 'nenhum',
                                    who: 'alvo',
                                }
                            ),
                        });
                    if (nome === 'atordoado')
                        return status('atordoado', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'falha-vit',
                            test: teste(
                                'VIT',
                                {
                                    base: 8,
                                    attrs: ['FDV', 'CAR'],
                                },
                                {
                                    onSuccess: 'nada',
                                    onFail: 'status',
                                    once: 'nenhum',
                                    who: 'alvo',
                                }
                            ),
                        });
                    return status('exaustao', {
                        flat: 1,
                        perTurn: true,
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'sempre',
                        test: teste(
                            'VIT',
                            {
                                base: 8,
                                attrs: ['FDV', 'CAR'],
                            },
                            {
                                onSuccess: 'evita',
                                onFail: 'status',
                                once: 'nenhum',
                                who: 'alvo',
                            }
                        ),
                    });
                }),
                unresolved: [
                    'L59: todos os efeitos duram DEX ou CAR turnos (à escolha do usuário): duração por atributo sem campo no status.',
                    ...(i >= 2
                        ? [
                              'L68: a reação alérgica (perder o turno, Nível 2) não é repetida nos Níveis 3 e 4 na ficha: dúvida, não mantida aqui.',
                          ]
                        : []),
                    ...(i === 3
                        ? [
                              'L69: a ficha não repete o dano no Nível 4; o Nível 4 mantém 3d10 + 2× DEX (último dano escrito): inferência a confirmar.',
                              'L70: Exaustão de 1 por turno, máximo de 3 por esta técnica (teto sem campo); o cancelamento com VIT (CD 8 + FDV + CAR, L68) está no teste do status.',
                          ]
                        : []),
                ],
            })
        ),
        unresolved: [
            'L61: rolagem de acerto padrão + CAR (a Defesa do alvo é a padrão, a ficha não diz outra).',
            'L63: Tontura não acumula com a própria técnica (acerto −2 contra qualquer alvo).',
            'L68: no Nível 2, a reação alérgica faz o inimigo perder o turno completamente se falhar no VIT (CD 8 + FDV + CAR) a cada turno.',
        ],
    }),
    /* 3º Dança da Libélula: Olho Hexagonal: Ataque; 6 ataques; N1 não é possível; N3 +2 acerto; N4 +1 de dano por acerto; 7 PDR (Variação Usuários de Veneno em Item próprio). */
    forma({
        ordinal: 3,
        itemKey: 'insetos.3',
        groupKey: 'insetos.3',
        catalogId: 'insetos_04',
        name: 'Dança da Libélula: Olho Hexagonal',
        nameJp: 'Seirei no Mai Fukugan Rokkaku',
        sheet: `${FILE}:L74-L97`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L85'),
            nivel(2, 'L86;L79;L81;L83', 'ataque-multiplo', {
                damage: [danoPenalidade(0)],
                cost: {
                    pdr: 7,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
            }),
            nivel(3, 'L87;L79;L81;L83', 'ataque-multiplo', {
                damage: [danoPenalidade(0)],
                cost: {
                    pdr: 7,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'ataque',
                        condition: '+2 nas rolagens de acerto (L87)',
                    }),
                ],
            }),
            nivel(4, 'L88;L79;L81;L83', 'ataque-multiplo', {
                cost: {
                    pdr: 7,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'ataque',
                        condition: 'igual ao Nível 3: +2 nas rolagens de acerto (L88)',
                    }),
                ],
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: 1,
                        weapon: {
                            mode: 'soma',
                            multiplier: 1,
                            attrsBefore: [],
                        },
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
            }),
        ],
        unresolved: [
            'L88: +1 de dano extra por acerto (dano fixo somado ao da arma em cada um dos 6 golpes).',
        ],
    }),
    /* 3º Variação Usuários de Veneno: 6 ataques com acúmulo de veneno; N1 não é possível; N2 a N4 com dano do veneno dobrado, CD +2 e Tontura. */
    forma({
        ordinal: 3,
        itemKey: 'insetos.3.2',
        catalogId: '',
        groupKey: 'insetos.3',
        variantLabel: 'Variação Usuários de Veneno',
        name: 'Dança da Libélula: Olho Hexagonal',
        nameJp: 'Seirei no Mai Fukugan Rokkaku',
        sheet: `${FILE}:L74-L97`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L94'),
            nivel(2, 'L95;L90;L92', 'ataque-multiplo', {
                damage: [danoPenalidade(0)],
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
                unresolved: [
                    'L90: a cada ataque bem-sucedido aplica 1 acúmulo de veneno; L95: os efeitos do veneno têm dano dobrado e +1 turno (veneno com acúmulo e duração sem campo).',
                ],
            }),
            nivel(3, 'L96;L90;L92', 'ataque-multiplo', {
                damage: [danoPenalidade(0)],
                cost: {
                    pdr: 7,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
                unresolved: [
                    'L96: a CD para resistir ou escapar de qualquer técnica aumenta em +2 enquanto o inimigo estiver sob o veneno desta técnica (CD sem campo).',
                ],
            }),
            nivel(4, 'L97;L90;L92', 'ataque-multiplo', {
                damage: [danoPenalidade(0)],
                cost: {
                    pdr: 7,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                },
                apply: [
                    status('tontura', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'acerto',
                    }),
                ],
                unresolved: [
                    'L97: se acertar ao menos 3 dos 6 ataques, o inimigo recebe Tontura (−2 em acertos contra qualquer alvo) por CAR ou DEX turnos, à escolha: condição "3 de 6 acertos" e duração por atributo sem campo.',
                ],
            }),
        ],
    }),
    /* 4º Zigue-Zague de Cem Pernas: Única + Movimento; requer DEX 4; N1 e N2 não são possíveis; N3 3 turnos +3 Esquiva, vantagem e crítico final +4d10; N4 6d10; 6 PDR e 2 Exaustão após a execução. */
    forma({
        ordinal: 4,
        itemKey: 'insetos.4',
        catalogId: 'insetos_05',
        name: 'Dança da Centopeia: Zigue-Zague de Cem Pernas',
        nameJp: 'Gokō no Mai Hyakusoku Jabara',
        sheet: `${FILE}:L101-L127`,
        maneuver: UNICA_MOVIMENTO,
        levels: [
            gap(1, 'L113'),
            gap(2, 'L114'),
            ...[
                ['L115', '4d10'],
                ['L116', '6d10'],
            ].map(([line, die], i) =>
                nivel(i + 3, `${line};L104;L107;L109;L111;L119`, 'ataque', {
                    cost: {
                        pdr: 6,
                        extras: [extra('exaustao', 2, 'apos-execucao')],
                    },
                    requires: [
                        {
                            kind: 'dex-minima',
                            value: '4',
                        },
                    ],
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        critical: 'automatico',
                    },
                    damage: [
                        dmg(die, {
                            type: 'indefinido',
                            scope: 'alvo',
                            when: 'acerto-critico',
                        }),
                    ],
                    buff: [
                        buff('esquiva', 3, {
                            target: 'self',
                            duration: 'turno',
                            turns: 3,
                            condition: 'durante 3 turnos ao redor do alvo (L115)',
                        }),
                        buff('vantagem-acerto', 1, {
                            target: 'self',
                            duration: 'turno',
                            turns: 3,
                            condition: 'vantagem em todos os ataques durante os 3 turnos (L115)',
                        }),
                    ],
                    unresolved: [
                        'L115-L116: o último ataque é automaticamente crítico e leva o dano adicional (1 turno final); o tipo do dano adicional não é dito (tipo indefinido).',
                        'L119: após a execução completa, o usuário recebe 2 pontos de Exaustão (ver extras de custo).',
                    ],
                })
            ),
        ],
        unresolved: [
            'L107: requisito DEX 4 ou mais (vale para os Níveis 3 e 4).',
            'L109: o padrão em zigue-zague confunde o oponente e cria a abertura; sem efeito mecânico no contrato.',
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (sem combinações na ficha) */
export const COMBOS = Object.freeze([]);
