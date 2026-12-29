/**
 * Respiração do Amor, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Amor.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível; custo e dados saem das linhas citadas. O recurso é o Fervor (passiva Devoção
 * Absoluta, ver plans/lotes/recursos-amor.md).
 *
 * Fonte: o arquivo termina com o embed `![[Respiração do Corvo]]` (L316) e o frontmatter tem o título do Corvo (L2).
 * Nada do Corvo é transcrito aqui: o embed é uma transclusão do Obsidian, não texto desta Respiração.
 */
import { buff, dmg, extra, forma, ganho, gap, manobra, nivel, passiva, patamar, perda, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'amor';
export const FILE = 'Respiração do Amor.md';

/** Linhas que não viram Item: frontmatter (com o título do Corvo, ver acima), introdução e identidade. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração do Amor (título do Corvo na ficha: divergência de fonte)',
    },
    {
        from: 12,
        to: 22,
        kind: 'introducao',
        title: 'Introdução da Respiração do Amor',
    },
    {
        from: 308,
        to: 316,
        kind: 'identidade',
        title: 'Identidade da Respiração do Amor (com o embed do Corvo na L316, não transcrito)',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Devoção Absoluta',
        sheet: `${FILE}:L26-L56`,
        kind: 'passiva',
        order: 1,
        src: 'L28;L30;L32;L36;L38;L40;L42;L44;L46;L48;L50;L52;L54;L56',
        resources: [
            recursoPassiva({
                name: 'Fervor',
                unit: 'pontos',
                cap: 6,
                gains: [
                    ganho('acerto', 1, { condition: 'ao acertar pelo menos um ataque de uma Forma da Respiração do Amor (L40)' }),
                    ganho('bloqueio', 1, { condition: 'ao proteger a Fonte de Amor Eterno com sucesso (L40)' }),
                ],
                losses: [perda('combate', 'desaparece ao final do combate ou quando o praticante fica Inconsciente (L50)')],
                spends: [
                    {
                        stat: 'dano-final',
                        value: 0,
                        dice: '1d6',
                        rate: 2,
                        condition: 'Devoção Absoluta, 6 Fervor: 2 Fervor por +1d6 Cortante em ataque bem-sucedido, uma vez por rodada (L48)',
                    },
                ],
                tiers: [
                    patamar(2, {
                        buff: [buff('esquiva', 1, { target: 'self', duration: 'combate', condition: '2 Fervor: Dedicação (L44)' })],
                    }),
                    patamar(4, {
                        buff: [buff('acerto', 1, { target: 'self', duration: 'combate', condition: '4 Fervor: Ardor, com técnicas do Amor (L46)' })],
                    }),
                    patamar(6, {
                        note: '6 Fervor: Devoção Absoluta, consome 2 Fervor para +1d6 Cortante (L48)',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        limits: { perRound: 2 },
        unresolved: [
            'L30: Fonte de Amor Eterno: vínculo com um aliado, escolhido fora de combate, com um único vínculo por vez: sem campo.',
            'L32: +1 em testes sociais de CAR, INT e SAB para o aliado da Fonte, enquanto o praticante estiver presente: sem campo social.',
            'L54: Retribuição Apaixonada: +1 em Acerto contra o agressor até o fim do próximo turno do praticante, sem acumular consigo: duração e não acúmulo sem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais',
        sheet: `${FILE}:L278-L304`,
        kind: 'regra',
        order: 2,
        src: 'L282;L284;L286;L288;L290;L292;L294;L296;L298;L300;L302;L304',
        unresolved: [
            'L286: os benefícios da própria Respiração não concedem mais de +2 em Acerto ao mesmo personagem por acúmulo de técnicas: teto global sem campo.',
            'L288: dano adicional de Fervor limitado a +1d6 em um ataque bem-sucedido por rodada, com 2 Fervor: limite já coberto em limits.perRound e spends da passiva Devoção Absoluta.',
            'L300: Reações limitadas a uma por rodada, salvo exceção expressa: limite de Reação do sistema, sem campo nesta Respiração.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Nível da 4ª Forma (Na Próxima Vida): bônus para o aliado e, no 3º e 4º, para o praticante; uma vez por combate. */
function naProximaVida(level, src, pdr, buffs) {
    return nivel(level, src, 'utilidade', {
        cost: { pdr },
        buff: buffs,
        limits: { perCombat: 1 },
    });
}

export const FORMAS = [
    /* 1ª Forma, Especial: ataques padrão adicionais no turno; +1 Acerto no 1º ataque a partir do Nível 3 (L62-L80). */
    forma({
        ordinal: 1,
        itemKey: 'amor.1',
        name: 'Arrepios do Primeiro Amor',
        nameJp: 'Ichi no Kata - Hatsukoi no Wananaki',
        sheet: `${FILE}:L60-L80`,
        maneuver: ESPECIAL,
        unresolved: [
            'L78: o Fervor é recebido uma única vez pela execução, mesmo com vários acertos: a regra fica na passiva (limits.perRound), sem campo de ganho por execução.',
        ],
        levels: [
            ['L68', 2, 1, 0],
            ['L70', 4, 2, 0],
            ['L72', 4, 2, 1],
            ['L74', 6, 3, 1],
        ].map(([src, pdr, extraAttacks, bonus], i) =>
            nivel(i + 1, src, 'ataque-extra', {
                cost: { pdr },
                attack: { roll: 'acerto', perAttackRoll: true, extraAttacks, bonus },
                unresolved: bonus ? [`${src}: +1 em Acerto apenas no primeiro ataque da sequência (L72), sem campo de escopo por ataque.`] : [],
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            })
        ),
    }),
    /* 2ª Forma, Especial: alcance maior (aumento, não alcance total); Desequilibrado por teste de DEX (L86-L102). */
    forma({
        ordinal: 2,
        itemKey: 'amor.2',
        name: 'Angústia que Envolve o Amor',
        nameJp: 'Ni no Kata - Ōnō Meguru Koi',
        sheet: `${FILE}:L84-L102`,
        maneuver: ESPECIAL,
        unresolved: [
            'L92: o número é o aumento de alcance (1,5 m, 3 m, 4,5 m ou 6 m), guardado em range.m; o alcance total depende da arma (sem campo).',
            'L96: contorna cobertura parcial quando há trajetória física possível: sem campo.',
            'L100: o aumento de alcance não atravessa paredes nem obstáculos sólidos: sem campo.',
            'L102: Desequilibrado: −2 na próxima Defesa do inimigo, sem duração fixa na ficha: duração sem campo.',
        ],
        levels: [
            nivel(1, 'L92', 'texto', {
                cost: { pdr: 1 },
                range: { m: 1.5, target: '' },
                unresolved: ['L92: aumenta em 1,5 m o alcance do próximo Ataque Padrão ou Técnica de Ataque: modificador do próximo ataque, sem campo de alcance.'],
            }),
            nivel(2, 'L94', 'status-no-alvo', {
                cost: { pdr: 2 },
                range: { m: 3, target: '' },
                test: teste('DEX', { base: 10, attrs: ['DEX'] }, { who: 'alvo', onFail: 'status' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
                unresolved: ['L94: o teste de DEX vale se o próximo ataque acertar: condição de acerto do ataque seguinte sem campo.'],
            }),
            nivel(3, 'L96', 'texto', {
                cost: { pdr: 3 },
                range: { m: 4.5, target: '' },
                unresolved: ['L96: o alcance contorna cobertura parcial quando há trajetória física possível: sem campo.'],
            }),
            nivel(4, 'L98', 'utilidade', {
                cost: { pdr: 4 },
                range: { m: 6, target: '' },
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', condition: 'próximo ataque: +1 em Acerto (L98), com alcance de 6 m' })],
            }),
        ],
    }),
    /* 3ª Forma, Ataque: salto com dano por DEX; no 3º e 4º, VIT CD 10 + CAR ou Desorientado; uma rolagem (L106-L126). */
    forma({
        ordinal: 3,
        itemKey: 'amor.3',
        name: 'Chuva de Gatinhos Amorosos',
        nameJp: 'San no Kata - Koi Neko Shigure',
        sheet: `${FILE}:L106-L126`,
        maneuver: ATAQUE,
        unresolved: [
            'L122: deslocamento de até 3 m no salto, sem Ataques de Oportunidade nesse trecho: deslocamento de ativação sem campo.',
            'L124: todos os golpes são resolvidos por uma rolagem e o dano é aplicado uma vez: escopo de golpes sem campo.',
        ],
        levels: [
            ['L114', '2d6', 3, false],
            ['L116', '3d6', 3, false],
            ['L118', '4d6', 4, true],
            ['L120', '5d6', 5, true],
        ].map(([src, dados, pdr, comVit], i) =>
            nivel(i + 1, src, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(dados, { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                ...(comVit
                    ? {
                          test: teste('VIT', { base: 10, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                          apply: [status('desorientado', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' })],
                      }
                    : {}),
            })
        ),
    }),
    /* 4ª Forma, Única: aliado a até 9 m com bônus de Acerto e dano por 2 turnos; uma vez por combate (L136-L152). */
    forma({
        ordinal: 4,
        itemKey: 'amor.4',
        name: 'Na Próxima Vida...',
        nameJp: 'Shi no Kata - Tsugi no Jinsei de...',
        sheet: `${FILE}:L132-L152`,
        maneuver: UNICA,
        unresolved: [
            'L150: as novas fontes de bônus de Acerto da Respiração do Amor não elevam o benefício de Acerto de um personagem acima de +2: teto global sem campo.',
            'L152: se o aliado for a Fonte de Amor Eterno, recebe +1 na próxima Defesa enquanto a técnica estiver ativa: condição de vínculo sem campo.',
        ],
        levels: [
            naProximaVida(1, 'L140', 2, [
                buff('acerto', 1, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado escolhido a até 9 m, 2 turnos incluindo a ativação (L138)' }),
            ]),
            naProximaVida(2, 'L142', 3, [
                buff('acerto', 1, { target: 'aliado', duration: 'turno', turns: 2, condition: 'mantém o bônus do Nível 1 (L142)' }),
                buff('dano-final', 1, { target: 'aliado', duration: 'turno', turns: 2, condition: '+1 de dano no primeiro ataque bem-sucedido de cada turno (L142)' }),
            ]),
            naProximaVida(3, 'L144', 4, [
                buff('acerto', 2, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado +2 em Acerto (L144)' }),
                buff('acerto', 1, { target: 'self', duration: 'turno', turns: 2, condition: 'praticante +1 em Acerto (L144)' }),
            ]),
            naProximaVida(4, 'L146', 5, [
                buff('acerto', 2, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado +2 em Acerto (L146)' }),
                buff('dano-final', 2, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado +2 de dano no primeiro ataque bem-sucedido de cada turno (L146)' }),
                buff('acerto', 1, { target: 'self', duration: 'turno', turns: 2, condition: 'praticante mantém +1 em Acerto (L146)' }),
            ]),
        ],
    }),
    /* 5ª Forma, Especial: 2d8 a 4d8 no próximo Ataque Padrão; opções da Fonte de Amor Eterno pagas a mais; Nível 1 é lacuna (L156-L184). */
    forma({
        ordinal: 5,
        itemKey: 'amor.5',
        name: 'Amor Oscilante, Garras Desordenadas',
        nameJp: 'Go no Kata - Yurameku Renjō Midarezume',
        sheet: `${FILE}:L156-L184`,
        maneuver: ESPECIAL,
        unresolved: [
            'L176: ao acertar, pode pagar 2 PDR adicionais para escolher um dos efeitos da Fonte de Amor Eterno: custo adicional fora da linha de cada nível, sem campo de opção.',
            'L178: Romeu e Julieta: a Fonte recebe Vantagem no próximo ataque até o fim do próximo turno dela: efeito em outro personagem sem campo.',
            'L182: cada efeito da Fonte só uma vez por combate, e uma mesma execução não ativa os dois: limite entre opções sem campo.',
            'L184: Akai-Ito não concede técnicas adicionais, Ações Extras nem novas utilizações da Respiração da Recuperação: sem campo.',
        ],
        levels: [
            gap(1, 'L164'),
            nivel(2, 'L166', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('2d8', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                unresolved: ['L180: Akai-Ito (opção paga, 2 PDR adicionais): 1d4 PDV para o praticante e a Fonte, uma vez por combate: opção sem campo.'],
            }),
            nivel(3, 'L168', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [dmg('3d8', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                unresolved: ['L180: Akai-Ito (opção paga): sem campo.'],
            }),
            nivel(4, 'L170', 'dano-proximo-ataque', {
                cost: { pdr: 6 },
                damage: [dmg('4d8', { type: 'Cortante', attrs: ['CAR'], scope: 'proximo-ataque', when: 'acerto' })],
                unresolved: [
                    'L170: o bônus de CAR é limitado a +4 de bônus fixo: teto escrito como limite, sem campo (flatPerUnit e max não cobrem dado + atributo).',
                    'L180: Akai-Ito (opção paga): sem campo.',
                ],
            }),
        ],
    }),
    /* 6ª Forma, Reação: Bloqueio +2 a +5 contra o ataque anunciado; Juramento de Proteção não tipado (L188-L216). */
    forma({
        ordinal: 6,
        itemKey: 'amor.6',
        name: 'Pata de Gatinha do Amor',
        nameJp: 'Roku no Kata - Neko Ashi Koi Kaze',
        sheet: `${FILE}:L188-L216`,
        maneuver: REACAO,
        unresolved: [
            'L204: a técnica é declarada depois do anúncio do ataque e antes da rolagem de Acerto inimiga: ordem de Reação sem campo.',
            'L206: não funciona contra ataques que impeçam Bloqueio ou Reações: restrição de alvo sem campo.',
            'L210: Juramento de Proteção: 1 PDR adicional para se colocar no lugar da Fonte (até 3 m) e receber o ataque: custo adicional fora da linha do nível, sem campo.',
            'L214: se o Bloqueio tiver sucesso, recebe 1 Fervor, respeitando o limite da passiva: ganho do Fervor fora da passiva sem campo.',
            'L216: uma utilização por rodada, respeitando a Reação disponível: limite de rodada sem campo.',
        ],
        levels: [
            ['L196', 2, 2],
            ['L198', 3, 3],
            ['L200', 4, 4],
            ['L202', 5, 5],
        ].map(([src, pdr, bonus], i) =>
            nivel(i + 1, src, 'reacao-bloqueio', {
                cost: { pdr },
                buff: [
                    buff('bloqueio', bonus, {
                        target: 'self',
                        duration: 'reacao',
                        condition: `+${bonus} em Bloqueio contra o ataque anunciado (${src})`,
                    }),
                ],
            })
        ),
    }),
    /* 7ª Forma, Completa: dano por DEX em 3 níveis; atração de 1,5 m e Desequilibrado por teste de FOR; Nível 1 é lacuna (L220-L238). */
    forma({
        ordinal: 7,
        itemKey: 'amor.7',
        name: 'Dança da Afeição',
        nameJp: 'Shichi no Kata - Ai no Enbu',
        sheet: `${FILE}:L220-L238`,
        maneuver: COMPLETA,
        unresolved: [
            'L232: a atração de 1,5 m para perto depende do teste de FOR do alvo (CD 10 + CAR): o deslocamento forçado sem condição não tem campo; só o teste é tipado.',
            'L236: os movimentos da dança são uma rolagem e não concedem ataques adicionais: escopo sem campo.',
            'L238: o deslocamento forçado não atravessa obstáculos nem transporta o inimigo para espaço ocupado: sem campo.',
        ],
        levels: [
            gap(1, 'L228'),
            nivel(2, 'L230', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                damage: [dmg('3d6', { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                buff: [
                    buff('esquiva', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 1,
                        condition: '+1 na próxima Esquiva até o início do próximo turno (L230)',
                    }),
                ],
            }),
            nivel(3, 'L232', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d6', { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                test: teste('FOR', { base: 10, attrs: ['CAR'] }, { who: 'alvo' }),
            }),
            nivel(4, 'L234', 'ataque', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto' },
                damage: [dmg('5d6', { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                test: teste('FOR', { base: 10, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
        ],
    }),
    /* 8ª Forma, Completa: exige 6 Fervor e consome todos; 4d8 e 5d8 com VIT CD 10 + CAR; Sangramento e Desequilibrado; Níveis 1 e 2 são lacunas (L242-L274). */
    forma({
        ordinal: 8,
        itemKey: 'amor.8',
        name: 'Corte do Elo Carmesim',
        nameJp: 'Hachi no Kata - Ketsuen no Ittō',
        sheet: `${FILE}:L242-L274`,
        maneuver: COMPLETA,
        unresolved: [
            'L262: o praticante recupera PDV igual ao dano efetivo do Sangramento desta Forma, enquanto o Sangramento durar: recuperação vinculada a status sem campo.',
            'L268: o Sangramento não acumula dados com reaplicações, e a recuperação nunca passa do dano efetivo: sem campo.',
            'L274: não ignora Resistências, não causa Dano Verdadeiro e não impede a Defesa do inimigo: sem campo.',
        ],
        levels: [
            gap(1, 'L252'),
            gap(2, 'L254'),
            nivel(3, 'L256;L266', 'ataque', {
                cost: { pdr: 7, extras: [extra('recurso', 6, 'uso', 'Fervor', { all: true })] },
                requires: [{ kind: 'recurso-minimo', value: '6 Fervor (L248)' }],
                limits: { perCombat: 1 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d8', { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('sangramento', {
                        dice: '1d4',
                        perTurn: true,
                        duration: { turns: 2, until: '' },
                        condition: 'falha-no-teste',
                    }),
                ],
            }),
            nivel(4, 'L258;L266;L256', 'ataque', {
                cost: { pdr: 8, extras: [extra('recurso', 6, 'uso', 'Fervor', { all: true })] },
                requires: [{ kind: 'recurso-minimo', value: '6 Fervor (L248)' }],
                limits: { perCombat: 1 },
                attack: { roll: 'acerto' },
                damage: [dmg('5d8', { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('sangramento', { dice: '1d4', perTurn: true, duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('desequilibrado', { condition: 'falha-no-teste' }),
                ],
                unresolved: ['L258: "também" mantém o Sangramento do Nível 3: o dado 1d4 vem de L256, citado aqui (exceção nominal no teste: 4d8 de L256 não é dado deste nível).'],
            }),
        ],
    }),
];

export const COMBOS = [];

