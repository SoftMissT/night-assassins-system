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

const A = (damage, extra = {}) => ({ mechanic: 'ataque', damage, ...extra });
const D = (damage, extra = {}) => ({ mechanic: 'dano-extra-próximo-ataque', damage, ...extra });
const R = (buff, extra = {}) => ({ mechanic: 'reação-defensiva', buff, ...extra });
const Z = (damage, extra = {}) => ({ mechanic: 'zona', damage, ...extra });
const T = (damage, extra = {}) => ({ mechanic: 'ataque-com-teste-prévio', damage, ...extra });
const levels = (...specs) => Object.fromEntries(specs.map((spec, i) => [i + 1, spec]));
const all4 = (spec) => levels(spec, spec, spec, spec);
const REVISAO_CHAMAS =
    'Coeficientes pendentes de auditoria de balanceamento: a própria ficha (Respiração das Chamas, linhas 362–370) diz que as fórmulas próprias ainda exigem essa auditoria.';

// Vento 1ª: custo variável ("Custo: Quantidade de PDR investida", mínimo 1, máximo 2× DEX). PDR nulo de propósito.
const VENTO_REDEMOINHO = levels(
    A('1d6 de Dano Cortante por PDR investido', { pdr: null }),
    A('1d6 de Dano Cortante por PDR investido', { pdr: null }),
    A('1d6 de Dano Cortante por PDR investido', { pdr: null }),
    A('2d6 de Dano Cortante por PDR investido', { pdr: null }),
);
const VENTO_3D10 = all4(A('3d10 de Dano Cortante'));
const VENTO_MARTELO_CORTES = levels(
    {},
    {},
    A('4d12 de Dano Cortante por Cicatriz permanente (mínimo 4d12)'),
    A('6d12 de Dano Cortante por Cicatriz permanente (mínimo 6d12)'),
);

