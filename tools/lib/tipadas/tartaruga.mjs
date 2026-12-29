/**
 * Respiração da Tartaruga, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Tartaruga.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Os Anéis são o recurso da Respiração: passiva com teto 5 e limite 2 por rodada; as Formas que ganham
 * ou gastam Anéis declaram o mesmo nome ("Anéis") em `resource` e em `cost.extras`. Os dados "por Anel" (1d6 a 1d10 de
 * dano extra na 4ª e na 8ª) usam `perUnit: { unit: 'anel' }`. Reduções que se combinam (aplica-se a maior) e
 * Resistências ficam em pendência.
 */
import {
    buff,
    dmg,
    extra,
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

export const KEY = 'tartaruga';
export const FILE = 'Respiração da Tartaruga.md';
/** Nome do recurso de Anéis: o mesmo na passiva, nos ganhos e nos gastos das Formas. */
const ANEIS = 'Anéis';
/** Linhas que não viram Item: frontmatter e introdução (1-13). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 13,
        kind: 'introducao',
        title: 'Frontmatter e introdução da Respiração da Tartaruga',
    },
]);
const REACAO = manobra('Reação', 'one', ['reação']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
/** Condições que a Zona e a Corrente Ancestral removem (Sangramento a Atordoamento; fadigas a partir do N3). */
const CONDICOES_ELEGIVEIS = [
    'sangramento',
    'hemorragia',
    'envenenado',
    'em_chamas',
    'derrubado',
    'desequilibrado',
    'desorientado',
    'atordoado',
];
const FADIGAS = ['fadiga_corporal', 'fadiga_mental', 'fadiga_espiritual'];
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Anéis da Carapaça',
        sheet: 'L15-L33',
        kind: 'passiva',
        order: 1,
        src: 'L17;L19;L21;L23;L25;L27;L29;L31;L33',
        limits: {
            perRound: 2,
        },
        resources: [
            recursoPassiva({
                name: ANEIS,
                unit: 'Anel',
                cap: 5,
                gains: [
                    ganho('bloqueio', 1, {
                        condition: 'impede ou assume um ataque contra um aliado (L21)',
                    }),
                    ganho('uso', 1, {
                        condition: 'remove uma condição negativa de aliado com uma Forma (L21)',
                    }),
                ],
                losses: [perda('combate', 'ao final do combate ou ao ficar Inconsciente (L33)')],
                tiers: [
                    patamar(3, {
                        buff: [
                            buff('esquiva', 1, {
                                target: 'aliado',
                                duration: 'enquanto-area',
                                condition: 'aliados em até 3m (L29)',
                            }),
                            buff('bloqueio', 1, {
                                target: 'aliado',
                                duration: 'enquanto-area',
                                condition: 'aliados em até 3m (L29)',
                            }),
                        ],
                        note: 'L29',
                    }),
                    patamar(5, {
                        note: 'permite ativar o Estado Supremo Genbu (L31)',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L23: a 1ª, a 4ª e a 6ª Formas também podem conceder Anéis conforme suas descrições (ver os níveis desses Itens).',
            'L25: não concede vários Anéis por uma mesma ocorrência; o limite de 2 por rodada está em limits.perRound.',
            'L27: +1 de Redução de Dano físico por Anel acumulado, até +5, contra Cortante, Perfurante e Concussão: escala por Anel sem campo de RD por unidade.',
        ],
    }),
    passiva({
        name: 'Estado Supremo - Genbu',
        sheet: 'L35-L58',
        kind: 'estado',
        order: 2,
        src: 'L39;L41;L43;L45;L47;L49;L51;L53;L56',
        states: [
            {
                name: 'Genbu',
                effects: [
                    buff('rd', 0, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'turno',
                        turnsAttr: 'FDV',
                        condition:
                            'Redução de Dano física igual à FDV enquanto ativo (L51); até o máximo de 3 turnos (L45)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L41: Requisito de 5 Anéis, consumidos pela ativação (L43).',
            'L45: Resistência a Cortante, Perfurante e Concussão (dano reduzido à metade) para si e aliados em até 6 m, durante FDV turnos (máximo 3): Resistência sem campo no contrato.',
            'L49: enquanto ativo não pode usar Esquiva, mas pode Bloquear: restrição de Defesa sem campo.',
            'L53: não pode ativar outro Genbu enquanto o atual durar.',
            'L56: a RD de Genbu não se acumula com a RD dos Anéis; aplica-se o maior valor (regra de não acumulação sem campo).',
            'L58: ao término normal recupera 2d6 de PDR, respeitando o máximo; se ficar Inconsciente antes, perde a recuperação (recuperação de PDR sem campo de término).',
        ],
    }),
    passiva({
        name: 'Regras Gerais',
        sheet: 'L302-L320',
        kind: 'regra',
        order: 3,
        src: 'L304;L306;L308;L310;L312;L314;L316;L318;L320',
        unresolved: [
            'L304: Redução de Dano subtrai o valor indicado; reduções de Anéis, Genbu e Formas não se somam (aplica-se a maior).',
            'L306: Resistência reduz à metade o dano final do tipo protegido, depois de aplicada a RD válida.',
            'L308: Concussão é o principal dano ofensivo da Tartaruga.',
            'L310-L316: Derrubado, Desequilibrado (−2 na próxima Defesa), Restrição de Movimentos (sem deslocamento nem Ação de Movimento) e Atordoamento (perde o turno).',
            'L318: 1 Reação por rodada, independentemente da quantidade de Formas defensivas.',
            "L320: Acertos Críticos seguem as regras gerais do Night Assassin's V2.5.1.",
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Casco que Absorve o Mar: Reação; +2 a +5 + FDV em Bloqueio; 1 a 4 PDR; N3-N4 próximo Bloqueio +1/+2; 1 Anel por Bloqueio que anula o dano (1 por rodada). */
    forma({
        ordinal: 1,
        itemKey: 'tartaruga.1',
        groupKey: '',
        catalogId: '',
        name: 'Casco que Absorve o Mar',
        nameJp: 'Ichi no Kata - Umi o Suikōmu Kōra',
        sheet: `${FILE}:L62-L80`,
        maneuver: REACAO,
        levels: [
            ['L70', 1, 2],
            ['L72', 2, 3],
            ['L74', 3, 4],
            ['L76', 4, 5],
        ].map(([line, pdr, bonus], i) =>
            nivel(i + 1, `${line};L66;L68;L78;L80`, 'reacao-bloqueio', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('bloqueio', bonus, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'ataque',
                        condition: '+FDV no Bloqueio (L70-L76)',
                    }),
                    ...(i === 2
                        ? [
                              buff('bloqueio', 1, {
                                  target: 'self',
                                  duration: 'proximo-ataque',
                                  condition:
                                      'próximo Bloqueio após um Bloqueio bem-sucedido, até o início do próximo turno (L74)',
                              }),
                          ]
                        : []),
                    ...(i === 3
                        ? [
                              buff('bloqueio', 2, {
                                  target: 'self',
                                  duration: 'proximo-ataque',
                                  stacking: 'substitui',
                                  condition:
                                      'o benefício no próximo Bloqueio passa a +2, substituindo o +1 (L76)',
                              }),
                          ]
                        : []),
                ],
                resource: [
                    recurso(ANEIS, {
                        target: 'self',
                        gain: 1,
                        when: 'bloqueio',
                        condition:
                            'Bloqueio que impede completamente o dano, mesmo se o ataque era contra o próprio praticante (L78)',
                    }),
                ],
                limits: {
                    perRound: 1,
                },
            })
        ),
    }),
    /* 2º Barreira das Correntes Profundas: Reação; redireciona ataque à distância de aliado; FDV a FDV + 3 no Bloqueio; 2 a 5 PDR; 1 Anel por interposição efetiva. */
    forma({
        ordinal: 2,
        itemKey: 'tartaruga.2',
        catalogId: '',
        name: 'Barreira das Correntes Profundas',
        nameJp: 'Ni no Kata - Shinkai no Nagare no Kekkai',
        sheet: `${FILE}:L84-L102`,
        maneuver: REACAO,
        levels: [
            ['L92', 2, 0],
            ['L94', 3, 1],
            ['L96', 4, 2],
            ['L98', 5, 3],
        ].map(([line, pdr, bonus], i) =>
            nivel(i + 1, `${line};L88;L90;L100;L102`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('bloqueio', bonus, {
                        attr: 'FDV',
                        target: 'self',
                        duration: 'ataque',
                        condition: 'Bloqueio do ataque redirecionado: +FDV (+ número do nível)',
                    }),
                    ...(i === 3
                        ? [
                              buff('acerto', 2, {
                                  target: 'aliado',
                                  duration: 'proximo-ataque',
                                  condition:
                                      'se Bloquear com sucesso, +2 no próximo Acerto contra o agressor até o fim do próximo turno (L98)',
                              }),
                          ]
                        : []),
                ],
                range: {
                    m: 3,
                    target: 'aliado',
                },
                resource: [
                    recurso(ANEIS, {
                        target: 'self',
                        gain: 1,
                        when: 'uso',
                        condition: 'interposição efetiva (L102)',
                    }),
                ],
                unresolved: [
                    'L92: redireciona para si o ataque à distância dirigido a aliado a até 3 m: interposição sem campo no contrato.',
                    'L100: o aliado deixa de receber o ataque; se o Bloqueio falhar, o praticante recebe o dano e aplica suas proteções válidas.',
                ],
            })
        ),
    }),
    /* 3º Braço que Sustenta o Céu: Reação; assume o ataque do aliado adjacente; RD em VIT e FDV; 2 a 5 PDR; 1 Anel por interposição; não reduz Trovejante. */
    forma({
        ordinal: 3,
        itemKey: 'tartaruga.3',
        catalogId: '',
        name: 'Braço que Sustenta o Céu',
        nameJp: 'San no Kata - Ochiru Sora o Sasaeru Ude',
        sheet: `${FILE}:L106-L128`,
        maneuver: REACAO,
        levels: [
            ['L114', 2, ['VIT', 'FDV'], 0],
            ['L116', 3, ['VIT', 'FDV'], 3],
            ['L118', 4, ['VIT', 'VIT', 'FDV', 'FDV'], 0],
            ['L120', 5, ['VIT', 'VIT', 'FDV', 'FDV'], 4],
        ].map(([line, pdr, attrs, extraRd], i) =>
            nivel(i + 1, `${line};L110;L112;L122;L124;L126;L128`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    ...attrs.map((attr) =>
                        buff('rd', 0, {
                            attr,
                            target: 'self',
                            duration: 'ataque',
                            condition: 'Redução de Dano por termo de VIT ou FDV (L114-L120)',
                        })
                    ),
                    ...(extraRd > 0
                        ? [
                              buff('rd', extraRd, {
                                  target: 'self',
                                  duration: 'ataque',
                                  condition: 'valor fixo da redução (+3 no N2, +4 no N4)',
                              }),
                          ]
                        : []),
                    ...(i === 3
                        ? [
                              buff('defesa', 2, {
                                  target: 'aliado',
                                  duration: 'rodada',
                                  condition:
                                      'aliado também recebe +2 em Defesa até o fim da rodada (L120)',
                              }),
                          ]
                        : []),
                ],
                range: {
                    m: null,
                    target: 'aliado',
                },
                resource: [
                    recurso(ANEIS, {
                        target: 'self',
                        gain: 1,
                        when: 'uso',
                        condition: 'interposição (L126)',
                    }),
                ],
                unresolved: [
                    'L122: o aliado não sofre o ataque; o praticante recebe o dano restante após a redução.',
                    'L124: a RD desta Forma não se acumula com a RD dos Anéis ou de Genbu; aplica-se o maior valor (regra de não acumulação sem campo; as entradas de RD somam entre si).',
                    'L128: não reduz danos que ignorem Redução de Dano, como o Trovejante.',
                ],
            })
        ),
    }),
    /* 4º Corrente da Pedra que Ancora: Ataque em área; Concussão 2d6 a 3d10 + dados por Anel; FOR CD 10 + FDV; 3 a 7 PDR; 1 Anel com 2 ou mais inimigos que falham. */
    forma({
        ordinal: 4,
        itemKey: 'tartaruga.4',
        groupKey: '',
        catalogId: '',
        name: 'Corrente da Pedra que Ancora',
        nameJp: 'Shi no Kata - Kakeru Ishi no Nagare',
        sheet: `${FILE}:L132-L162`,
        maneuver: ATAQUE,
        levels: [
            ['L140', 3, '2d6', '1d6', 3],
            ['L142', 4, '2d8', '1d8', 3],
            ['L144', 5, '3d8', '1d8', 4.5],
            ['L146', 7, '3d10', '1d10', 4.5],
        ].map(([line, pdr, die, anelDie, raio], i) =>
            nivel(
                i + 1,
                i < 2
                    ? `${line};L136;L138;L148;L150;L152;L154;L158;L160;L162`
                    : `${line};L136;L138;L148;L150;L152;L156;L158;L160;L162`,
                'ataque-area',
                {
                    cost: {
                        pdr,
                    },
                    area: {
                        shape: 'circulo',
                        radius: raio,
                        length: null,
                        maxTargets: null,
                        includesAllies: false,
                        turns: null,
                    },
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        perAttackRoll: true,
                    },
                    damage: [
                        dmg(die, {
                            type: 'Concussão',
                            scope: 'area',
                            when: 'acerto',
                        }),
                        dmg(anelDie, {
                            type: 'Concussão',
                            scope: 'area',
                            when: 'acerto',
                            perUnit: {
                                unit: 'anel',
                                attr: '',
                                min: 0,
                                max: 3,
                            },
                        }),
                    ],
                    apply: [
                        status(i < 2 ? 'desequilibrado' : 'restricao', {
                            duration: {
                                turns: null,
                                until: 'proximo-turno',
                            },
                            condition: 'falha-no-teste',
                            test: teste(
                                'FOR',
                                {
                                    base: 10,
                                    attrs: ['FDV'],
                                },
                                {
                                    onSuccess: 'nada',
                                    onFail: 'status',
                                    once: 'nenhum',
                                    who: 'alvo',
                                }
                            ),
                        }),
                    ],
                    buff:
                        i < 2
                            ? [
                                  buff('deslocamento', -3, {
                                      target: 'alvo',
                                      duration: 'turno',
                                      when: 'falha-no-teste',
                                      condition: 'Deslocamento reduzido em 3 m na falha (L154)',
                                  }),
                              ]
                            : [],
                    resource: [
                        recurso(ANEIS, {
                            target: 'self',
                            gain: 1,
                            when: 'falha-no-teste',
                            condition: 'dois ou mais inimigos atingidos e falhando no teste (L160)',
                        }),
                    ],
                    unresolved: [],
                }
            )
        ),
        unresolved: [
            'L150: o praticante faz uma rolagem de Acerto contra cada inimigo na área (Defesa presumida: a ficha não diz contra qual Defesa).',
            'L158: aliados na área ficam protegidos de Derrubado e Empurrado até o início do próximo turno do praticante (proteção sem campo).',
        ],
    }),
    /* 5º Escudo que Devolve a Tempestade: Reação; exige 1 a 3 Anéis; RD em VIT e FDV; reflete metade do dano impedido; 3 a 6 PDR. */
    forma({
        ordinal: 5,
        itemKey: 'tartaruga.5',
        groupKey: '',
        catalogId: '',
        name: 'Escudo que Devolve a Tempestade',
        nameJp: 'Go no Kata - Arashi o Kaeshita Tate',
        sheet: `${FILE}:L166-L188`,
        maneuver: REACAO,
        levels: [
            ['L174', 3, 1, ['VIT', 'FDV'], 0],
            ['L176', 4, 2, ['VIT', 'FDV', 'FDV'], 0],
            ['L178', 5, 3, ['VIT', 'VIT', 'FDV', 'FDV'], 0],
            ['L180', 6, 3, ['VIT', 'VIT', 'FDV', 'FDV'], 4],
        ].map(([line, pdr, aneis, attrs, extraRd], i) =>
            nivel(i + 1, `${line};L170;L172;L182;L184;L186;L188`, 'reacao-contra-ataque', {
                cost: {
                    pdr,
                },
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: `${ANEIS}:${aneis}`,
                    },
                ],
                buff: [
                    ...attrs.map((attr) =>
                        buff('rd', 0, {
                            attr,
                            target: 'self',
                            duration: 'ataque',
                            condition: 'Redução de Dano por termo de VIT ou FDV (L174-L180)',
                        })
                    ),
                    ...(extraRd > 0
                        ? [
                              buff('rd', extraRd, {
                                  target: 'self',
                                  duration: 'ataque',
                                  condition: 'valor fixo da redução (+4 no N4)',
                              }),
                          ]
                        : []),
                ],
                damage: [
                    dmg('', {
                        type: 'Concussão',
                        scope: 'contra-ataque',
                        when: 'sempre',
                    }),
                ],
                unresolved: [
                    'L184: a reflexão causa Dano de Concussão igual à metade do dano efetivamente impedido, arredondada para baixo; valor refletido sem campo (o dano acima tem valor zero).',
                    'L182: a Reação é declarada após o Acerto inimigo e antes da aplicação do dano (ordem de Reação sem campo).',
                    'L186: funciona contra ataques físicos de agressores a até 3 m.',
                    'L188: a RD da Forma não se acumula com a RD dos Anéis ou de Genbu; a reflexão não gera outra reflexão.',
                ],
            })
        ),
    }),
    /* 6º Corrente Ancestral da Carapaça: Especial; remove condições negativas de aliado (N1 e N2 adjacente; N3 e N4 a 3 m); 2 Anéis ao remover; 3 a 7 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'tartaruga.6',
        groupKey: '',
        catalogId: '',
        name: 'Corrente Ancestral da Carapaça',
        nameJp: 'Roku no Kata - Kōra no Sosen no Nagare',
        sheet: `${FILE}:L192-L214`,
        maneuver: ESPECIAL,
        levels: [
            ['L200', 3],
            ['L202', 4],
            ['L204', 5],
            ['L206', 7],
        ].map(([line, pdr], i) =>
            nivel(i + 1, `${line};L196;L198;L208;L210;L212`, 'texto', {
                cost: {
                    pdr,
                },
                remove: i < 2 ? CONDICOES_ELEGIVEIS : [...CONDICOES_ELEGIVEIS, ...FADIGAS],
                resource: [
                    recurso(ANEIS, {
                        target: 'self',
                        gain: 2,
                        when: 'uso',
                        condition: 'quando a utilização remove pelo menos uma condição (L214)',
                    }),
                ],
                unresolved: [
                    `${line}: ${i < 2 ? (i === 0 ? 'remove 1' : 'remove até 2') : 'remove todas as elegíveis'} condições de aliado e o praticante as recebe até o fim do próximo turno${i === 3 ? ', ou sem sofrer seus efeitos no N4' : ''}: transferência de condição sem campo (a remoção está em remove; a transferência não).`,
                ],
            })
        ),
        unresolved: [
            'L208: condições elegíveis: Sangramento, Hemorragia, Envenenamento, Em Chamas, Derrubado, Desequilibrado, Desorientado e Atordoamento; a partir do N3, também as Fadigas (Corporal, Mental e Espiritual).',
            'L212: não remove Exaustão, Dano de Ferida, Morte ou condições permanentes.',
        ],
    }),
    /* 7º A Pedra que Não Deixa Passar: Reação; impede Derrubado ou Empurrado (e, no N2 a N4, Restrição, Atordoamento ou Paralisia) de aliado; 1 Anel por condição impedida; 2 a 5 PDR. */
    forma({
        ordinal: 7,
        itemKey: 'tartaruga.7',
        groupKey: '',
        catalogId: '',
        name: 'A Pedra que Não Deixa Passar',
        nameJp: 'Shichi no Kata - Tōsanai Ishi',
        sheet: `${FILE}:L218-L236`,
        maneuver: REACAO,
        levels: [
            ['L226', 2, ['derrubado']],
            ['L228', 3, ['derrubado', 'restricao']],
            ['L230', 4, ['derrubado', 'restricao', 'atordoado', 'paralisado']],
            ['L232', 5, ['derrubado', 'restricao', 'atordoado', 'paralisado']],
        ].map(([line, pdr, imunidades], i) =>
            nivel(i + 1, `${line};L222;L224;L234;L236`, 'utilidade', {
                cost: {
                    pdr,
                },
                immunity: imunidades,
                range: {
                    m: 3,
                    target: 'aliado',
                },
                resource: [
                    recurso(ANEIS, {
                        target: 'self',
                        gain: 1,
                        when: 'uso',
                        condition: 'impede efetivamente uma condição de aliado (L236)',
                    }),
                ],
                unresolved: [
                    i === 3
                        ? 'L232: no N4, se o mesmo ataque também afetar o praticante, ele faz FOR ou VIT contra a CD original para evitar a condição em si mesmo (CD original sem campo).'
                        : `${line}: o impedimento de Empurrado (movimento forçado) não tem status no contrato.`,
                ],
            })
        ),
        unresolved: [
            'L234: a técnica impede a condição selecionada, mas não anula o dano do ataque.',
        ],
    }),
    /* 8º Palma do Trovão Silencioso: Completa; exige 3 Anéis; N2 a N4 Concussão 3d8 a 5d10 + dados por Anel consumido (1 a 5 Anéis gastos); VIT contra CD 10 + FDV; 5 a 9 PDR. */
    forma({
        ordinal: 8,
        itemKey: 'tartaruga.8',
        groupKey: '',
        catalogId: '',
        name: 'Palma do Trovão Silencioso',
        nameJp: 'Hachi no Kata - Shizuka na Kaminari no Te',
        sheet: `${FILE}:L240-L268`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L250'),
            ...[
                ['L252', 5, '3d8', '1d8', 3, 2],
                ['L254', 7, '4d8', '1d10', 4, 3],
                ['L256', 9, '5d10', '1d10', 5, 4],
            ].map(([line, pdr, die, anelDie, maxAneis, ignora], i) =>
                nivel(i + 2, `${line};L244;L246;L248;L258;L260;L262;L264;L266;L268`, 'ataque', {
                    cost: {
                        pdr,
                        extras: [extra('recurso', 1, 'uso', ANEIS, { max: maxAneis })],
                    },
                    requires: [
                        {
                            kind: 'recurso-minimo',
                            value: `${ANEIS}:3`,
                        },
                    ],
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                    },
                    damage: [
                        dmg(die, {
                            type: 'Concussão',
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                        dmg(anelDie, {
                            type: 'Concussão',
                            scope: 'alvo',
                            when: 'acerto',
                            perUnit: {
                                unit: 'anel',
                                attr: '',
                                min: 1,
                                max: maxAneis,
                            },
                        }),
                    ],
                    apply: [
                        status('derrubado', {
                            test: teste(
                                'VIT',
                                {
                                    base: 10,
                                    attrs: ['FDV'],
                                },
                                {
                                    onSuccess: 'nada',
                                    onFail: 'status',
                                    once: 'nenhum',
                                    who: 'alvo',
                                }
                            ),
                            condition: 'falha-no-teste',
                        }),
                    ],
                    unresolved: [
                        `${line}: ignora ${ignora} ponto(s) de RD física (ignorar parte da RD sem campo no dano).`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L260: após o Acerto, o alvo faz VIT contra CD 10 + FDV do praticante; falha: Derrubado (L262).',
            'L264: falha por 5 ou mais, nos Níveis 3 e 4, também causa Atordoamento por 1 turno (a falha de 5 ou mais é condição sem campo; aplicada aqui como falha no teste).',
            'L268: o tipo é Concussão; apesar do nome, não causa Dano Trovejante.',
        ],
    }),
    /* 9º A Tartaruga que Carrega o Mundo: Completa; exige 3 Anéis (não consumidos); N1 e N2 não é possível; N3 Zona de 6 m e N4 +2 em Esquiva e Bloqueio; 8 a 9 PDR. */
    forma({
        ordinal: 9,
        itemKey: 'tartaruga.9',
        groupKey: '',
        catalogId: '',
        name: 'A Tartaruga que Carrega o Mundo dos Caçadores',
        nameJp: 'Ku no Kata - Karyūdotachi no Sekai o Seou Kame',
        sheet: `${FILE}:L272-L298`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L282'),
            gap(2, 'L284'),
            nivel(3, 'L286;L276;L278;L290;L292;L296;L298', 'utilidade', {
                cost: {
                    pdr: 8,
                },
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: `${ANEIS}:3`,
                    },
                ],
                unresolved: [
                    'L286: Zona de Proteção de 6 m; aliados na área recebem +1 em testes de resistência (resistência sem campo no contrato).',
                    'L286: aliados na área reduzem em 1 PDR o custo de uma Forma por turno (uma vez por aliado a cada turno, sem custo abaixo de 1 PDR, L294).',
                ],
            }),
            nivel(4, 'L288;L276;L278;L290;L292;L296;L298', 'utilidade', {
                cost: {
                    pdr: 9,
                },
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: `${ANEIS}:3`,
                    },
                ],
                buff: [
                    buff('esquiva', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'aliados na Zona (L288)',
                    }),
                    buff('bloqueio', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'aliados na Zona (L288)',
                    }),
                ],
                unresolved: [
                    'L288: mantém os efeitos do N3; o bônus de resistência sobe para +2 (resistência sem campo no contrato).',
                    'L294: redução de custo de 1 PDR por aliado a cada turno (mantida do N3).',
                ],
            }),
        ],
        unresolved: [
            'L290: duração de FDV turnos, até o máximo de 3 turnos (duração por atributo com teto, sem campo de teto).',
            'L292: os Anéis são necessários para ativar, mas não são consumidos.',
            'L296: a Zona acompanha o praticante e termina se ele ficar Inconsciente.',
            'L298: não pode ser mantida junto com o Estado Supremo Genbu; a Zona protege aliados, não impede inimigos de entrar ou sair.',
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (sem combinações na ficha) */
export const COMBOS = Object.freeze([]);
