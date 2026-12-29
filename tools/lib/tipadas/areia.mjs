/**
 * Respiração da Areia, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Areia.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Penalidades com sinal negativo (1d4 da Tempestade), percentuais de dano (30%, 50%, 70%), Mumificação
 * (estado com acúmulos por alvo, passiva própria), amputação e ocultação vão para `unresolved` com a linha.
 */
import { buff, dmg, forma, ganho, gap, manobra, nivel, passiva, patamar, recurso, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'areia';
export const FILE = 'Respiração da Areia.md';
/** Linhas que não viram Item: frontmatter (1-11) e introdução com a estrutura das técnicas (12-24). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Areia',
    },
    {
        from: 12,
        to: 24,
        kind: 'introducao',
        title: 'Introdução da Respiração da Areia',
    },
]);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const UNICA = manobra('Única', 'one', ['única']);
/** Nome do recurso de Mumificação: o mesmo na passiva e nos ganhos do 9º Estilo. */
const ACUMULOS = 'Acúmulos de Mumificação';
/** Passiva: a Mumificação (status do 9º Estilo, L216-L225) é um estado com acúmulos por alvo, não um Item de Forma. */
export const PASSIVAS = [
    passiva({
        name: 'Mumificação',
        sheet: 'L216-L225',
        kind: 'estado',
        order: 1,
        src: 'L218;L220;L221;L222;L223;L225',
        resources: [
            recursoPassiva({
                name: ACUMULOS,
                unit: 'Acúmulo',
                cap: null,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'ataque bem-sucedido enquanto a Calamidade do Faraó estiver ativa, no Nível 3 (L211)',
                    }),
                    ganho('acerto', 2, {
                        condition:
                            'ataque bem-sucedido enquanto a Calamidade do Faraó estiver ativa, no Nível 4 (L212)',
                    }),
                ],
                tiers: [
                    patamar(2, {
                        apply: [status('restricao', { condition: 'sempre' })],
                        note: 'Restrição de Movimentos e sem Bloqueio (L220)',
                    }),
                    patamar(4, {
                        note: '2 Pontos de Exaustão, aplicados ao atingir o quarto acúmulo e não a cada ataque (L221)',
                    }),
                    patamar(6, {
                        apply: [status('vulneravel', { condition: 'sempre' })],
                        note: 'sem Esquiva ou Bloqueio contra o próximo ataque direcionado (L222); execução instantânea com Dano Necrótico ou dano acima de VIT × 10 (L223)',
                    }),
                ],
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L223: execução instantânea com Dano Necrótico ou dano total acima de VIT × 10: o alvo morre sem testes (condição de morte sem campo de execução).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Areia Movediça: Ataque (Acerto contra Esquiva; Bloqueio não); Restrição de Movimentos até o início do próximo turno; +30% a +70% de dano; N4 Vulnerável (dobro). */
    forma({
        ordinal: 1,
        itemKey: 'areia.1',
        catalogId: 'areia_01',
        name: 'Areia Movediça',
        nameJp: 'Ichi no Kata - Ryūsa',
        sheet: `${FILE}:L26-L46`,
        maneuver: ATAQUE,
        levels: [
            ['L36', 3, 'Aumenta em 30% o dano dos ataques que acertarem (L36).'],
            ['L38', 3, 'O dano adicional aumenta para 50% (L38).'],
            ['L40', 4, 'O dano adicional aumenta para 70% (L40).'],
            ['L42', 4, 'Restrição de Movimentos e Vulnerável; ataques bem-sucedidos causam o dobro do dano (L42).'],
        ].map(([line, pdr, texto], i) =>
            nivel(i + 1, `${line};L34;L44;L46`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'esquiva',
                },
                apply: [
                    status('restricao', {
                        duration: {
                            turns: null,
                            until: 'proximo-turno',
                        },
                        condition: 'acerto',
                    }),
                    ...(i === 3
                        ? [
                              status('vulneravel', {
                                  duration: {
                                      turns: null,
                                      until: 'proximo-turno',
                                  },
                                  condition: 'acerto',
                              }),
                          ]
                        : []),
                ],
                unresolved: [
                    `${texto} Percentual ou dobro sobre o dano do ataque, arredondado para cima (L46): sem campo de multiplicador no contrato.`,
                ],
            })
        ),
        unresolved: [
            'L34: Bloqueio não pode ser usado contra esta técnica: a restrição de Defesa não tem campo; o Acerto só testa Esquiva.',
            'L44: os efeitos duram até o início do próximo turno do praticante (duração por turno do usuário, sem campo de "turno do praticante").',
            'L46: a Vulnerabilidade não impede as Defesas que o inimigo ainda puder realizar (regra de Defesa sem campo).',
        ],
    }),
    /* 2º Caixão de Areia: Especial; 2d6 a 8d6 + FDV de Concussão no alvo; sem rolagem de Acerto nem de resistência. */
    forma({
        ordinal: 2,
        itemKey: 'areia.2',
        catalogId: 'areia_02',
        name: 'Caixão de Areia',
        nameJp: 'Ni no Kata - Sandobokkusu',
        sheet: `${FILE}:L50-L63`,
        maneuver: ESPECIAL,
        levels: [
            ['L58', 2, '2d6'],
            ['L59', 3, '3d6'],
            ['L60', 4, '5d6'],
            ['L61', 4, '8d6'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L54;L56;L63`, 'ataque', {
                cost: {
                    pdr,
                },
                damage: [
                    dmg(die, {
                        type: 'Concussão',
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
            })
        ),
        unresolved: [
            'L63: a técnica não estabelece rolagem de Acerto nem resistência específica para evitar o esmagamento: o dano é automático (regra de Defesa sem campo).',
        ],
    }),
    /* 3º Poeira de Hórus: Ataque (Esquiva; Bloqueio não); 3 turnos; ataque que supera a Defesa em 3 causa amputação com dano extra. */
    forma({
        ordinal: 3,
        itemKey: 'areia.3',
        catalogId: 'areia_03',
        name: 'Poeira de Hórus',
        nameJp: 'San no Kata - Horusudasuto',
        sheet: `${FILE}:L67-L88`,
        maneuver: ATAQUE,
        levels: [
            ['L81', 2, '2d4'],
            ['L82', 3, '2d8'],
            ['L83', 3, '4d6'],
            ['L84', 4, '4d8'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L73;L79;L86`, 'dano-proximo-ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'esquiva',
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
        unresolved: [
            'L75: Bloqueio não pode ser usado contra a aplicação inicial: o Acerto só testa Esquiva (regra de Defesa sem campo).',
            'L77: a areia permanece ativa durante 3 turnos: duração em turnos do alvo sem status no contrato.',
            'L79: ataque do praticante ou de aliado que supera a Defesa do inimigo em 3 ou mais causa a amputação do braço, com o dano indicado: condição de Defesa + 3 não tipada.',
            'L86: o braço é escolhido na ativação; após a amputação a areia deixa de agir sobre o membro: escolha de membro sem campo.',
            'L88: a amputação é ferimento permanente, pelas regras de ferimento da mesa: sem status de amputação no contrato.',
            'L81-L84: o tipo do dano adicional não é dito na ficha (tipo indefinido).',
        ],
    }),
    /* 4º Tempestade de Areia: Ataque; custo fixo 6 PDR; penalidade de 1d4 em Esquiva e Bloqueio por FDV turnos; ocultação; dissipação. */
    forma({
        ordinal: 4,
        itemKey: 'areia.4',
        catalogId: 'areia_04',
        name: 'Tempestade de Areia',
        nameJp: 'Shi no Kata - Sunaarashi',
        sheet: `${FILE}:L92-L110`,
        maneuver: ATAQUE,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L98;L100;L104;L106;L108', 'texto', {
                cost: {
                    pdr: 6,
                },
                unresolved: [
                    'Tempestade de Areia: penalidade, ocultação e dissipação sem campo no contrato; ver pendências do Item (L102-L110).',
                ],
            })
        ),
        unresolved: [
            'L102: o alvo recebe penalidade de 1d4 em Esquiva e Bloqueio durante um número de turnos igual à FDV do praticante; a penalidade é negativa e é fixada na ativação (sinal e dado de penalidade sem campo).',
            'L104: a tempestade tem 15 m de diâmetro e acompanha o inimigo afetado: área móvel sem campo.',
            'L106: enquanto o praticante estiver na tempestade, fica Invisível; ataques padrão e de alvo único contra ele falham, ataques em área ainda acertam (invisibilidade do próprio usuário sem campo).',
            'L108: a tempestade termina no fim da duração ou se o inimigo causar, em um único ataque, dano igual ou superior a 10 + VIT do praticante: término por dano sem campo.',
            'L110: a penalidade defensiva de 1d4 é determinada na ativação e permanece durante toda a duração (ver L102): dado de penalidade fora dos dados tipados.',
        ],
    }),
    /* 5º Ira do Deserto: Especial; Requisito Nível 2; custo fixo 5 PDR; INT contra CD 12 + FDV; miragem de 2 turnos com crítico em 17 a 20; sinergia de PDR temporário. */
    forma({
        ordinal: 5,
        itemKey: 'areia.5',
        catalogId: 'areia_05',
        name: 'Ira do Deserto',
        nameJp: 'Go no Kata - Sabaku no Ikari',
        sheet: `${FILE}:L114-L136`,
        maneuver: ESPECIAL,
        levelsShared: true,
        levels: [
            gap(1, 'L120'),
            ...[2, 3, 4].map((n) =>
                nivel(n, 'L122;L118;L124;L126;L128;L130;L132;L134;L136', 'ataque-teste-alvo', {
                    cost: {
                        pdr: 5,
                    },
                    test: teste(
                        'INT',
                        {
                            base: 12,
                            attrs: ['FDV'],
                        },
                        {
                            onSuccess: 'nada',
                            onFail: 'status',
                            once: 'por-ativacao',
                            who: 'alvo',
                        }
                    ),
                })
            ),
        ],
        unresolved: [
            'L120: Requisito de Nível 2 de Respiração ou superior: o Nível 1 não é possível (lacuna por requisito).',
            'L128: durante a miragem, Acertos Críticos com resultado natural de 17 a 20 nas rolagens de Acerto do praticante: crítico ampliado sem duração no contrato.',
            'L130: sinergia: durante a miragem, 5 PDR temporários a cada aliado de Respiração compatível, até o Nível de Respiração: PDR temporário sem campo.',
            'L132: os PDR temporários desaparecem quando a miragem terminar.',
            'L134: Respirações de sinergia: Névoa, Vento e Sol.',
            'L136: quem vence o teste de INT fica imune a nova Ira do Deserto por 12 horas (prazo fora de combate, sem campo).',
        ],
    }),
    /* 6º Clima Rarefeito: Especial; custo fixo 3 PDR; localiza inimigos em 1 km; +3 em caça ou procura de Onis. */
    forma({
        ordinal: 6,
        itemKey: 'areia.6',
        catalogId: 'areia_06',
        name: 'Clima Rarefeito',
        nameJp: 'Roku no Kata - Mezurashi Tenki',
        sheet: `${FILE}:L140-L154`,
        maneuver: ESPECIAL,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L146;L148;L150;L152;L154', 'texto', {
                cost: {
                    pdr: 3,
                },
                unresolved: [
                    'Clima Rarefeito: percepção de inimigos e bônus de caça sem campo no contrato; ver pendências do Item (L150-L154).',
                ],
            })
        ),
        unresolved: [
            'L150: percebe a posição de inimigos em até 1 quilômetro: alcance de percepção sem campo.',
            'L152: +3 em testes de caça ou procura de Onis: perícia de teste não tipada no contrato.',
            'L154: a técnica localiza presenças, mas não revela características, habilidades ou intenções (limite de informação, sem campo).',
        ],
    }),
    /* 7º Portal de Anúbis: Reação; N1 não é possível; N2 a N4 anulam um Kekkijutsu inimigo direcionado ao praticante; N4 recupera 1 PDR após anular. */
    forma({
        ordinal: 7,
        itemKey: 'areia.7',
        catalogId: 'areia_07',
        name: 'Portal de Anúbis',
        nameJp: 'Shichi no Kata - Anubisu no Pōtaru',
        sheet: `${FILE}:L158-L171`,
        maneuver: REACAO,
        levels: [
            gap(1, 'L166'),
            nivel(2, 'L167;L164;L171', 'texto', {
                cost: {
                    pdr: 2,
                },
                unresolved: [
                    'L167: anula um Kekkijutsu inimigo direcionado ao praticante: anulação de Kekkijutsu sem campo no contrato.',
                    'L171: protege somente o usuário (efeitos sobre outros personagens permanecem); cada uso consome uma Reação e protege contra um Kekkijutsu declarado.',
                ],
            }),
            nivel(3, 'L168;L164;L171', 'texto', {
                cost: {
                    pdr: 1,
                },
                unresolved: [
                    'L168: igual ao Nível 2 (anulação de Kekkijutsu direcionado ao praticante, sem campo no contrato).',
                    'L171: protege somente o usuário e consome uma Reação por Kekkijutsu declarado (regra de Reação sem campo).',
                ],
            }),
            nivel(4, 'L169;L164;L171', 'recurso', {
                cost: {
                    pdr: 1,
                },
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 1,
                        when: 'sucesso-no-teste',
                        condition: 'após anular o Kekkijutsu com sucesso (L169)',
                    }),
                ],
                unresolved: [
                    'L169: a anulação de Kekkijutsu em si não tem campo no contrato; só o ganho de 1 PDR é tipado.',
                    'L171: protege somente o usuário e consome uma Reação por Kekkijutsu declarado (regra de Reação sem campo).',
                ],
            }),
        ],
    }),
    /* 8º Ampulheta do Caos: Única; Requisito Nível 2; custo fixo 6 PDR; dano extra de Concussão dentro da área; saída forçada acima de 7 + VIT. */
    forma({
        ordinal: 8,
        itemKey: 'areia.8',
        catalogId: 'areia_08',
        name: 'Ampulheta do Caos',
        nameJp: 'Hachi no Kata - Kaosu Sunadokei',
        sheet: `${FILE}:L175-L195`,
        maneuver: UNICA,
        levelsShared: true,
        levels: [
            gap(1, 'L181'),
            ...[2, 3, 4].map((n) =>
                nivel(n, 'L183;L185;L187;L189;L191;L193;L195', 'utilidade', {
                    cost: {
                        pdr: 6,
                    },
                    buff: [
                        buff('dano-arma', 0, {
                            target: 'self',
                            attrOpt: ['DEX', 'FOR'],
                            duration: 'ataque',
                            condition:
                                'dano adicional de Concussão igual à DEX ou FOR, à escolha, nos Ataques Padrão e técnicas ofensivas dentro da ampulheta (L189)',
                        }),
                    ],
                    unresolved: [
                        'Ampulheta do Caos: saída forçada e área sem campo no contrato; ver pendências do Item (L191-L195).',
                    ],
                })
            ),
        ],
        unresolved: [
            'L191: um golpe com dano superior a 7 + VIT expulsa o praticante da área e desfaz a ampulheta: término por dano sem campo.',
            'L195: não concede ataques adicionais nem altera o custo das demais Formas (regra de escopo sem campo).',
        ],
    }),
    /* 9º A Calamidade do Faraó: Especial; N1 e N2 não são possíveis; N3 e N4 por 6 turnos: +2 em Esquiva, acúmulos de Mumificação; 6 PDR. */
    forma({
        ordinal: 9,
        itemKey: 'areia.9',
        catalogId: 'areia_09',
        name: 'A Calamidade do Faraó',
        nameJp: 'Ku no Kata - Farao no Sainan',
        sheet: `${FILE}:L199-L225`,
        maneuver: ESPECIAL,
        levels: [
            gap(1, 'L209'),
            gap(2, 'L210'),
            ...[
                ['L211', 1],
                ['L212', 2],
            ].map(([line, acumulos], i) =>
                nivel(i + 3, `${line};L201;L205;L207;L211;L214;L216`, 'utilidade', {
                    cost: {
                        pdr: 6,
                    },
                    buff: [
                        buff('esquiva', 2, {
                            target: 'self',
                            duration: 'turno',
                            turns: 6,
                            condition: 'durante 6 turnos (L207); +2 em Esquiva (L211)',
                        }),
                    ],
                    resource: [
                        recurso(ACUMULOS, {
                            target: 'inimigo',
                            gain: acumulos,
                            when: 'acerto',
                        }),
                    ],
                    unresolved: [
                        `${line}: sofre 30% de dano adicional ao ser atingido, arredondado para cima (L214): percentual sobre o dano recebido sem campo.`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L225: os acúmulos são gerados por ataques enquanto a Calamidade estiver ativa (6 turnos, L207); os efeitos da Mumificação estão na passiva Mumificação.',
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (sem combinações na ficha) */
export const COMBOS = Object.freeze([]);
