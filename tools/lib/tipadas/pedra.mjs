/**
 * Respiração da Pedra, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Pedra.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Custo "5 PDR na ativação + 1 PDR por Contra-Impacto" = 5 no nível e 1 como recurso gasto por uso.
 * Modalidades do 3º Estilo são Itens próprios (mesmo groupKey). Variações do 2º têm os mesmos efeitos: um Item só.
 */
import {
    buff,
    combo,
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
export const KEY = 'pedra';
export const FILE = 'Respiração da Pedra.md';
/** Linhas que não viram Item: frontmatter, introdução e identidade. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Pedra',
    },
    {
        from: 12,
        to: 23,
        kind: 'introducao',
        title: 'Introdução da Respiração da Pedra',
    },
    {
        from: 292,
        to: 300,
        kind: 'resumo',
        title: 'Identidade da Respiração',
    },
]);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ATAQUE_ESPECIAL = manobra('Ataque + Especial', 'and', ['ataque', 'especial']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
/** CD do Serpentino: 10 + FOR (o +1 por 10 de dano efetivo é pendência, ver o Item). */
const cdSerpentino = () => ({
    base: 10,
    attrs: ['FOR'],
    levelHalf: false,
    perDamage: 10,
});
/** Sangramento da 2ª: valor fixo por turno, dois turnos, no acerto. */
const sangramento = (valor) =>
    status('sangramento', {
        flat: valor,
        perTurn: true,
        duration: {
            turns: 2,
            until: '',
        },
        condition: 'acerto',
        stacking: 'renova',
    });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Status de Quebra',
        sheet: `${FILE}:L26-L41`,
        kind: 'passiva',
        order: 1,
        src: 'L30;L32;L36;L37;L38;L39;L40;L41',
        resources: [
            recursoPassiva({
                name: 'Quebra',
                unit: 'acúmulo',
                cap: null,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'ação que causa Dano de Concussão efetivo; 1 por ação, qualquer número de golpes ou alvos (L36); também efeitos sísmicos e danos automáticos (L37)',
                    }),
                ],
                losses: [perda('combate', 'acúmulos reiniciam ao fim do combate (L39)')],
            }),
        ],
        unresolved: [
            'L30-L32: limite de acúmulos igual à FOR do praticante: a passiva tem cap fixo e não aceita atributo como teto.',
            'L30: cada acúmulo reduz em 1 o resultado natural para Acerto Crítico: sem campo de limiar de crítico (ATTACK.critical só é nenhum ou automático).',
            'L38: danos completamente evitados ou reduzidos a zero não geram acúmulo: condição de dano efetivo não tipada.',
            'L40: o benefício acompanha o praticante ao trocar de arma: sem campo de escopo de equipamento.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração da Pedra',
        sheet: `${FILE}:L274-L288`,
        kind: 'regra',
        order: 2,
        src: 'L276;L278;L280;L282;L284;L286;L288',
        unresolved: [
            'L278: Dano de Ferida reduz permanentemente o PDV Máximo e não é recuperado por regeneração comum: efeito de tipo Ferida sem campo no contrato.',
            'L280: Sangramento causa o dano indicado no início do turno do alvo: tipado nas Formas (perTurn).',
            'L284-L286: Resistência reduz à metade o dano do tipo especificado, após as reduções numéricas; Barreira não reduz tipos que ignoram barreiras: sem ordem de reduções.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Serpentino Duplo: Única; após acertar, teste de VIT contra 10 + FOR; falha = Ferida + Concussão. */
    forma({
        ordinal: 1,
        itemKey: 'pedra.1',
        name: 'Serpentino Duplo',
        nameJp: 'Ichi no Kata - Jamongan Sōkyoku',
        sheet: `${FILE}:L45-L67`,
        maneuver: UNICA,
        levels: [
            [
                'L58',
                1,
                [
                    dmg('1d4', {
                        type: 'Ferida',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                    dmg('1d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
            ],
            [
                'L59',
                2,
                [
                    dmg('1d6', {
                        type: 'Ferida',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                    dmg('2d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
            ],
            [
                'L60',
                2,
                [
                    dmg('2d4', {
                        type: 'Ferida',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                    dmg('3d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
            ],
            [
                'L61',
                3,
                [
                    dmg('2d4', {
                        type: 'Ferida',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                    dmg('4d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                        attrs: ['FOR'],
                    }),
                ],
            ],
        ].map(([line, pdr, damage], i) =>
            nivel(i + 1, `${line};L51;L53;L55;L56;L63;L65;L67`, 'ataque-teste-alvo', {
                cost: {
                    pdr,
                },
                test: teste('VIT', cdSerpentino(), {
                    onSuccess: 'evita',
                    onFail: 'dano',
                    once: 'nenhum',
                    who: 'alvo',
                }),
                damage,
                unresolved: [
                    'L65: o Dano de Ferida reduz o PDV Máximo do inimigo e só vale para o dano adicional: efeito de Ferida sem campo.',
                ],
            })
        ),
    }),
    /* 2º Quebra Superior / Esmagamento da Superfície / Pedregulho Gigante: Ataque; mesmos efeitos; Sangramento por nível. */
    forma({
        ordinal: 2,
        itemKey: 'pedra.2',
        name: 'Quebra Superior / Esmagamento da Superfície / Pedregulho Gigante',
        nameJp: 'Ni no Kata - Tenmen Kudaki / Hyōmen Kurasshu / Kyoseki',
        sheet: `${FILE}:L71-L96`,
        maneuver: ATAQUE,
        uncertain: [
            'L87: as três execuções têm os mesmos efeitos e são um só Item; a arma muda só a descrição.',
        ],
        levels: [
            ['L89', 3, '3d10', 4],
            ['L90', 3, '3d10', 5],
            ['L91', 4, '4d10', 6],
            ['L92', 4, '5d10', 7],
        ].map(([line, pdr, die, valor], i) =>
            nivel(i + 1, `${line};L87;L94;L96`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg(die, {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                apply: [sangramento(valor)],
            })
        ),
    }),
    /* 3º Modalidade 1 - Defesa Circular (Reação): penalidade no Acerto inimigo, FOR ou DEX. */
    forma({
        ordinal: 3,
        itemKey: 'pedra.3.1',
        groupKey: 'pedra.3',
        variantLabel: 'Modalidade 1 - Defesa Circular',
        name: 'Pele de Pedra / Flechas de Pedra',
        nameJp: "San no Kata - Ganku no Hadae / Sutōn'arō",
        sheet: `${FILE}:L100-L128`,
        maneuver: REACAO,
        uncertain: [
            'L124: escolha FOR (firme) ou DEX (desvio): o atributo do efeito é o escolhido ao ativar; o contrato guarda as duas opções em choice.',
        ],
        levels: [
            ['L116', 3, -1, 1, 'afeta um ataque da sequência'],
            ['L118', 3, -2, 2, 'afeta até 2 ataques da mesma sequência'],
            [
                'L120',
                3,
                -2,
                3,
                'afeta até 3 ataques; +1 em Bloqueio contra o agressor por 2 turnos',
            ],
            ['L122', 4, -2, 4, 'afeta até 4 ataques; contra-ataque se o agressor errar um afetado'],
        ].map(([line, pdr, penalidade, quantos, cond], i) => {
            const base = {
                cost: {
                    pdr,
                },
                buff: [
                    buff('acerto', penalidade, {
                        target: 'alvo',
                        attrOpt: ['FOR', 'DEX'],
                        attrNeg: true,
                        duration: 'reacao',
                        condition: `Acerto inimigo antes das Defesas; ${cond} (${line})`,
                    }),
                ],
                choice: ['FOR', 'DEX'],
            };
            if (i >= 2)
                base.buff.push(
                    buff('bloqueio', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition: 'Bloqueio contra o agressor, por 2 turnos (L120)',
                    })
                );
            if (i === 3) {
                base.damage = [
                    dmg('', {
                        type: 'da-arma',
                        scope: 'contra-ataque',
                        when: 'acerto',
                        weapon: {
                            mode: 'soma',
                            multiplier: 1,
                            attrsBefore: [],
                        },
                    }),
                ];
                base.unresolved = [
                    'L128: o contra-ataque do Nível 4 ocorre uma vez por ativação e exige o agressor ao alcance da arma: sem limite por ativação no contrato.',
                ];
            }
            return nivel(
                i + 1,
                `${line};L110;L112;L114;L124;L126`,
                i === 3 ? 'reacao-contra-ataque' : 'utilidade',
                base
            );
        }),
        unresolved: [
            'L150-L154: Defesa Circular não concede Reações adicionais; a Barreira Sísmica não anula o ataque; a 5ª Forma aplica a Barreira antes da Resistência de Coração da Montanha.',
        ],
    }),
    /* 3º Modalidade 2 - Barreira Sísmica (Reação): redução de dano por dados + FOR; sinergia de PDR não tipada. */
    forma({
        ordinal: 3,
        itemKey: 'pedra.3.2',
        groupKey: 'pedra.3',
        variantLabel: 'Modalidade 2 - Barreira Sísmica',
        name: 'Pele de Pedra / Flechas de Pedra',
        nameJp: "San no Kata - Ganku no Hadae / Sutōn'arō",
        sheet: `${FILE}:L130-L162`,
        maneuver: REACAO,
        levels: [
            ['L134', 3, '1d6'],
            ['L136', 3, '2d6'],
            ['L138', 3, '3d6'],
            ['L140', 4, '4d6'],
        ].map(([line, pdr, dado], i) =>
            nivel(i + 1, `${line};L132;L142;L144;L146`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('rd', 0, {
                        attr: 'FOR',
                        dice: dado,
                        target: 'self',
                        duration: 'reacao',
                        condition: `reduz o dano de um ataque ou efeito Cortante, Perfurante ou Concussão, próprio ou de aliado a até 3 m (L144); não reduz Trovejante nem Impacto (L146)`,
                    }),
                ],
            })
        ),
        unresolved: [
            'L158-L162: Sinergia: aliado de Metal, Cristal ou Madeira faz teste de FDV contra CD 16 - CAR e recupera PDR igual à metade da CAR, arredondada para cima: recuperação de PDR com teste do aliado não tipada.',
            'L154: com a 5ª Forma ativa, a redução é aplicada antes da Resistência de Coração da Montanha: ordem de reduções não tipada.',
        ],
    }),
    /* 4º Riólito, Subjugação Rápida / Ravina: Ataque + Especial; nível 1 e 2 não são possíveis (lacuna). */
    forma({
        ordinal: 4,
        itemKey: 'pedra.4',
        name: 'Riólito, Subjugação Rápida / Ravina',
        nameJp: 'Shi no Kata - Ryūmongan, Sokusei / Keikoku',
        sheet: `${FILE}:L166-L188`,
        maneuver: ATAQUE_ESPECIAL,
        levels: [
            gap(1, 'L176'),
            gap(2, 'L178'),
            nivel(3, 'L180;L172;L174;L184;L186;L188', 'ataque-multiplo', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    count: 2,
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('6d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 2,
                        when: 'acerto-critico',
                        condition:
                            'pelo menos um Acerto Crítico na execução; uma vez por utilização, mesmo com dois críticos (L184, L186)',
                    }),
                ],
            }),
            nivel(4, 'L182;L172;L174;L184;L186;L188', 'ataque-multiplo', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    count: 2,
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('8d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 2,
                        when: 'acerto-critico',
                        condition:
                            'pelo menos um Acerto Crítico na execução; uma vez por utilização, mesmo com dois críticos (L184, L186)',
                    }),
                ],
            }),
        ],
        uncertain: [
            'L188: até 2 acúmulos de Quebra, se ambos os golpes causarem Concussão efetiva: a passiva Status de Quebra gera 1 por ação; o limite por execução não tem campo.',
        ],
    }),
    /* 5º Coração da Montanha: Especial; custo fixo 5 PDR; 3 turnos; uma utilização por combate. */
    forma({
        ordinal: 5,
        itemKey: 'pedra.5',
        name: 'Coração da Montanha',
        nameJp: 'Go no Kata - Kaifuku-ryoku',
        sheet: `${FILE}:L192-L270`,
        maneuver: ESPECIAL,
        unresolved: [
            'L250-L260: Regras do Coração: a Resistência só vale com a regra de metade; Sentido Sísmico não identifica características; Retaliação: um Bloqueio não gera Contra-Impacto e contra-ataque da 3ª ao mesmo tempo; sem campos de escolha nem de exclusão.',
            'L262-L270: Sinergia Marca do Exterminador: reativa sem custo de ativação; o custo de 1 PDR por Contra-Impacto continua valendo: reativação não tipada.',
        ],
        levels: [
            nivel(1, 'L212;L198;L200;L202;L208;L210', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition:
                            'Resistência a Cortante, Perfurante e Concussão: metade do dano físico comum, após reduções numéricas (L210)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
                unresolved: [
                    'L212: Vantagem em testes para resistir a Derrubado e Empurrado, apoiado no solo: sem campo de vantagem em resistência.',
                ],
            }),
            nivel(2, 'L218;L198;L200;L202;L214;L216', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition:
                            'Resistência a Cortante, Perfurante e Concussão: metade do dano físico comum (L210)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
                unresolved: [
                    'L216: Sentido Sísmico: percebe a posição aproximada de criaturas em movimento a 6 m, em contato com o solo; sem sentido sísmico no contrato.',
                    'L218: a percepção não funciona contra voadores nem sem contato com o solo: condição não tipada.',
                    'L212: Vantagem em testes para resistir a Derrubado e Empurrado, apoiado no solo (benefício do N1, mantido): sem campo de vantagem em resistência.',
                ],
            }),
            nivel(3, 'L232;L220;L222;L224;L226;L228;L230', 'reacao-contra-ataque', {
                cost: {
                    pdr: 5,
                    extras: [],
                },
                buff: [
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition: 'Resistência a Cortante, Perfurante e Concussão (L210)',
                    }),
                ],
                damage: [
                    dmg('1d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                test: teste(
                    'FOR',
                    {
                        base: 10,
                        attrs: ['FOR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        spend: 1,
                        when: 'contra-ataque',
                        condition:
                            'por Contra-Impacto: 1 PDR por uso, além dos 5 da ativação (L232)',
                    }),
                ],
                limits: {
                    perCombat: 1,
                },
                unresolved: [
                    'L212: Vantagem em testes para resistir a Derrubado e Empurrado (benefício do N1, mantido): sem campo de vantagem em resistência.',
                    'L216: Sentido Sísmico (benefício do N2, mantido): percepção aproximada de criaturas a 6 m; sem sentido sísmico no contrato.',
                    'L218: a percepção não funciona contra voadores nem sem contato com o solo: condição não tipada.',
                    'L228: falha no Contra-Impacto também empurra o inimigo 1,5 m: deslocamento forçado não tem campo no contrato.',
                ],
            }),
            nivel(4, 'L248;L236;L238;L240;L242;L244;L246', 'reacao-contra-ataque', {
                cost: {
                    pdr: 5,
                    extras: [],
                },
                buff: [
                    buff('reducao-pct', 50, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        condition: 'Resistência a Cortante, Perfurante e Concussão (L210)',
                    }),
                ],
                damage: [
                    dmg('2d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                test: teste(
                    'FOR',
                    {
                        base: 10,
                        attrs: ['FOR'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        spend: 1,
                        when: 'contra-ataque',
                        condition:
                            'por Contra-Impacto: 1 PDR por uso, além dos 5 da ativação (L248)',
                    }),
                ],
                choice: ['Empurrar até 3 m', 'Derrubar'],
                limits: {
                    perCombat: 1,
                },
                unresolved: [
                    'L212: Vantagem em testes para resistir a Derrubado e Empurrado (benefício do N1, mantido): sem campo de vantagem em resistência.',
                    'L216: Sentido Sísmico (benefício do N2, mantido): percepção aproximada de criaturas a 6 m; sem sentido sísmico no contrato.',
                    'L218: a percepção não funciona contra voadores nem sem contato com o solo: condição não tipada.',
                    'L228: falha no Contra-Impacto também empurra o inimigo 1,5 m (benefício do N3, mantido): deslocamento forçado não tem campo no contrato.',
                    'L246: o impacto torna em Terreno Difícil o solo em 1,5 m ao redor do alvo até o início do próximo turno do praticante: sem campo de terreno.',
                ],
            }),
        ],
    }),
];
export const COMBOS = [];
