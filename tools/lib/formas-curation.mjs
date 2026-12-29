/**
 * Curadoria da fase 1 (Formas como Itens), por Respiração. Só traz campos tipados que a ficha sustenta.
 *
 * Regras:
 * - Nível sem entrada aqui sai `mechanic: 'texto'` com o texto literal da ficha (nada se perde).
 * - Expressão de dano é completa (dados, tipo, acréscimos como FOR/FDV/DEX/por Cicatriz) ou fica vazia. Nunca fragmento.
 * - PDR vem da ficha (custo em negrito). `pdr: null` explícito só quando a ficha não dá custo por nível.
 * - Lacuna ("Não é possível utilizar") não recebe entrada: o gerador a marca como intencional pelo texto.
 * - Forma/variante/passiva/combo chaveados pela ordem da ficha (1º, 2º...), pela ordem da variante, ou pelo título.
 * - Só Vento e Chamas têm curadoria tipada nesta fase. As outras Respirações ficam em texto literal.
 */
const A = (damage, extra = {}) => ({
    mechanic: 'ataque',
    damage,
    ...extra,
});
const D = (damage, extra = {}) => ({
    mechanic: 'dano-extra-próximo-ataque',
    damage,
    ...extra,
});
const R = (buff, extra = {}) => ({
    mechanic: 'reação-defensiva',
    buff,
    ...extra,
});
const Z = (damage, extra = {}) => ({
    mechanic: 'zona',
    damage,
    ...extra,
});
const T = (damage, extra = {}) => ({
    mechanic: 'ataque-com-teste-prévio',
    damage,
    ...extra,
});
const levels = (...specs) => Object.fromEntries(specs.map((spec, i) => [i + 1, spec]));
const all4 = (spec) => levels(spec, spec, spec, spec);
const REVISAO_CHAMAS =
    'Coeficientes pendentes de auditoria de balanceamento: a própria ficha (Respiração das Chamas, linhas 362–370) diz que as fórmulas próprias ainda exigem essa auditoria.';
