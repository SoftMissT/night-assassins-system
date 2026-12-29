/**
 * Respiração da Grama, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Grama.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível. Custo e dados saem das linhas citadas. Sem recurso especial: a Respiração não
 * tem contador próprio (ver plans/lotes/recursos-grama.md).
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, recurso, status } from './base.mjs';

export const KEY = 'grama';
export const FILE = 'Respiração da Grama.md';

/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Grama',
    },
    {
        from: 12,
        to: 22,
        kind: 'introducao',
        title: 'Introdução da Respiração da Grama',
    },
]);

const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ESPECIAL_OU_UNICA = manobra('Especial, Única ou combinação de ambas', 'or', ['especial', 'única']);

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Terreno Natural',
        sheet: `${FILE}:L204-L216`,
        kind: 'passiva',
        order: 1,
        src: 'L208;L210;L212;L214;L216',
        unresolved: [
            'L208: o ambiente de vegetação (florestas, campos, terrenos gramados) é condição de cena, não tipada.',
            'L212: +2 nas rolagens de Iniciativa: "Iniciativa" não está em BUFF_STATS (sem campo).',
            'L214: +2 no PDR Máximo: bônus de PDR Máximo sem campo no contrato.',
        ],
    }),
    passiva({
        name: 'Planície da Tranquilidade',
        sheet: `${FILE}:L220-L238`,
        kind: 'passiva',
        order: 2,
        src: 'L226;L228;L230;L234;L236;L238',
        unresolved: [
            'L226: Testes de Morte com CAR no lugar de VIT: troca de atributo em teste de morte sem campo.',
            'L228: Segunda Chance: 3 PDR, uma vez por sessão; limite por sessão não existe em LIMITS (perTurn, perCombat, perRound, cooldown).',
            'L230: teste de FDV contra CD 12 que dá +1 no teste de morte de um aliado: efeito em outro personagem sem campo.',
            'L234: Ausência de Natureza: -2 no PDR Máximo e -2 em Iniciativa, em ambiente sem natureza decidido pelo Mestre: sem campo.',
            'L236: Resistência Natural a um tipo à escolha (Cortante, Perfurante ou Concussivo): a fonte diz "Concussivo" e o contrato tem "Concussão"; escolha de tipo não tipada.',
            'L238: Vulnerabilidade Natural a Dano Necrótico (vulnerabilidade a tipo de dano sem campo no contrato).',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Nível da 7ª Forma (Terra Devastada): dano por turno na área, duração e PDR da linha citada. */
function terraDevastada(level, src, dice, pdr, turns) {
    return nivel(level, src, 'ataque-area', {
        cost: { pdr },
        area: {
            shape: 'circulo',
            radius: null,
            length: null,
            maxTargets: null,
            includesAllies: false,
            turns,
        },
        damage: [
            dmg(dice, {
                type: 'indefinido',
                scope: 'area',
                when: 'inicio-do-turno',
            }),
        ],
        buff: [
            buff('acerto', 2, {
                target: 'self',
                duration: 'turno',
                turns: 3,
                stacking: 'nao-acumula',
                condition: 'Combinação de Ações: Especial e Única na mesma ativação (L196)',
            }),
            buff('bloqueio', 2, {
                target: 'self',
                duration: 'turno',
                turns: 3,
                stacking: 'nao-acumula',
                condition: 'Combinação de Ações: +2 em Esquiva ou Bloqueio (L196); a escolha da Esquiva fica pendente',
            }),
        ],
    });
}

