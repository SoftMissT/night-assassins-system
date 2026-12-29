/**
 * Respiração da Madeira, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Madeira.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Regras que o contrato não tipa (contagem de estacas, Enraizamento, Derrubado, Árvore, Sexto Sentido
 * Natural) vão para `unresolved` com a linha. A 4ª Forma não tem níveis: a tabela de estacas é texto (sem dano falso).
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, recurso, status, teste } from './base.mjs';

export const KEY = 'madeira';
export const FILE = 'Respiração da Madeira.md';
/** Linhas que não viram Item: frontmatter (1-9) e introdução com a estrutura das técnicas (10-22). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 9,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Madeira',
    },
    {
        from: 10,
        to: 22,
        kind: 'introducao',
        title: 'Introdução da Respiração da Madeira',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ESPECIAL_ATAQUE = manobra('Especial + Ataque', 'and', ['especial', 'ataque']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Sexto Sentido Natural',
        sheet: 'L191-L207',
        kind: 'passiva',
        order: 1,
        src: 'L195;L197;L199;L201;L203;L205',
        unresolved: [
            'L197: +1 em todos os testes de Percepção: perícia não tipada no contrato.',
            'L199: uma vez por dia, evita ser atingido por ataque surpresa ou furtivo que iniciaria o combate: contador diário não tipado.',
            'L201-L203: PDV Máximo Adicional = Nível de Respiração × aliados com Respiração de sinergia próximos: bônus de PDV Máximo, sem campo no contrato.',
            'L205: Respirações de sinergia: Água, Flores, Grama e Luz (usadas na fórmula da L203).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Energia da Natureza: Especial; recupera 1d4 a 2d6 + SAB de PDV; 3 a 4 PDR; PDV sem ultrapassar o máximo. */
    forma({
        ordinal: 1,
        itemKey: 'madeira.1',
        catalogId: 'madeira_01',
        name: 'Energia da Natureza',
        nameJp: 'Ichi no Kata - Shizen no Enerugī',
        sheet: `${FILE}:L24-L40`,
        maneuver: ESPECIAL,
        levels: [
            ['L32', 3, '1d4'],
            ['L34', 3, '1d6'],
            ['L36', 4, '2d4'],
            ['L38', 4, '2d6'],
        ].map(([line, pdr, dice], i) =>
            nivel(i + 1, `${line};L30;L40`, 'recurso', {
                cost: {
                    pdr,
                },
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        gain: 0,
                        when: 'uso',
                        dice,
                        attrs: ['SAB'],
                    }),
                ],
            })
        ),
    }),
    /* 2ª Cedro da Alvorada: Ataque (custo fixo 3 PDR); CD 8 + SAB + FOR; falha = Enraizamento (Restrição, sem Esquiva ou Bloqueio). */
    forma({
        ordinal: 2,
        itemKey: 'madeira.2',
        catalogId: 'madeira_02',
        name: 'Cedro da Alvorada',
        nameJp: 'Ni no Kata - Donshida',
        sheet: `${FILE}:L44-L64`,
        maneuver: ATAQUE,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L58;L50;L52;L54;L56;L60;L62;L64', 'status-no-alvo', {
                cost: {
                    pdr: 3,
                },
                apply: [
                    status('restricao', {
                        duration: {
                            turns: null,
                            until: 'proximo-turno',
                        },
                        condition: 'falha-no-teste',
                        test: teste(
                            'DEX',
                            {
                                base: 8,
                                attrs: ['SAB', 'FOR'],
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
                unresolved: [
                    'L60: Enraizamento Especial não é um status do contrato: mapeado como Restrição de Movimentos (incapaz de se deslocar); a proibição de Esquiva e Bloqueio enquanto preso não tem campo.',
                    'L62: a restrição termina ao receber um ataque ou no próximo turno do inimigo, o que ocorrer primeiro: término por evento não tipado.',
                ],
            })
        ),
        unresolved: [
            'L64: a técnica não impede o dano do golpe que provocou sua ativação (regra de ordem, sem campo).',
        ],
    }),
    /* 3ª Escudo de Carvalho: Reação, declarada após o anúncio e antes do Acerto; +2 a +5 em Bloqueio contra o ataque; 2 a 3 PDR. */
    forma({
        ordinal: 3,
        itemKey: 'madeira.3',
        catalogId: 'madeira_03',
        name: 'Escudo de Carvalho',
        nameJp: 'San no Kata - Ōku Shirudo',
        sheet: `${FILE}:L68-L90`,
        maneuver: REACAO,
        levels: [
            ['L78', 2, 2],
            ['L80', 2, 3],
            ['L82', 3, 4],
            ['L84', 3, 5],
        ].map(([line, pdr, bonus], i) =>
            nivel(i + 1, `${line};L74;L76;L86;L88`, 'reacao-bloqueio', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('bloqueio', bonus, {
                        target: 'aliado',
                        duration: 'ataque',
                        condition:
                            'si mesmo ou aliado que sofre o ataque anunciado (L74); só contra esse ataque (L86)',
                    }),
                ],
                unresolved: [
                    'L76: a técnica deve ser declarada após o anúncio do ataque e antes da rolagem de Acerto do inimigo: ordem de Reação não tipada.',
                    'L88: não concede Bloqueio automático; o protegido ainda rola sua Defesa: regra de Defesa não tipada.',
                ],
            })
        ),
    }),
    /* 4ª Na Mira das Estacas: Especial + Ataque; 1d10 define quantas estacas atingem; custo de 1 PDR por estaca; tabela de dano por contagem. */
    forma({
        ordinal: 4,
        itemKey: 'madeira.4',
        catalogId: 'madeira_04',
        name: 'Na Mira das Estacas',
        nameJp: 'Shi no Kata - Jūjisen',
        sheet: `${FILE}:L92-L130`,
        maneuver: ESPECIAL_ATAQUE,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L98;L102;L128;L130', 'texto', {
                unresolved: [
                    'Tabela de estacas (L100-L126) não tipada: ver pendências do Item; dano por contagem não cabe em dados fixos.',
                ],
            })
        ),
        unresolved: [
            'L100: o inimigo rola 1d10 para determinar quantas estacas atingem; a rolagem substitui os testes de Acerto e Defesa (L102): contagem por rolagem não tipada.',
            'L104: custo de 1 PDR para cada estaca que atingir: custo variável sem teto no contrato (cost.pdr fica vazio).',
            'L108-L126: dano por número de estacas acertadas (1: 1d8; 2: 2d8; 3: 4d8; 4: 5d8; 5: 6d8; 6: 6d8 + SAB; 7: 6d8 + SAB + FDV; 8: 6d8 + 2×SAB + FDV; 9: 6d8 + 2×SAB + 2×FDV; 10: 10d8 + 2×SAB + 2×FDV), Perfurante, com PDR por contagem (1 a 10). Não tipada: cada linha somaria dano falso.',
            'L128: todas as estacas são uma única execução; o dano indicado é o total, não o de cada estaca (regra de agregação sem campo).',
        ],
    }),
    /* 5ª Árvore de Glicínia: Completa; custo fixo 10 PDR; inimigos afetados têm Deslocamento reduzido, Desvantagem em Esquiva e resistências e Regeneração reduzida; árvore some em 3 condições. */
    forma({
        ordinal: 5,
        itemKey: 'madeira.5',
        catalogId: 'madeira_05',
        name: 'Árvore de Glicínia',
        nameJp: 'Go no Kata - Fujinoki',
        sheet: `${FILE}:L134-L163`,
        maneuver: COMPLETA,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L140;L142;L144;L148;L152;L154;L156;L158;L160;L163', 'status-no-alvo', {
                cost: {
                    pdr: 10,
                },
                apply: [
                    status('desvantagem', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'sempre',
                    }),
                ],
                unresolved: [
                    'L146: Deslocamento reduzido à metade: fração do deslocamento sem campo no contrato.',
                    'L150: Regeneração reduzida à metade enquanto a árvore existir: sem campo de redução de regeneração.',
                    'L148: a Desvantagem vale para Esquiva e para resistências ou defesas contra técnicas de VIT, FOR ou DEX (o status aplicado não separa esses casos).',
                    'L154-L160: a árvore some ao chegar a menos de 10% do PDV Máximo do praticante, ao morrer ou ao receber 50 de dano: árvore sem PDV próprio no contrato.',
                ],
            })
        ),
    }),
    /* 6ª Fonte de Equilíbrio: Ataque; Acerto Padrão contra a Defesa; N1 não é possível; N2 a N4 com 4d8 a 8d8 de Concussão e Derrubado; 4 a 6 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'madeira.6',
        catalogId: 'madeira_06',
        name: 'Fonte de Equilíbrio',
        nameJp: 'Roku no Kata - Baransu no Minamoto',
        sheet: `${FILE}:L169-L187`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L177'),
            ...[
                ['L179', 4, '4d8'],
                ['L181', 5, '6d8'],
                ['L183', 6, '8d8'],
            ].map(([line, pdr, die], i) =>
                nivel(i + 2, `${line};L173;L175;L185;L187`, 'ataque', {
                    cost: {
                        pdr,
                    },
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
                    ],
                    apply: [
                        status('derrubado', {
                            condition: 'acerto',
                        }),
                    ],
                })
            ),
        ],
        unresolved: [
            'L185: o inimigo derrubado gasta sua Ação Especial para se levantar: custo de levantar não tipado.',
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (sem combinações na ficha) */
export const COMBOS = Object.freeze([]);