// Vento 1ª: custo variável ("Custo: Quantidade de PDR investida", mínimo 1, máximo 2× DEX). PDR nulo de propósito.
const VENTO_REDEMOINHO = levels(
    A('1d6 de Dano Cortante por PDR investido', {
        pdr: null,
    }),
    A('1d6 de Dano Cortante por PDR investido', {
        pdr: null,
    }),
    A('1d6 de Dano Cortante por PDR investido', {
        pdr: null,
    }),
    A('2d6 de Dano Cortante por PDR investido', {
        pdr: null,
    })
);
const VENTO_3D10 = all4(A('3d10 de Dano Cortante'));
const VENTO_MARTELO_CORTES = levels(
    {},
    {},
    A('4d12 de Dano Cortante por Cicatriz permanente (mínimo 4d12)'),
    A('6d12 de Dano Cortante por Cicatriz permanente (mínimo 6d12)')
);
const CURATION_LOTE_UM = {
    vento: {
        forms: {
            // 1º Redemoinho de Poeira: custo variável; 1ª Variação tem o dano por PDR investido.
            1: {
                levels: VENTO_REDEMOINHO,
                uncertain: [
                    'custo variável (PDR investido, mínimo 1, máximo 2× DEX): PDR nulo de propósito.',
                ],
                variants: [
                    {
                        levels: VENTO_REDEMOINHO,
                    },
                ],
            },
            // 2º Garras do Vento Puro: multiplicador sobre o dano da arma, não dado próprio.
            2: {
                levels: levels(
                    {},
                    D('dano da arma × 3'),
                    D('dano da arma × 4'),
                    D('(dano da arma + DEX) × 4')
                ),
            },
            // 3º Árvore da Tempestade Serena: 3d10 no Uso de Ataque; contra-ataques são Reação com dano próprio.
            3: {
                levels: VENTO_3D10,
                variants: [
                    {
                        levels: VENTO_3D10,
                    },
                    {
                        levels: levels(
                            R('', {
                                damage: '2d8 de Dano Cortante (contra-ataque)',
                            }),
                            R('', {
                                damage: '2d8 de Dano Cortante (contra-ataque)',
                            }),
                            R('', {
                                damage: '2d12 de Dano Cortante (contra-ataque)',
                            }),
                            R('', {
                                damage: '2d12 de Dano Cortante (contra-ataque)',
                            })
                        ),
                    },
                    {
                        levels: levels(
                            R('+1 Bloqueio', {
                                damage: '2d8 de Dano Cortante (contra-ataque, em caso de sucesso)',
                            }),
                            R('+2 Bloqueio', {
                                damage: '2d8 de Dano Cortante (contra-ataque, em caso de sucesso)',
                            }),
                            R('+3 Bloqueio', {
                                damage: '2d12 de Dano Cortante (contra-ataque, em caso de sucesso)',
                            }),
                            R('+4 Bloqueio', {
                                damage: '2d12 de Dano Cortante (contra-ataque, em caso de sucesso)',
                            })
                        ),
                    },
                ],
            },
            // 4º Tempestade Crescente de Poeira: Ofensiva fica como texto (interrupção de cura); Proteção é Reação.
            4: {
                variants: [
                    {},
                    {
                        levels: levels(
                            R('+1 no Bloqueio do aliado protegido'),
                            R('+2 no Bloqueio do aliado protegido'),
                            R('+3 no Bloqueio do aliado protegido'),
                            R('+4 no Bloqueio do aliado protegido')
                        ),
                    },
                ],
            },
            // 5º Vendaval de Inverno: três ataques por Forma; dano por ataque, com +DEX no nível 4.
            5: {
                levels: levels(
                    A('2d4 + FDV de Dano Cortante por ataque (três ataques)'),
                    A('2d6 + FDV de Dano Cortante por ataque (três ataques)'),
                    A('2d8 + FDV de Dano Cortante por ataque (três ataques), +1 em Acerto'),
                    A('2d8 + FDV + DEX de Dano Cortante por ataque (três ataques), +2 em Acerto')
                ),
            },
            // 6º Névoa da Montanha do Vento Negro: 8d6 base; nível 3 e 4 somam Perfurante.
            6: {
                levels: levels(
                    {},
                    A('8d6 de Dano Cortante', {
                        damageTypes: ['Cortante'],
                    }),
                    A('8d6 de Dano Cortante + 2d6 de Dano Perfurante', {
                        damageTypes: ['Cortante', 'Perfurante'],
                    }),
                    A('8d6 de Dano Cortante + 4d6 de Dano Perfurante', {
                        damageTypes: ['Cortante', 'Perfurante'],
                    })
                ),
            },
            // 7º Ventania: teste de VIT contra CD antes do dano de Concussão; CD muda por nível.
            7: {
                levels: levels(
                    T('2d6 de Dano de Concussão', {
                        test: 'VIT contra CD 9 + DEX (falha: Derrubado)',
                    }),
                    T('2d6 de Dano de Concussão', {
                        test: 'VIT contra CD 10 + DEX',
                    }),
                    T('3d6 de Dano de Concussão', {
                        test: 'VIT contra CD 10 + DEX',
                    }),
                    T('3d6 de Dano de Concussão', {
                        test: 'VIT contra CD 12 + DEX',
                    })
                ),
            },
            // 8º Corte da Primeira Ventania: 1ª Variação (ataque único) e 2ª (área).
            8: {
                levels: VENTO_MARTELO_CORTES,
                variants: [
                    {
                        levels: VENTO_MARTELO_CORTES,
                    },
                    {
                        levels: levels(
                            {},
                            {},
                            Z('6d8 de Dano Cortante por alvo atingido (até três alvos)'),
                            Z('8d8 de Dano Cortante por alvo atingido')
                        ),
                    },
                ],
            },
            // 9º Tufão Idaten: só o nível 4 existe.
            9: {
                levels: levels(
                    {},
                    {},
                    {},
                    A(
                        '10d10 de Dano Cortante + 2d10 por Cicatriz permanente + 2d10 por ponto de DEX'
                    )
                ),
            },
        },
        passives: {},
        combos: [],
    },
    chamas: {
        forms: {
            // 1º Fogo Desconhecido: acréscimo a ataque; cada nível soma dados (texto de "igual ao nível anterior").
            1: {
                levels: levels(
                    D(
                        '2d4 de dano ao próximo Ataque Padrão ou técnica de ataque bem-sucedida neste turno'
                    ),
                    D('2d4 de dano (igual ao nível 1)'),
                    D('2d4 de dano (igual ao nível 1) e +1d4 no Ataque Padrão adicional'),
                    D('+2d4 no ataque principal e +2d4 no Ataque Padrão adicional')
                ),
            },
            // 2º Céu em Chamas Ascendentes: dano da arma + dados de Fogo.
            2: {
                levels: levels(
                    A('dano da arma + 2d10 de Dano de Fogo'),
                    A('dano da arma + 4d10 de Dano de Fogo'),
                    A('dano da arma + 6d10 de Dano de Fogo + FOR'),
                    A('dano da arma + 8d10 de Dano de Fogo + FOR + FDV')
                ),
            },
            // 4º Ondulação da Chama Fluorescente: bônus de Bloqueio contra o ataque anunciado.
            4: {
                levels: levels(
                    R('+1 Bloqueio contra o ataque anunciado'),
                    R('+2 Bloqueio contra o ataque anunciado'),
                    R('+3 Bloqueio contra o ataque anunciado'),
                    R('+4 Bloqueio contra o ataque anunciado')
                ),
            },
            // 5º Tigre Ardente: sequência de golpes; dano total por nível.
            5: {
                levels: levels(
                    A('4d10 de dano total (3 golpes)'),
                    A('5d10 de dano total (4 golpes)'),
                    A('6d10 de dano total (5 golpes)'),
                    A('6d10 de dano total (5 golpes)')
                ),
            },
            // 6º Tormenta de Chamas: área com Esquiva. Nível 1 e 2 são lacunas (o gerador as marca pelo texto).
            6: {
                levels: levels(
                    {},
                    {},
                    Z('8d8 de dano na área (metade com Esquiva bem-sucedida)', {
                        test: 'Esquiva contra CD 16',
                    }),
                    Z(
                        '8d8 de dano na área + 1d8 por Ponto de Brasas Ardentes acumulado em cada inimigo atingido',
                        {
                            test: 'Esquiva contra CD 16',
                        }
                    )
                ),
                uncertain: [REVISAO_CHAMAS],
            },
            // 7º Universo Flamejante: avanço com dano adicional e teste de VIT no nível 1.
            7: {
                levels: levels(
                    A('2d10 de Dano Cortante adicional ao ataque', {
                        test: 'VIT para evitar Derrubado (ao acertar)',
                    }),
                    A('3d10 de Dano Cortante adicional ao ataque'),
                    A('4d10 de Dano Cortante adicional ao ataque'),
                    A('5d10 de Dano Cortante adicional ao ataque')
                ),
            },
            // 8º Ignição: dano extra enquanto ativa. Nível 1 e 2 são lacunas.
            8: {
                levels: levels(
                    {},
                    {},
                    D(
                        '+2d8 de dano concussivo nos Ataques Padrão e técnicas ofensivas, enquanto a técnica estiver ativa'
                    ),
                    D(
                        '+4d8 de dano concussivo nos Ataques Padrão e técnicas ofensivas, enquanto a técnica estiver ativa'
                    )
                ),
            },
            // 9º Rengoku: dano completo por nível (dados, FOR, FDV, Fogo Fátuo, Brasas) e CD de FDV.
            9: {
                levels: levels(
                    {},
                    A(
                        '12d12 de Dano Cortante + 4d10 de Fogo + FOR + FDV + 3 de dano por Ponto de Fogo Fátuo',
                        {
                            test: 'FDV contra CD 25 + FOR + FDV',
                        }
                    ),
                    A(
                        '21d12 de Dano Cortante + 8d10 de Fogo + 6 × FOR + 6 × FDV + 10 de dano por Ponto de Fogo Fátuo',
                        {
                            test: 'FDV contra CD 33 + FOR + FDV',
                        }
                    ),
                    A(
                        '42d12 de Dano Cortante + 12d10 de Fogo + 6 × FOR + 6 × FDV + 10 de dano por Ponto de Fogo Fátuo + 1d12 de Fogo por Ponto de Brasas Ardentes no inimigo',
                        {
                            test: 'FDV contra CD 40 + FOR + FDV',
                        }
                    )
                ),
                uncertain: [REVISAO_CHAMAS],
            },
        },
        passives: {},
        combos: [
            {
                name: 'Combinação Fogo Desconhecido + Rengoku',
                steps: [
                    {
                        order: 1,
                        role: 'combinável no mesmo turno',
                    },
                    {
                        order: 9,
                        role: 'combinável no mesmo turno',
                    },
                ],
                lines: [45, 47, 324, 326, 330],
                uncertain: [],
            },
        ],
    },
    nevasca: {
        forms: {
            // 13ª: a ficha não dá PDR por nível; o custo é de manutenção, dito no texto.
            13: {
                levels: all4({
                    pdr: null,
                }),
                uncertain: [
                    'sem PDR por nível: a ficha dá "Custo de Manutenção: 2 PDR por turno", no texto da Forma.',
                ],
            },
        },
    },
    sangue: {
        forms: {
            // 7º Pacto Supressão: a Variação Colapso Circulatório não tem custo próprio (herda o do Pacto).
            7: {
                variants: [
                    {
                        levels: all4({
                            pdr: null,
                        }),
                    },
                ],
                uncertain: [
                    'Variação Colapso Circulatório: sem PDR próprio (herda o custo do Pacto); PDR nulo de propósito nos níveis da variação.',
                ],
            },
        },
    },
};
/*
 * Lote dois (fase 2, 35 Respirações). Mesma regra do lote um: só o que a ficha sustenta, com a linha de
 * origem. Sem entrada aqui, o nível sai como texto literal. PDR só do custo escrito; PDR nulo só com
 * `uncertain` citando a linha. Passiva em H3 dentro de Forma numerada vira `carve` (intervalo de linhas).
 */