export const CURATION = {
    vento: {
        forms: {
            // 1º Redemoinho de Poeira: custo variável; 1ª Variação tem o dano por PDR investido.
            1: {
                levels: VENTO_REDEMOINHO,
                uncertain: ['custo variável (PDR investido, mínimo 1, máximo 2× DEX): PDR nulo de propósito.'],
                variants: [{ levels: VENTO_REDEMOINHO }],
            },
            // 2º Garras do Vento Puro: multiplicador sobre o dano da arma, não dado próprio.
            2: {
                levels: levels({}, D('dano da arma × 3'), D('dano da arma × 4'), D('(dano da arma + DEX) × 4')),
            },
            // 3º Árvore da Tempestade Serena: 3d10 no Uso de Ataque; contra-ataques são Reação com dano próprio.
            3: {
                levels: VENTO_3D10,
                variants: [
                    { levels: VENTO_3D10 },
                    {
                        levels: levels(
                            R('', { damage: '2d8 de Dano Cortante (contra-ataque)' }),
                            R('', { damage: '2d8 de Dano Cortante (contra-ataque)' }),
                            R('', { damage: '2d12 de Dano Cortante (contra-ataque)' }),
                            R('', { damage: '2d12 de Dano Cortante (contra-ataque)' }),
                        ),
                    },
                    {
                        levels: levels(
                            R('+1 Bloqueio', { damage: '2d8 de Dano Cortante (contra-ataque, em caso de sucesso)' }),
                            R('+2 Bloqueio', { damage: '2d8 de Dano Cortante (contra-ataque, em caso de sucesso)' }),
                            R('+3 Bloqueio', { damage: '2d12 de Dano Cortante (contra-ataque, em caso de sucesso)' }),
                            R('+4 Bloqueio', { damage: '2d12 de Dano Cortante (contra-ataque, em caso de sucesso)' }),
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
                            R('+4 no Bloqueio do aliado protegido'),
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
                    A('2d8 + FDV + DEX de Dano Cortante por ataque (três ataques), +2 em Acerto'),
                ),
            },
            // 6º Névoa da Montanha do Vento Negro: 8d6 base; nível 3 e 4 somam Perfurante.
            6: {
                levels: levels(
                    {},
                    A('8d6 de Dano Cortante', { damageTypes: ['Cortante'] }),
                    A('8d6 de Dano Cortante + 2d6 de Dano Perfurante', { damageTypes: ['Cortante', 'Perfurante'] }),
                    A('8d6 de Dano Cortante + 4d6 de Dano Perfurante', { damageTypes: ['Cortante', 'Perfurante'] }),
                ),
            },
            // 7º Ventania: teste de VIT contra CD antes do dano de Concussão; CD muda por nível.
            7: {
                levels: levels(
                    T('2d6 de Dano de Concussão', { test: 'VIT contra CD 9 + DEX (falha: Derrubado)' }),
                    T('2d6 de Dano de Concussão', { test: 'VIT contra CD 10 + DEX' }),
                    T('3d6 de Dano de Concussão', { test: 'VIT contra CD 10 + DEX' }),
                    T('3d6 de Dano de Concussão', { test: 'VIT contra CD 12 + DEX' }),
                ),
            },
            // 8º Corte da Primeira Ventania: 1ª Variação (ataque único) e 2ª (área).
            8: {
                levels: VENTO_MARTELO_CORTES,
                variants: [
                    { levels: VENTO_MARTELO_CORTES },
                    {
                        levels: levels(
                            {},
                            {},
                            Z('6d8 de Dano Cortante por alvo atingido (até três alvos)'),
                            Z('8d8 de Dano Cortante por alvo atingido'),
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
                    A('10d10 de Dano Cortante + 2d10 por Cicatriz permanente + 2d10 por ponto de DEX'),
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
                    D('2d4 de dano ao próximo Ataque Padrão ou técnica de ataque bem-sucedida neste turno'),
                    D('2d4 de dano (igual ao nível 1)'),
                    D('2d4 de dano (igual ao nível 1) e +1d4 no Ataque Padrão adicional'),
                    D('+2d4 no ataque principal e +2d4 no Ataque Padrão adicional'),
                ),
            },
            // 2º Céu em Chamas Ascendentes: dano da arma + dados de Fogo.
            2: {
                levels: levels(
                    A('dano da arma + 2d10 de Dano de Fogo'),
                    A('dano da arma + 4d10 de Dano de Fogo'),
                    A('dano da arma + 6d10 de Dano de Fogo + FOR'),
                    A('dano da arma + 8d10 de Dano de Fogo + FOR + FDV'),
                ),
            },
            // 4º Ondulação da Chama Fluorescente: bônus de Bloqueio contra o ataque anunciado.
            4: {
                levels: levels(
                    R('+1 Bloqueio contra o ataque anunciado'),
                    R('+2 Bloqueio contra o ataque anunciado'),
                    R('+3 Bloqueio contra o ataque anunciado'),
                    R('+4 Bloqueio contra o ataque anunciado'),
                ),
            },
            // 5º Tigre Ardente: sequência de golpes; dano total por nível.
            5: {
                levels: levels(
                    A('4d10 de dano total (3 golpes)'),
                    A('5d10 de dano total (4 golpes)'),
                    A('6d10 de dano total (5 golpes)'),
                    A('6d10 de dano total (5 golpes)'),
                ),
            },
            // 6º Tormenta de Chamas: área com Esquiva. Nível 1 e 2 são lacunas (o gerador as marca pelo texto).
            6: {
                levels: levels(
                    {},
                    {},
                    Z('8d8 de dano na área (metade com Esquiva bem-sucedida)', { test: 'Esquiva contra CD 16' }),
                    Z('8d8 de dano na área + 1d8 por Ponto de Brasas Ardentes acumulado em cada inimigo atingido', {
                        test: 'Esquiva contra CD 16',
                    }),
                ),
                uncertain: [REVISAO_CHAMAS],
            },
            // 7º Universo Flamejante: avanço com dano adicional e teste de VIT no nível 1.
            7: {
                levels: levels(
                    A('2d10 de Dano Cortante adicional ao ataque', { test: 'VIT para evitar Derrubado (ao acertar)' }),
                    A('3d10 de Dano Cortante adicional ao ataque'),
                    A('4d10 de Dano Cortante adicional ao ataque'),
                    A('5d10 de Dano Cortante adicional ao ataque'),
                ),
            },
            // 8º Ignição: dano extra enquanto ativa. Nível 1 e 2 são lacunas.
            8: {
                levels: levels(
                    {},
                    {},
                    D('+2d8 de dano concussivo nos Ataques Padrão e técnicas ofensivas, enquanto a técnica estiver ativa'),
                    D('+4d8 de dano concussivo nos Ataques Padrão e técnicas ofensivas, enquanto a técnica estiver ativa'),
                ),
            },
            // 9º Rengoku: dano completo por nível (dados, FOR, FDV, Fogo Fátuo, Brasas) e CD de FDV.
            9: {
                levels: levels(
                    {},
                    A('12d12 de Dano Cortante + 4d10 de Fogo + FOR + FDV + 3 de dano por Ponto de Fogo Fátuo', {
                        test: 'FDV contra CD 25 + FOR + FDV',
                    }),
                    A('21d12 de Dano Cortante + 8d10 de Fogo + 6 × FOR + 6 × FDV + 10 de dano por Ponto de Fogo Fátuo', {
                        test: 'FDV contra CD 33 + FOR + FDV',
                    }),
                    A(
                        '42d12 de Dano Cortante + 12d10 de Fogo + 6 × FOR + 6 × FDV + 10 de dano por Ponto de Fogo Fátuo + 1d12 de Fogo por Ponto de Brasas Ardentes no inimigo',
                        { test: 'FDV contra CD 40 + FOR + FDV' },
                    ),
                ),
                uncertain: [REVISAO_CHAMAS],
            },
        },
        passives: {},
        combos: [
            {
                name: 'Combinação Fogo Desconhecido + Rengoku',
                steps: [
                    { order: 1, role: 'combinável no mesmo turno' },
                    { order: 9, role: 'combinável no mesmo turno' },
                ],
                lines: [45, 47, 324, 326, 330],
                uncertain: [],
            },
        ],
    },
    neve: {
        forms: {},
        passives: {},
        combos: [],
        // Congelar é passiva própria, mas a ficha a põe dentro da 1ª Forma (H3, linhas 46–63).
        carve: [{ name: 'Passiva Especial da Neve: Congelar', from: 46, to: 63, kind: 'passiva' }],
    },
    nevasca: {
        forms: {
            // 13ª: a ficha não dá PDR por nível; o custo é de manutenção, dito no texto.
            13: {
                levels: all4({ pdr: null }),
                uncertain: ['sem PDR por nível: a ficha dá "Custo de Manutenção: 2 PDR por turno", no texto da Forma.'],
            },
        },
        passives: {
            'Técnica Suprema - Rajada da Nevasca': { kind: 'tecnica' },
        },
        // Dança das Lâminas de Geada é H3 dentro de "Regras Especiais" (linha 38 até 66): passiva própria.
        carve: [{ name: 'Passiva - Dança das Lâminas de Geada', from: 38, to: 66, kind: 'passiva' }],
        combos: [
            {
                name: 'Fluxo - Dezembro',
                section: 'Fluxo - Dezembro',
                steps: [{ order: 4, role: 'executar imediatamente após' }],
                fixedCost: 2,
                costUnit: 'Cristais',
                requires: 'Executar imediatamente após a 4ª Forma.',
            },
            {
                name: 'Fluxo - Corrida do Luar',
                section: 'Fluxo - Corrida do Luar',
                steps: [{ order: 5, role: 'executar imediatamente após' }],
                fixedCost: 2,
                costUnit: 'Cristais',
                requires: 'Executar imediatamente após a 5ª Forma.',
            },
        ],
    },
    pedra: {
        forms: {},
        passives: {},
        combos: [],
    },
    metal: {
        forms: {},
        passives: {},
        combos: [],
        // Passivas que a ficha põe como H3 dentro de uma Forma (ver linhas no título).
        carve: [
            { name: 'Passiva Especial: O Dobro ou Nada', from: 147, to: 156, kind: 'passiva' },
            { name: 'Passiva Especial: Magnetismo', from: 231, to: 244, kind: 'passiva' },
        ],
    },
    sangue: {
        forms: {
            // 2º PACTO HEMODIÁLISE: a manobra é Ataque ou Única; a regra "a partir do nível 3, Reação" fica no texto.
            2: {
                maneuver: { label: 'Ataque ou Única', mode: 'or', keys: ['ataque', 'única'] },
            },
            // 7º Pacto Supressão: a Variação Colapso Circulatório não tem custo próprio (herda o do Pacto).
            7: {
                variants: [{ levels: all4({ pdr: null }) }],
                uncertain: [
                    'Variação Colapso Circulatório: sem PDR próprio (herda o custo do Pacto); PDR nulo de propósito nos níveis da variação.',
                ],
            },
        },
        passives: {},
        combos: [],
        // Aura de Sangue está na ficha como H1 (linha 59) seguido da seção "Coração do Campo..." (linha 61–136).
        carve: [{ name: 'Passiva Especial: Aura de Sangue', from: 59, to: 136, kind: 'passiva' }],
    },
    nevoa: {
        forms: {},
        passives: {},
        // Combinações estão na regra geral (linha 257), como referências. Notas vazias para não repetir o texto.
        combos: [
            { name: 'Combinação 1ª + 2ª', steps: [{ order: 1 }, { order: 2 }], lines: [257], note: '' },
            { name: 'Combinação 4ª + 2ª', steps: [{ order: 4 }, { order: 2 }], lines: [257], note: '' },
            { name: 'Combinação 7ª + 2ª', steps: [{ order: 7 }, { order: 2 }], lines: [257], note: '' },
            { name: 'Combinação 7ª + 5ª', steps: [{ order: 7 }, { order: 5 }], lines: [257], note: '' },
        ],
    },
};

export { all4, levels };
