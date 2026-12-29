/**
 * Respiração do Metal, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Metal.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. A 5ª Forma não tem níveis na ficha: o custo fixo (4 PDR) vale para os quatro níveis do contrato e
 * o efeito não muda por nível (incerto). Temperatura e Acertos Forjados são recursos; Metal Branco é um estado.
 */
import {
    buff,
    dmg,
    forma,
    gap,
    manobra,
    nivel,
    passiva,
    patamar,
    perda,
    recurso,
    recursoPassiva,
    ganho,
    status,
    teste,
} from './base.mjs';
export const KEY = 'metal';
export const FILE = 'Respiração do Metal.md';
/** Linhas que não viram Item: frontmatter e introdução (1-23); rodapé de adaptação (361-363). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 23,
        kind: 'frontmatter',
        title: 'Frontmatter e introdução da Respiração do Metal',
    },
    {
        from: 361,
        to: 363,
        kind: 'notas',
        title: 'Rodapé de adaptação da Respiração do Metal',
    },
]);
const UNICA = manobra('Única', 'one', ['única']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Forja Viva',
        sheet: `${FILE}:L24-L48`,
        kind: 'recurso',
        order: 1,
        src: 'L28;L34;L35;L36;L38;L42;L43;L44;L46;L48',
        limits: {
            perRound: 3,
        },
        resources: [
            recursoPassiva({
                name: 'Temperatura',
                unit: 'ponto',
                cap: 6,
                gains: [
                    ganho('bloqueio', 1, {
                        condition: 'Bloqueio bem-sucedido (L34); uma vez por rodada por gatilho',
                    }),
                    ganho('condicao-resistida', 1, {
                        condition:
                            'resistir com sucesso a uma condição física (L35); uma vez por rodada',
                    }),
                    ganho('dano-sofrido', 1, {
                        condition: 'receber dano e permanecer consciente (L36); uma vez por rodada',
                    }),
                ],
                losses: [
                    perda(
                        'combate',
                        'zerada ao fim do combate ou se o praticante ficar Inconsciente (L48)'
                    ),
                ],
                tiers: [
                    patamar(2, {
                        buff: [
                            buff('bloqueio', 1, {
                                target: 'self',
                                duration: 'combate',
                                stacking: 'substitui',
                                condition: '2 a 3 Pontos de Temperatura (L42)',
                            }),
                        ],
                    }),
                    patamar(4, {
                        buff: [
                            buff('bloqueio', 2, {
                                target: 'self',
                                duration: 'combate',
                                stacking: 'substitui',
                                condition: '4 a 5 Pontos (L43)',
                            }),
                        ],
                    }),
                    patamar(6, {
                        buff: [
                            buff('bloqueio', 3, {
                                target: 'self',
                                duration: 'combate',
                                stacking: 'substitui',
                                condition: '6 Pontos (L44)',
                            }),
                        ],
                        note: '6 Pontos também permitem ativar Metal Branco (L44); Temperatura não aumenta durante o estado (L345).',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L46: os bônus de Bloqueio da Temperatura somam-se aos das Formas; a regra de substituição vale só entre patamares da própria Forja (L46).',
        ],
    }),
    passiva({
        name: 'Estado Supremo: Metal Branco',
        sheet: `${FILE}:L52-L75`,
        kind: 'estado',
        order: 2,
        src: 'L56;L59;L60;L64;L65;L73;L74;L75',
        limits: {
            perCombat: 1,
        },
        resources: [
            recursoPassiva({
                name: 'Temperatura',
                unit: 'ponto',
                losses: [
                    perda(
                        'ativacao',
                        'Ativação: consome os 6 pontos de Temperatura, sem PDR (L59)',
                        6
                    ),
                ],
            }),
        ],
        states: [
            {
                name: 'Metal Branco',
                effects: [
                    buff('bloqueio', 3, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition: '+3 em Bloqueio (L64); 3 turnos incluindo o da ativação (L60)',
                    }),
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition:
                            'Resistência a dano de Concussão: metade do dano final desse tipo (L65)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L66: o primeiro ataque bem-sucedido de cada turno causa +1d8 de Concussão: dano condicionado a estado do próprio usuário não tem campo.',
            'L67: uma vez por rodada, Bloqueio bem-sucedido contra inimigo corpo a corpo devolve Concussão igual à VIT, sem Acerto: dano de estado não tipado.',
            'L68-L69: não pode receber Derrubado ou Restrição de Movimentos de origem física; Vantagem em testes contra Fratura e Atordoamento físicos: imunidades e vantagens de condição não têm campo.',
            'L73: ao término, 1 nível de Exaustão; não acumula Temperatura enquanto estiver no estado (L74).',
        ],
    }),
    passiva({
        name: 'Passiva Especial do Metal: Martelo do Julgamento',
        sheet: `${FILE}:L179-L199`,
        kind: 'passiva',
        order: 3,
        src: 'L181;L183;L185;L187;L191;L193',
        unresolved: [
            'L183-L187: Acerto Crítico com Ataque Padrão dá outro Ataque Padrão na mesma ação, com nova rolagem, por metade do dano, ignorando Resistências e sem PDR: ataque extra condicionado a crítico não tem campo.',
            'L191-L193: sinergia com Chamas, Pedra e Magma: aliado gasta 1 PDR para o ataque causar dano total; um só aliado por vez: sem campo de sinergia.',
        ],
    }),
    passiva({
        name: 'Passiva Especial: O Dobro ou Nada',
        sheet: `${FILE}:L147-L153`,
        kind: 'passiva',
        order: 4,
        src: 'L149;L151;L153',
        unresolved: [
            'L149-L153: com Reação em Cadeia ativa, um Acerto abaixo de 10 pode ser rolado de novo; se a nova rolagem também não superar a Defesa, 1 ponto de Exaustão: rerrolagem condicionada não tipada.',
        ],
    }),
    passiva({
        name: 'Passiva Especial: Magnetismo',
        sheet: `${FILE}:L231-L241`,
        kind: 'estado',
        order: 5,
        src: 'L233;L235;L237;L239;L241',
        states: [
            {
                name: 'Magnetismo',
                effects: [],
            },
        ],
        unresolved: [
            'L233-L241: com VIT ou FOR 6 ou mais, recebe Magnetismo: força um inimigo a usar a Ação de Ataque contra o usuário; regra de alvo e de alcance não tipada.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Metal',
        sheet: `${FILE}:L339-L359`,
        kind: 'regra',
        order: 6,
        src: 'L341;L343;L345;L347;L349;L351;L353;L355;L357;L359',
        unresolved: [
            'L341: Resistência reduz pela metade o dano final do tipo especificado; não é RD fixa: sem distinção de tipo de redução no contrato.',
            'L345: Temperatura não persiste entre combates e não aumenta durante Metal Branco.',
            'L347: Acertos Críticos seguem as regras do sistema (dobra o dano final após os bônus), salvo regra específica.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
const ATAQUE_CONTRA = (weapon = true) =>
    dmg('', {
        type: 'da-arma',
        scope: 'contra-ataque',
        when: 'sempre',
        weapon: weapon
            ? {
                  mode: 'soma',
                  multiplier: 1,
                  attrsBefore: [],
              }
            : null,
    });
export const FORMAS = [
    /* 1ª Metalizado: Única; bônus de Bloqueio com metade da VIT (N1) ou VIT (N2 a N4), por 2, 2, 3 e 4 turnos. */
    forma({
        ordinal: 1,
        itemKey: 'metal.1',
        name: 'Metalizado',
        nameJp: 'Ichi no Kata - Metaraizu',
        sheet: `${FILE}:L79-L93`,
        maneuver: UNICA,
        unresolved: [
            'L91: não pode usar esta Forma de novo enquanto o efeito anterior estiver ativo: restrição de reuso sem campo.',
        ],
        levels: [
            ['L87', 2, 2, true],
            ['L88', 3, 2, false],
            ['L89', 3, 3, false],
            ['L90', 3, 4, false],
        ].map(([line, pdr, turnos, metade], i) =>
            nivel(i + 1, `${line};L81;L83;L91;L93`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('bloqueio', 0, {
                        attr: 'VIT',
                        attrHalf: metade,
                        target: 'self',
                        duration: 'turno',
                        turns: turnos,
                        stacking: 'soma',
                        condition: metade
                            ? 'metade da VIT, arredondada para cima (L87)'
                            : 'igual à VIT (L88-L90)',
                    }),
                ],
            })
        ),
    }),
    /* 2ª Inabalável: Especial; Resistência a Cortante e Perfurante por 2 turnos; Erro Crítico do inimigo +Nd4 Concussão. */
    forma({
        ordinal: 2,
        itemKey: 'metal.2',
        name: 'Inabalável',
        nameJp: 'Ni no Kata - Yuruginai',
        sheet: `${FILE}:L97-L123`,
        maneuver: ESPECIAL,
        levels: [
            ['L115', '1d4'],
            ['L117', '2d4'],
            ['L119', '3d4'],
            ['L121', '4d4'],
        ].map(([line, die], i) =>
            nivel(i + 1, `L107;L103;L105;${line}`, 'utilidade', {
                cost: {
                    pdr: 2,
                },
                buff: [
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition:
                            'Resistência a dano Cortante e Perfurante: metade do dano final (L103)',
                    }),
                ],
                damage: [
                    dmg(die, {
                        type: 'Concussão',
                        scope: 'contra-ataque',
                        when: 'acerto',
                    }),
                ],
                unresolved: [
                    'L113: o +Nd4 de Concussão vale quando o inimigo erra um ataque crítico contra o usuário; a condição do Erro Crítico não é tipada.',
                ],
            })
        ),
    }),
    /* 3ª Reação em Cadeia: Especial; +2, +4, +6 e +8 no dano em acertos, por FDV turnos. */
    forma({
        ordinal: 3,
        itemKey: 'metal.3',
        name: 'Reação em Cadeia',
        nameJp: "San no Kata - Rensa Han'nō",
        sheet: `${FILE}:L127-L145`,
        maneuver: ESPECIAL,
        unresolved: [
            'L145: não pode usar esta Forma de novo enquanto estiver ativa: restrição de reuso sem campo.',
        ],
        levels: [
            ['L137', 2, 2],
            ['L139', 3, 4],
            ['L141', 3, 6],
            ['L143', 4, 8],
        ].map(([line, pdr, bonus], i) =>
            nivel(i + 1, `${line};L133;L135;L145`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('dano-final', bonus, {
                        target: 'self',
                        duration: 'turno',
                        turnsAttr: 'FDV',
                        condition: `+${bonus} no dano de acertos bem-sucedidos com Cortante ou Perfurante; uma vez por ação (L135)`,
                    }),
                ],
            })
        ),
    }),
    /* 4ª Duro como Aço: Completa; N1 não é possível; N2 Vantagem na defesa; N3 anula o próximo ataque; N4 anula e contra-ataque. */
    forma({
        ordinal: 4,
        itemKey: 'metal.4',
        name: 'Duro como Aço',
        nameJp: 'Shi no Kata - Hagane no Yō ni Katai',
        sheet: `${FILE}:L157-L175`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L165'),
            nivel(2, 'L167;L163;L173;L175', 'utilidade', {
                cost: {
                    pdr: 2,
                },
                buff: [
                    buff('vantagem-defesa', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        condition:
                            'Vantagem na rolagem de Esquiva ou Bloqueio, à escolha, contra o próximo ataque que o tiver como alvo (L167)',
                    }),
                ],
            }),
            nivel(3, 'L169;L163;L173;L175', 'utilidade', {
                cost: {
                    pdr: 4,
                },
                buff: [
                    buff('anulacao-ataque', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        condition:
                            'anula completamente o próximo ataque inimigo contra o usuário, sem rolagem de Bloqueio (L169, L173)',
                    }),
                ],
            }),
            nivel(4, 'L171;L163;L173;L175', 'reacao-contra-ataque', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('anulacao-ataque', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        condition:
                            'anula completamente o próximo ataque inimigo contra o usuário, sem rolagem de Bloqueio (L171, L173)',
                    }),
                ],
                damage: [ATAQUE_CONTRA(true)],
            }),
        ],
        unresolved: [
            'L175: o efeito protege contra o próximo ataque recebido, não contra todos da rodada: a limitação está no campo de duração (proximo-ataque).',
        ],
    }),
    /* 5ª Forjado na Batalha: Especial; 4 PDR fixos; acumula acertos (até 4) por 8 turnos; bônus de atributo não tipado. */
    forma({
        ordinal: 5,
        itemKey: 'metal.5',
        levelsShared: true,
        name: 'Forjado na Batalha',
        nameJp: 'Go no Kata - Tatakai de Kitaerareta',
        sheet: `${FILE}:L203-L229`,
        maneuver: ESPECIAL,
        uncertain: [
            'A ficha não tem níveis para a 5ª Forma: o custo fixo (4 PDR, L223) vale para os quatro níveis do contrato, com o mesmo efeito.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L223;L209;L211;L213;L225;L227;L229', 'recurso', {
                cost: {
                    pdr: 4,
                },
                resource: [
                    recurso('Acertos Forjados', {
                        target: 'self',
                        gain: 1,
                        cap: 4,
                        when: 'acerto',
                        condition:
                            'golpe bem-sucedido acumula a progressão; máximo de quatro (L225)',
                    }),
                ],
                unresolved: [
                    'L215-L221: bônus de FOR e FDV por estágio (1 a 4 acertos), que substituem o anterior: o buff não tem campo de bônus de atributo nem de substituição por estágio.',
                    'L211: a Forma dura 8 turnos após a ativação: duração de recurso de Forma não tipada.',
                    'L229: os acertos acumulados podem ser usados pela 8ª Forma (ver o Item da 8ª).',
                ],
            })
        ),
    }),
    /* 6ª Batida de Martelo: Ataque; 2d8 a 5d8 + FOR; VIT CD 10 + FOR; falha = Desequilibrado ou Derrubado. */
    forma({
        ordinal: 6,
        itemKey: 'metal.6',
        name: 'Batida de Martelo Sobre Batida de Martelo',
        nameJp: 'Roku no Kata - Tettsui no Renzuchi',
        sheet: `${FILE}:L245-L265`,
        maneuver: ATAQUE,
        uncertain: [
            'L263: a Forma usa uma única rolagem de Acerto; o teste de controle é exigido e não é aplicado pelo dano.',
        ],
        levels: [
            ['L255', 3, '2d8', [], 'desequilibrado'],
            ['L257', 4, '3d8', [], 'derrubado'],
            ['L259', 5, '4d8', ['1d8'], 'derrubado'],
            ['L261', 6, '5d8', ['2d8'], 'derrubado'],
        ].map(([line, pdr, die, extras, controle], i) => {
            const damage = [
                dmg(die, {
                    type: 'Concussão',
                    attrs: ['FOR'],
                    scope: 'alvo',
                    when: 'acerto',
                }),
            ];
            for (const extra of extras)
                damage.push(
                    dmg(extra, {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                        trigger: {
                            quem: 'alvo',
                            resource: '',
                            status: 'derrubado',
                            min: null,
                            max: null,
                        },
                    })
                );
            return nivel(i + 1, `${line};L249;L251;L253;L263;L265`, 'ataque-teste-alvo', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage,
                test: teste(
                    'VIT',
                    {
                        base: 10,
                        attrs: ['FOR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status(controle, {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
                unresolved:
                    i === 3
                        ? [
                              'L261: se já estava Derrubado antes do golpe, a falha no teste também causa Atordoamento por 1 turno: condição não tipada.',
                          ]
                        : [],
            });
        }),
    }),
    /* 7ª A Têmpera que Ninguém Viu: Reação; +3, +4, +6 no VIT contra condição física; N4 nega sem teste. */
    forma({
        ordinal: 7,
        itemKey: 'metal.7',
        name: 'A Têmpera que Ninguém Viu',
        nameJp: 'Shichi no Kata - Mienai Tamagane',
        sheet: `${FILE}:L269-L297`,
        maneuver: REACAO,
        unresolved: [
            'L289: nos Níveis 1 a 3, se a fonte não permitir teste de resistência, teste de VIT com CD 10 + FDV da fonte: sem campo de teste de fonte.',
            'L291: evita a condição sem anular o dano do ataque que a provocou: não há anulação parcial no contrato.',
            'L293-L295: funciona contra Derrubado, Fratura, Restrição de Movimentos e Atordoamento físicos; não contra condições mentais ou espirituais: condições por tipo não tipadas.',
            'L297: limite pelas Reações disponíveis por rodada: sem campo de limite de Reação.',
        ],
        levels: [
            [
                'L279',
                2,
                buff('vit', 3, {
                    target: 'self',
                    duration: 'reacao',
                    condition: 'teste de VIT para resistir a uma condição física recebida (L279)',
                }),
            ],
            [
                'L281',
                3,
                buff('vit', 4, {
                    target: 'self',
                    duration: 'reacao',
                    condition: 'teste de VIT para resistir a uma condição física recebida (L281)',
                }),
            ],
            [
                'L283',
                4,
                buff('vit', 6, {
                    target: 'self',
                    duration: 'reacao',
                    condition:
                        'teste de VIT; contra condição sobrenatural se o resultado for condição física (L283)',
                }),
            ],
            [
                'L285',
                5,
                buff('anulacao-condicao', 1, {
                    target: 'self',
                    duration: 'reacao',
                    condition:
                        'nega completamente uma condição física recebida, sem teste, se ainda puder usar Reação (L285)',
                }),
            ],
        ].map(([line, pdr, efeito], i) =>
            nivel(i + 1, `${line};L287;L291`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [efeito],
            })
        ),
    }),
    /* 8ª A Forja que Criou a Si Mesma: Completa; requer 2 acertos da 5ª; N1 e N2 não são possíveis; +1d8 por acerto forjado. */
    forma({
        ordinal: 8,
        itemKey: 'metal.8',
        name: 'A Forja que Criou a Si Mesma',
        nameJp: 'Hachi no Kata - Mizukara o Tsukutta Tatara',
        sheet: `${FILE}:L301-L335`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L315'),
            gap(2, 'L317'),
            nivel(3, 'L319;L325;L305;L307;L309;L311;L313;L323;L331;L333;L335', 'ataque', {
                cost: {
                    pdr: 8,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('6d10', {
                        type: 'Concussão',
                        attrs: ['FOR'],
                        scope: 'alvo',
                        when: 'acerto',
                        ignoresResistance: true,
                    }),
                    dmg('1d8', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: {
                            unit: 'acerto-forjado',
                            attr: '',
                            min: 0,
                            max: null,
                        },
                    }),
                    dmg('2d10', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                        trigger: {
                            quem: 'self',
                            resource: '',
                            status: 'metal-branco',
                            min: null,
                            max: null,
                        },
                    }),
                ],
                // L307: Nível 3 de Respiração e 2 acertos acumulados pela 5ª Forma: dois requisitos legíveis (recusa antes de gastar).
                requires: [
                    { kind: 'nivel-respiracao', value: '3 (L307)' },
                    { kind: 'recurso-minimo', value: 'Acertos Forjados:2 (L307)' },
                ],
                resource: [
                    recurso('Acertos Forjados', {
                        target: 'self',
                        spend: 0,
                        when: 'uso',
                        spendAll: true,
                        cap: 4,
                        condition:
                            'consome todos os acertos acumulados (até 4), mesmo se errar (L333)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
                unresolved: [
                    'L335: Metal Branco termina ao fim do golpe (consumo do estado): efeito de término não tipado no nível.',
                ],
            }),
            nivel(
                4,
                'L321;L325;L305;L307;L309;L311;L313;L323;L331;L333;L335',
                'ataque-teste-alvo',
                {
                    cost: {
                        pdr: 10,
                    },
                    attack: {
                        roll: 'acerto',
                    },
                    damage: [
                        dmg('8d10', {
                            type: 'Concussão',
                            attrs: ['FOR'],
                            scope: 'alvo',
                            when: 'acerto',
                            ignoresResistance: true,
                        }),
                        dmg('1d10', {
                            type: 'Concussão',
                            scope: 'alvo',
                            when: 'acerto',
                            perUnit: {
                                unit: 'acerto-forjado',
                                attr: '',
                                min: 0,
                                max: null,
                            },
                        }),
                        dmg('2d10', {
                            type: 'Concussão',
                            scope: 'alvo',
                            when: 'acerto',
                            trigger: {
                                quem: 'self',
                                resource: '',
                                status: 'metal-branco',
                                min: null,
                                max: null,
                            },
                        }),
                    ],
                    test: teste(
                        'VIT',
                        {
                            base: 10,
                            attrs: ['FOR'],
                        },
                        {
                            onSuccess: 'nada',
                            onFail: 'status',
                            once: 'nenhum',
                            who: 'alvo',
                        }
                    ),
                    apply: [
                        status('derrubado', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'falha-no-teste',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'recurso-minimo',
                            value: 'Nível 3 de Respiração e 2 acertos acumulados pela 5ª Forma (L307)',
                        },
                    ],
                    resource: [
                        recurso('Acertos Forjados', {
                            target: 'self',
                            spend: 0,
                            when: 'uso',
                            spendAll: true,
                            cap: 4,
                            condition:
                                'consome todos os acertos acumulados (até 4), mesmo se errar (L333)',
                        }),
                    ],
                    limits: {
                        perCombat: 1,
                    },
                    unresolved: [
                        'L321: ignora Resistências físicas aplicáveis: o contrato tem ignoresResistance só por dano; a referência a todas as Resistências físicas fica no texto.',
                    ],
                }
            ),
        ],
    }),
];
export const COMBOS = [];