const CURATION_LOTE_DOIS = {
    aranha: {
        carve: [
            {
                name: 'Passiva Especial - Sensação de Queda',
                from: 70,
                to: 79,
                kind: 'passiva',
            },
        ],
    },
    agua: {
        forms: {
            // 4º Maré Impressionante: "1 PDR" em negrito (L100–102) é o custo da execução extra.
            4: {
                shared: {
                    pdr: 1,
                },
                uncertain: [
                    '"poderá executar imediatamente um Ataque Padrão... 1 PDR" (L100–102): lido como custo da Forma; a ficha não separa ativação de execução extra.',
                ],
            },
        },
    },
    eclipse: {
        forms: {
            // 5ª Forma: a progressão (Nível 1 a 4, PDR no fim de cada nível) fica na H3 "Progressão" (L306).
            5: {
                levelsFrom: 'Progressão',
                variants: [
                    {
                        levels: all4({
                            pdr: null,
                        }),
                    },
                    {
                        levels: all4({
                            pdr: null,
                        }),
                    },
                ],
                uncertain: [
                    'Variações I e II (L324–420): fases sem custo por nível na ficha; PDR nulo e texto literal.',
                ],
            },
        },
        carve: [
            {
                name: 'Passiva Especial - Conceptáculo Penumbral',
                from: 133,
                to: 179,
                kind: 'passiva',
            },
        ],
    },
    grama: {
        forms: {
            // 5º Nostalgia: os "Nível N" são recuperação de PDR (ganho); o custo da Forma está "Não especificado" (L142).
            5: {
                shared: {
                    pdr: null,
                },
                uncertain: [
                    'custo de PDR da Forma "Não especificado no material original" (L142): PDR nulo, sem valor inventado.',
                ],
            },
        },
    },
    insetos: {
        forms: {
            // 1º Dança das Borboletas: a tabela traz duas linhas de Nível 3 (V1 3 PDR; V2 2 PDR, L43–44).
            1: {
                uncertain: [
                    'Nível 3 com duas variações e custos próprios (V1: 3 PDR, L43; V2: 2 PDR, L44): o PDR do nível é o da V1; a V2 fica no texto.',
                ],
            },
        },
    },
    tempo: {
        forms: {
            // 4ª Hora: "Custo: 2 PDR" no corpo (L93); os "+N PDR" de cada nível são ganho, não custo.
            4: {
                shared: {
                    pdr: 2,
                },
            },
            // 7ª Hora: "Custo: 3 PDR" no corpo (L171); a ficha só traz níveis 1 a 3.
            7: {
                shared: {
                    pdr: 3,
                },
            },
        },
    },
    vagalume: {
        forms: {
            // 3º Brilho da Meia-Noite: a variação "Brilho da Luz do Dia" tem "Custo Fixo: 8 PDR" (L111), sem níveis.
            3: {
                variants: [
                    {
                        levels: all4({
                            pdr: 8,
                        }),
                    },
                ],
            },
            // 7º Cem Vagalumes: "Custo Fixo: 10 PDR" (L5) vale para os níveis 3 e 4, que não trazem custo na tabela.
            7: {
                levels: {
                    3: {
                        pdr: 10,
                    },
                    4: {
                        pdr: 10,
                    },
                },
            },
        },
    },
    dragao: {
        forms: {
            // 8ª Forma: níveis 3 e 4 estão na H3 "Primeiro Momento" (custo total 8 e 10 PDR em negrito); os 1 e 2 são lacunas do corpo.
            8: {
                levelsFrom: 'Primeiro Momento - Queda do Dragão',
            },
        },
    },
    lua: {
        forms: {
            // 12ª Íris: "poderá investir até N PDR" é limite do gasto, não custo fixo.
            12: {
                levels: all4({
                    pdr: null,
                }),
                uncertain: [
                    'custo variável: "poderá investir até N PDR" por nível (L394–400); PDR nulo.',
                ],
            },
            // 13ª Colar: "Custo Fixo: 10 PDR" (L9) vale para o nível 4, o único com efeito.
            13: {
                levels: levels(
                    {},
                    {},
                    {},
                    {
                        pdr: 10,
                    }
                ),
            },
            // 15ª Sacrifício: "Custo Fixo: 20 PDR" (L9) vale para o nível 4.
            15: {
                levels: levels(
                    {},
                    {},
                    {},
                    {
                        pdr: 20,
                    }
                ),
            },
        },
    },
    veneno: {
        carve: [
            {
                name: 'Passiva - Ninja Assassino',
                from: 195,
                to: 198,
                kind: 'passiva',
            },
        ],
    },
    tinta: {
        forms: {
            // 7ª Forma: N1 "Sem custo adicional além da Ação Completa" e N2 "perder 5 PDV" (L9–11): sem custo em PDR.
            7: {
                levels: {
                    1: {
                        pdr: 0,
                    },
                    2: {
                        pdr: 0,
                    },
                },
                uncertain: [
                    'N1: "Sem custo adicional além da Ação Completa" (L9): lido como 0 PDR.',
                    'N2: custo em PDV ("perder 5 PDV", L11), sem custo em PDR: lido como 0 PDR.',
                ],
            },
        },
    },
    areia: {
        forms: {
            // "Requisito: Nível 2 de Respiração ou superior" no corpo (L120 e L181): o nível 1 não abre a Forma.
            5: {
                gapLevels: [1],
            },
            8: {
                gapLevels: [1],
            },
        },
    },
    som: {
        forms: {
            // 8º Rajada Final: "Requisitos: Nível 4 de Respiração" (L313); só o nível 4 tem linha na ficha.
            8: {
                gapLevels: [1, 2, 3],
            },
        },
        carve: [
            {
                name: 'Passiva Especial - O Canto dos Pássaros',
                from: 272,
                to: 283,
                kind: 'passiva',
            },
        ],
    },
    trovao: {
        forms: {
            // 4º Raio Distante: o custo está em cada Uso (1º Uso 2 PDR, L306; 2º Uso 4 PDR, L326).
            4: {
                shared: {
                    pdr: null,
                },
                variants: [
                    {
                        levels: all4({
                            pdr: 2,
                        }),
                    },
                    {
                        levels: all4({
                            pdr: 4,
                        }),
                    },
                ],
                uncertain: [
                    'custo por Uso: 1º Uso 2 PDR (L306), 2º Uso 4 PDR (L326); o corpo da Forma não traz custo próprio.',
                ],
            },
            // 6º Impacto Luminoso: 1º Uso tem custo por nível (4 PDR para ativar); 2º Uso tem "Custo: 5 PDR" fixo.
            6: {
                variants: [
                    {},
                    {
                        levels: all4({
                            pdr: 5,
                        }),
                    },
                ],
            },
        },
        carve: [
            {
                name: 'Passiva - God Speed (Shinsoku)',
                from: 38,
                to: 47,
                kind: 'passiva',
            },
            {
                name: 'Passiva - Acúmulo de Energia',
                from: 154,
                to: 227,
                kind: 'passiva',
            },
            {
                name: 'Passiva - Reação em Cadeia',
                from: 228,
                to: 253,
                kind: 'passiva',
            },
            {
                name: 'Passiva Especial - Cor dos Raios',
                from: 436,
                to: 453,
                kind: 'passiva',
            },
        ],
    },
    madeira: {
        forms: {
            // 4ª Na Mira das Estacas: "1 PDR para cada estaca" (L104); as linhas "N Estacas" são faixas de dano.
            4: {
                shared: {
                    pdr: null,
                },
                uncertain: [
                    'custo por estaca que atinge o inimigo ("1 PDR para cada estaca", L104); as linhas "N Estacas" (L108–112) são faixas de dano, não níveis; PDR nulo.',
                ],
            },
        },
    },
    flores: {
        forms: {
            // 1º Sementes: custo por semente (L66–74), sem custo por nível.
            1: {
                shared: {
                    pdr: null,
                },
                uncertain: [
                    'custo por semente: 1 PDR para plantar e 1 PDR por semente ativada (L66–74); sem custo por nível; PDR nulo.',
                ],
            },
            // 4º Manto de Cártamo: custo por variação (Corpo a Corpo e À Distância, L186–204).
            4: {
                shared: {
                    pdr: null,
                },
                uncertain: [
                    'custo por variação: 1 PDR ou 2 PDR (Corpo a Corpo e À Distância, L186–204); sem custo por nível; PDR nulo.',
                ],
            },
        },
    },
    sol: {
        // 13ª Forma "A Valsa Completa" é sequência de três turnos: não é uma Forma. Passos = primeira Forma de cada
        // turno (tabela da ficha, L354–358); custo fixo 12 PDR e limite de uma vez por combate (L340–343).
        combos: [
            {
                name: '13ª Forma - A Valsa Completa',
                section: '13ª Forma - A Valsa Completa',
                steps: [
                    {
                        order: 1,
                        role: '1º turno: 1ª a 4ª Forma, CD 12, 4d8 + FDV Cortante',
                    },
                    {
                        order: 5,
                        role: '2º turno: 5ª a 8ª Forma, CD 14, 5d8 + FDV Cortante',
                    },
                    {
                        order: 9,
                        role: '3º turno: 9ª a 12ª Forma, CD 16, 6d8 + FDV Cortante',
                    },
                ],
                fixedCost: 12,
                costUnit: 'PDR',
                limit: 'Uma utilização por combate.',
                requires: 'Nível 4 de Respiração, FDV 6 ou superior e 6 Raios de Luz.',
            },
        ],
    },
    lobo: {
        forms: {},
        passives: {
            // Seção 7 cita as Formas 1 a 8 em negrito, sem nível nem custo: vira texto, e cada uma fica como incerto.
            '7. Interação com as Formas da Respiração do Lobo': {
                kind: 'regra',
                uncertain: [
                    '1ª Forma - Força da Matilha (L204): citada na seção 7, sem seção própria, nível ou custo na ficha; não virou Item.',
                    '2ª Forma - Rasgando com os Dentes (L208): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                    '3ª Forma - Faro de Sangue (L212): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                    '5ª Forma - Licantropia (L220): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                    '6ª Forma - Mordida Dupla (L224): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                    '7ª Forma - Três Presas (L228): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                    '8ª Forma - La Bête du Gévaudan (L232): citada na seção 7, sem seção própria, nível ou custo; não virou Item.',
                ],
            },
        },
    },
};
export const CURATION = Object.freeze({
    ...CURATION_LOTE_UM,
    ...CURATION_LOTE_DOIS,
});
export { all4, levels };