export const FORMAS = [
    /* 1º Estilo, Única: +Envenenamento na Ação de Ataque, +Vantagem na Reação, PDV na Ação Especial (L36-L50). */
    forma({
        ordinal: 1,
        itemKey: 'grama.1',
        name: 'O Som das Folhas Secas',
        nameJp: 'Ichi no Kata - Kansōshita Ha no Oto',
        sheet: `${FILE}:L26-L50`,
        maneuver: UNICA,
        unresolved: [
            'L36: o efeito vale conforme a manobra usada (Ataque, Reação ou Especial); o contrato não tem escolha por manobra: cada efeito tem a condição no próprio campo (apply, buff, resource).',
            'L50: potencialização de Reação só se a Ação Única do turno anterior não foi gasta: requisito de turno anterior sem campo.',
        ],
        levels: [
            ['L36;L44;L46', 1],
            ['L38;L36;L44;L46', 2],
            ['L40;L36;L44;L46', 3],
            ['L42;L36;L44;L46', 4],
        ].map(([src, n]) =>
            nivel(n, src, 'utilidade', {
                cost: { pdr: n },
                choice: ['Ataque: Envenenamento (apply)', 'Reação: Vantagem e Acerto (buff)', 'Especial: PDV (resource)'],
                apply: [
                    status('envenenado', {
                        dice: '1d4',
                        perTurn: true,
                        duration: { turns: n, until: '' },
                        condition: 'acerto',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        stacking: 'nao-acumula',
                        condition: 'Reação: Vantagem no próximo ataque contra o agressor (L36)',
                    }),
                    ...(n >= 2
                        ? [
                              buff('acerto', n - 1, {
                                  target: 'self',
                                  duration: 'proximo-ataque',
                                  condition: `Reação: +${n - 1} no Acerto (L${n === 2 ? 38 : n === 3 ? 40 : 42})`,
                              }),
                          ]
                        : []),
                ],
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        gain: n,
                        when: 'uso',
                        condition: `Especial: recupera ${n} PDV (L36)`,
                    }),
                ],
            })
        ),
    }),
    /* 2º Estilo, Ataque: Ataque Padrão com Acerto Crítico reduzido em 1 a 4 (L62-L74). */
    forma({
        ordinal: 2,
        itemKey: 'grama.2',
        name: 'Choque Natural',
        nameJp: 'Ni no Kata - Shizen Shokku',
        sheet: `${FILE}:L54-L74`,
        maneuver: ATAQUE,
        unresolved: [
            'L64: critMin = 20 − n é absoluto no contrato; a ficha reduz o limiar em relação ao crítico da arma (o ponto de partida é o crítico da arma, não 20 fixo): sem campo.',
            'L72: Crítico Natural: Acerto Crítico que atinge o inimigo mesmo sem ultrapassar a Defesa; ATTACK.critical só tem nenhum ou automático.',
        ],
        levels: [
            ['L64', 2, 19],
            ['L66', 2, 18],
            ['L68', 3, 17],
            ['L70', 3, 16],
        ].map(([src, pdr, critMin], i) =>
            nivel(i + 1, src, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto', critMin },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] },
                    }),
                ],
            })
        ),
    }),
    /* 3º Estilo, Reação: +1/+2 em Esquiva ou Bloqueio, metade do dano na falha, bloqueio automático no Nível 4 (L86-L96). */
    forma({
        ordinal: 3,
        itemKey: 'grama.3',
        name: 'Parede de Proteção',
        nameJp: 'San no Kata - Bōgo Kabe',
        sheet: `${FILE}:L78-L96`,
        maneuver: REACAO,
        unresolved: [
            'L86: não pode ser usada contra Kekkijutsus: restrição de alvo sem campo.',
        ],
        levels: [
            nivel(1, 'L88', 'reacao-bloqueio', {
                cost: { pdr: 1 },
                buff: [
                    buff('bloqueio', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'Esquiva ou Bloqueio contra o ataque anunciado (L88)',
                    }),
                ],
                unresolved: [
                    'L88: +1 em Esquiva ou Bloqueio: o contrato tem o bônus de Bloqueio; a escolha da Esquiva fica pendente.',
                ],
            }),
            nivel(2, 'L90', 'reacao-bloqueio', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'Igual ao Nível 1 (L90)',
                    }),
                ],
                unresolved: [
                    'L90: falha na Defesa: recebe apenas metade do dano; redução de dano por falha sem campo.',
                ],
            }),
            nivel(3, 'L92', 'reacao-bloqueio', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'bônus de defesa +2 (L92)',
                    }),
                ],
                unresolved: [
                    'L92: mantém a redução de dano em caso de falha: sem campo.',
                ],
            }),
            nivel(4, 'L94', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('anulacao-ataque', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'bloqueia automaticamente o ataque anunciado, sem rolagem de Esquiva, Bloqueio ou CD (L94)',
                    }),
                ],
            }),
        ],
    }),
    /* 4º Estilo, Especial: após Acerto Crítico, Restrição de Movimentos; a interrupção por dano não é tipada (L108-L118). */
    forma({
        ordinal: 4,
        itemKey: 'grama.4',
        name: 'Vórtice',
        nameJp: 'Shi no Kata - Borutekkusu',
        sheet: `${FILE}:L100-L118`,
        maneuver: ESPECIAL,
        unresolved: [
            'L116: a Restrição termina imediatamente se o inimigo receber qualquer dano: encerramento por dano sem campo.',
        ],
        levels: [
            ['L108', 2, 1],
            ['L110', 2, 1],
            ['L112', 3, 2],
            ['L114', 3, 2],
        ].map(([src, pdr, turns], i) =>
            nivel(i + 1, src, 'status-no-alvo', {
                cost: { pdr },
                apply: [
                    status('restricao', {
                        duration: { turns, until: '' },
                        condition: 'acerto-critico',
                    }),
                ],
            })
        ),
    }),
    /* 5º Estilo, Completa: meditação com recuperação de PDR e PDV; sem custo de PDR na fonte (L132-L142). */
    forma({
        ordinal: 5,
        itemKey: 'grama.5',
        name: 'Nostalgia',
        nameJp: 'Go no Kata - Natsukashisa',
        sheet: `${FILE}:L124-L142`,
        maneuver: COMPLETA,
        unresolved: [
            'L140: interrupção por qualquer dano (inclusive Sangramento ou Envenenamento) cancela a meditação sem recuperar: condição de interrupção sem campo.',
            'L142: custo de PDR não especificado na fonte: cost.pdr fica nulo. A recuperação de L132-L138 é ao concluir a meditação (início do próximo turno) e cancela com dano: não é aplicada automaticamente (o cartão mostra o valor).',
        ],
        levels: [
            ['L132;L142', 2],
            ['L134', 5],
            ['L136', 7],
            ['L138', 10],
        ].map(([src, n], i) =>
            nivel(i + 1, src, 'recurso', {
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: n,
                        when: 'uso',
                        condition: `ao concluir a meditação: ${n} PDR (${src.split(';')[0]})`,
                    }),
                    recurso('PDV', {
                        target: 'self',
                        gain: n,
                        when: 'uso',
                        condition: `ao concluir a meditação: ${n} PDV (${src.split(';')[0]})`,
                    }),
                ],
            })
        ),
    }),
    /* 6º Estilo, Ataque: cinco espinhos, um acerto por espinho; dano por Nível (L156-L174). */
    forma({
        ordinal: 6,
        itemKey: 'grama.6',
        name: 'Rajada de Espinhos',
        nameJp: 'Roku no Kata - Toge no Bakufū',
        sheet: `${FILE}:L146-L174`,
        maneuver: ATAQUE,
        unresolved: [
            'L164: Acerto Crítico de cada espinho causa 150% do dano, arredondado para cima, em vez de 200%: multiplicador de crítico sem campo.',
            'L168: Efeito de Contato: com 1 ou 2 espinhos acertando, aplica uma vez; com 3 ou mais, até 3 acertos: contagem de Efeito de Contato sem campo.',
            'L172: Sinergia com Aliados: cada espinho bem-sucedido permite que um aliado de Respiração compatível, que já usou a Respiração da Recuperação, recupere um uso: efeito em outro personagem sem campo.',
            'L174: Respirações de Sinergia (Flores, Insetos, Madeira e Luz): sem campo.',
        ],
        levels: [
            ['L156;L152;L166', '1d6', 2, false],
            ['L158;L152;L166', '1d6', 3, true],
            ['L160;L152;L166', '2d4', 3, true],
            ['L162;L152;L166', '2d6', 4, true],
        ].map(([src, dice, pdr, comDex], i) =>
            nivel(i + 1, src, 'ataque-multiplo', {
                cost: { pdr },
                attack: { roll: 'acerto', count: 5, perAttackRoll: true },
                damage: [
                    dmg(dice, {
                        type: 'Cortante',
                        attrs: comDex ? ['DEX'] : [],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'ataque',
                        condition: 'Bloqueio contra os espinhos: -2 (L166)',
                    }),
                ],
            })
        ),
    }),
    /* 7º Estilo, Especial/Única: golpe de área com dano por turno; Nível 1 é lacuna (L184-L200). */
    forma({
        ordinal: 7,
        itemKey: 'grama.7',
        name: 'Terra Devastada',
        nameJp: 'Shichi no Kata - Arechi',
        sheet: `${FILE}:L178-L200`,
        maneuver: ESPECIAL_OU_UNICA,
        unresolved: [
            'L200: área é o campo de batalha inteiro, sem alcance máximo nem teste defensivo: raio e teste não tipados (area.radius fica nulo).',
        ],
        levels: [
            gap(1, 'L188'),
            terraDevastada(2, 'L190', '8d4', 5, 2),
            terraDevastada(3, 'L192', '8d6', 6, 3),
            terraDevastada(4, 'L194', '8d8', 7, 4),
        ],
    }),
];

export const COMBOS = [];
