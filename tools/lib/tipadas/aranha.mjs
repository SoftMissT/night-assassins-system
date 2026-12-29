/**
 * Respiração da Aranha, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Aranha.md.
 * Variações (1º Estilo com 3, 6º com 2) são Itens próprios com o mesmo groupKey. Dano Venenoso usa `type: 'Venenoso'`
 * de DAMAGE_TYPES junto ao status Envenenamento (apply) na 4ª Forma.
 */
import { buff, dmg, forma, manobra, nivel, passiva, status, teste } from './base.mjs';
export const KEY = 'aranha';
export const FILE = 'Respiração da Aranha.md';
/** Linhas que não viram Item: frontmatter e introdução (a ficha não tem notas finais). */
export const LORE = Object.freeze([{ from: 1, to: 23, kind: 'frontmatter', title: 'Frontmatter e introdução da Respiração da Aranha' }]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const MOV_ESP = manobra('Movimento + Especial', 'and', ['movimento', 'especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const DA_ARMA = () => dmg('', { type: 'da-arma', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Sensação de Queda',
        sheet: `${FILE}:L70-L76`,
        kind: 'passiva',
        order: 1,
        src: 'L72;L74;L76',
        effects: [
            { name: 'Ataque Padrão adicional', note: 'ao aplicar uma variação da 1ª Forma, 1 Ataque Padrão adicional contra o mesmo inimigo (L72)' },
            { name: 'Nova variação', note: 'para acrescentar outra variação, paga o dobro do PDR normal (L74)' },
        ],
        unresolved: ['L76: limite de 1 Ataque Padrão adicional por turno, sem gerar outro pela mesma passiva: limite sem campo.'],
    }),
];
const tAlvo = (cd) => teste('FDV', { base: cd, attrs: ['CAR'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' });
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Corrente de Teias Traçantes: Especial; 3 variações, escolhidas antes do Acerto; o efeito só vale se acertar. */
    forma({
        ordinal: 1,
        itemKey: 'aranha.1.1',
        groupKey: 'aranha.1',
        variantLabel: '1ª Variação - Enredar Presa',
        name: 'Corrente de Teias Traçantes',
        nameJp: 'Ichi no Kata - Uebu Chēn no Torēsu',
        sheet: `${FILE}:L24-L44`,
        maneuver: ESPECIAL,
        unresolved: ['L32: escolha de variação antes do Acerto: o efeito só vale se o ataque atingir; a escolha não tem campo.'],
        levels: [
            nivel(1, 'L36;L34;L44', 'texto', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                unresolved: ['L36: Deslocamento do alvo reduzido à metade por 2 turnos: redução de movimento sem campo.'],
            }),
            nivel(2, 'L38;L34;L44', 'utilidade', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                buff: [buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Enredar Presa: −2 em Esquiva do alvo (L38); Deslocamento à metade (L36) não tipado' })],
                unresolved: ['L38: Deslocamento reduzido à metade por 2 turnos: redução de movimento sem campo.'],
            }),
            nivel(3, 'L40;L34;L44', 'utilidade', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto' },
                buff: [buff('esquiva', -3, { target: 'alvo', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Enredar Presa: −3 em Esquiva do alvo (L40)' })],
                unresolved: ['L40: Deslocamento reduzido à metade por 2 turnos: redução de movimento sem campo.'],
            }),
            nivel(4, 'L42;L34;L44', 'texto', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                unresolved: ['L42: alvo sem Esquiva durante o efeito e com Deslocamento à metade: nenhum campo de bloqueio de Esquiva.'],
            }),
        ],
    }),
    forma({
        ordinal: 1,
        itemKey: 'aranha.1.2',
        groupKey: 'aranha.1',
        variantLabel: '2ª Variação - Perfuração',
        name: 'Corrente de Teias Traçantes',
        nameJp: 'Ichi no Kata - Uebu Chēn no Torēsu',
        sheet: `${FILE}:L46-L56`,
        maneuver: ESPECIAL,
        levels: [
            nivel(1, 'L48;L46;L56', 'ataque', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg('', { type: 'Perfurante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L50;L46;L56', 'ataque', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg('', { type: 'Perfurante', attrs: ['DEX'], flat: 2, scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L52;L46;L56', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg('', { type: 'Perfurante', attrs: ['DEX'], flat: 2, scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { amountAttrs: ['FDV'], perTurn: true, duration: { turns: 2, until: '' }, stacking: 'nenhum', condition: 'acerto' })],
                unresolved: ['L52: Sangramento igual à FDV por 2 turnos: não se acumula com novas aplicações desta variação (L56): limite de acúmulo fora do campo.'],
            }),
            nivel(4, 'L54;L46;L56', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg('', { type: 'Perfurante', attrs: ['DEX'], flat: 4, scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { amountAttrs: ['FDV'], flat: 2, perTurn: true, duration: { turns: 2, until: '' }, stacking: 'nenhum', condition: 'acerto' })],
                unresolved: ['L54: Sangramento de FDV + 2 por 2 turnos: o valor fixo +2 soma ao atributo, não tipado como um valor só.'],
            }),
        ],
    }),
    forma({
        ordinal: 1,
        itemKey: 'aranha.1.3',
        groupKey: 'aranha.1',
        variantLabel: '3ª Variação - Terror',
        name: 'Corrente de Teias Traçantes',
        nameJp: 'Ichi no Kata - Uebu Chēn no Torēsu',
        sheet: `${FILE}:L58-L68`,
        maneuver: ESPECIAL,
        levels: [
            nivel(1, 'L62;L60', 'ataque-teste-alvo', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                test: tAlvo(8),
                unresolved: ['L62: o inimigo perde sua Ação Especial na falha: perda de ação sem campo.'],
            }),
            nivel(2, 'L64;L60', 'ataque-teste-alvo', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                test: tAlvo(10),
            }),
            nivel(3, 'L66;L60', 'ataque-teste-alvo', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto' },
                test: tAlvo(10),
                unresolved: ['L66: o inimigo perde Ação Especial e Ação Única na falha: perda de ações sem campo.'],
            }),
            nivel(4, 'L68;L60', 'ataque-teste-alvo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                test: tAlvo(12),
                unresolved: ['L68: mantém as penalidades anteriores (perda de ações): sem campo para a penalidade acumulada.'],
            }),
        ],
    }),
    /* 2ª Disparada: Única; +3, +5, +7 e +9 m de Deslocamento neste turno. */
    forma({
        ordinal: 2,
        itemKey: 'aranha.2',
        name: 'Disparada',
        nameJp: 'Ni no Kata - Shotto',
        sheet: `${FILE}:L80-L96`,
        maneuver: UNICA,
        unresolved: ['L96: combinação com o 3º Estilo (limiar de Acerto Crítico): efeito de combinação não tipado.'],
        levels: [
            [1, 'L88', 1, 3],
            [2, 'L90', 1, 5],
            [3, 'L92', 2, 7],
            [4, 'L94', 2, 9],
        ].map(([n, line, pdr, mov]) =>
            nivel(n, `${line};L82;L86;L96`, 'utilidade', {
                cost: { pdr },
                buff: [buff('deslocamento', mov, { target: 'self', duration: 'turno' })],
            })
        ),
    }),
    /* 3ª Pular e Matar: Ataque; converte Movimento e Ação Especial em ataques adicionais; bônus de Acerto e dano. */
    forma({
        ordinal: 3,
        itemKey: 'aranha.3',
        name: 'Pular e Matar',
        nameJp: 'San no Kata - Janpu Shite Korosu',
        sheet: `${FILE}:L100-L126`,
        maneuver: ATAQUE,
        unresolved: [
            'L110: Ações Únicas e Reações não podem ser convertidas: regra de conversão sem campo.',
            'L122: combinação com o 2º Estilo reduz o limiar de Acerto Crítico em 1 por Nível de Respiração: efeito não tipado.',
        ],
        levels: [
            [1, 'L112', 2, 'Converte Movimento e Ação Especial em até 2 ataques adicionais (L108); sem bônus de Acerto.', []],
            [2, 'L114', 2, '+1 de Acerto até o fim do turno (L114).', [buff('acerto', 1, { target: 'self', duration: 'turno' })]],
            [3, 'L116', 3, '+2 de Acerto até o fim do turno (L116).', [buff('acerto', 2, { target: 'self', duration: 'turno' })]],
            [4, 'L118', 3, '+2 de Acerto e +2 de dano por ataque bem-sucedido até o fim do turno (L118).', [buff('acerto', 2, { target: 'self', duration: 'turno' }), buff('dano-final', 2, { target: 'self', duration: 'turno' })]],
        ].map(([n, line, pdr, nota, extras]) =>
            nivel(n, `${line};L108;L120`, 'ataque-extra', {
                cost: { pdr },
                attack: { roll: 'acerto', extraAttacks: 2 },
                buff: [
                    ...extras,
                    buff('esquiva', -2, { target: 'self', duration: 'turno', turns: 1, condition: 'Guarda Exposta: após usar a técnica (L120)' }),
                    buff('bloqueio', -2, { target: 'self', duration: 'turno', turns: 1, condition: 'Guarda Exposta: após usar a técnica (L120)' }),
                ],
                unresolved: [`${line}: ${nota} A quantidade de ataques depende das ações Movimento e Especial disponíveis: extraAttacks é o máximo.`],
            })
        ),
    }),
    /* 4ª Vingança: Ataque; exige ter sido atingido no último turno do inimigo; +1 de Acerto; Veneno de contato. */
    forma({
        ordinal: 4,
        itemKey: 'aranha.4',
        name: 'Vingança',
        nameJp: 'Shi no Kata - Fukushū',
        sheet: `${FILE}:L130-L150`,
        maneuver: ATAQUE,
        levels: [
            [1, 'L142', 2, '1d4', null],
            [2, 'L144', 3, '2d6', null],
            [3, 'L146;L144', 3, '2d6', 10],
            [4, 'L148', 4, '2d8', 12],
        ].map(([n, line, pdr, die, cd]) =>
            nivel(n, `${line};L138;L140;L150`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto', bonus: 1 },
                requires: [{ kind: 'ataque-recebido', value: 'atingido por ataque não defendido no último turno do inimigo; mesmo adversário (L138)' }],
                damage: [
                    dmg(die, {
                        type: 'Venenoso',
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'inicio-do-turno',
                    }),
                ],
                apply: [
                    status('envenenado', {
                        once: true,
                        duration: { turns: 1, until: 'proximo-turno' },
                        condition: 'acerto',
                    }),
                    ...(cd
                        ? [status('amedrontado', { duration: { turns: 1, until: 'proximo-turno' }, condition: 'acerto', test: tAlvo(cd) })]
                        : []),
                ],
                unresolved: [
                    `${line}: dano de Veneno ${die} + FDV aplicado uma vez no início do próximo turno do inimigo (L150).`,
                    ...(cd ? [`${line}: teste de FDV ou SAB à escolha do alvo contra CD ${cd} + CAR: o atributo fixo é FDV.`] : []),
                ],
            })
        ),
    }),
    /* 5ª O Brilho dos Olhos Mortos: Especial; bônus temporários de SAB, DEX e Iniciativa (fora dos campos de buff). */
    forma({
        ordinal: 5,
        itemKey: 'aranha.5',
        name: 'O Brilho dos Olhos Mortos',
        nameJp: 'Go no Kata - Shinda Me no Kagayaki',
        sheet: `${FILE}:L154-L172`,
        maneuver: ESPECIAL,
        unresolved: ['L162: duração de até 5 minutos, encerrada no fim do primeiro turno de combate: duração em minutos sem campo.'],
        levels: [
            [1, 'L164', 1, '+1 em SAB e DEX (L164).'],
            [2, 'L166', 2, '+2 em SAB e DEX (L166).'],
            [3, 'L168', 3, '+2 em SAB e DEX e +3 em Iniciativa (L168).'],
            [4, 'L170', 3, '+2 em SAB e DEX e +5 em Iniciativa (L170).'],
        ].map(([n, line, pdr, nota]) =>
            nivel(n, `${line};L158;L172`, 'texto', {
                cost: { pdr },
                unresolved: [`${line}: ${nota} Atributos e Iniciativa não são alvos de buff no contrato.`],
            })
        ),
    }),
    /* 6ª A Imparável Linha do Destino: Movimento + Especial ou Reação; duas variações. */
    forma({
        ordinal: 6,
        itemKey: 'aranha.6.1',
        groupKey: 'aranha.6',
        variantLabel: '1ª Variação - Fio do Destino',
        name: 'A Imparável Linha do Destino',
        nameJp: 'Roku no Kata - Tomaranai Unmei-sen',
        sheet: `${FILE}:L176-L206`,
        maneuver: MOV_ESP,
        unresolved: ['L190: requisito "acertar um ataque à distância": sem campo de requisito; não bloqueado.'],
        levels: [
            [1, 'L196', 2, 'Perfurante de 1 por metro afastado (L196).'],
            [2, 'L198', 3, 'Perfurante de 2 por metro afastado (L198).'],
            [3, 'L200', 4, 'Perfurante de 2 por metro e Veneno de 1 por turno do inimigo (L200).'],
            [4, 'L202', 5, 'Perfurante de 2 por metro e Veneno de 2 por turno (L202).'],
        ].map(([n, line, pdr, nota]) =>
            nivel(n, `${line};L192;L194;L204;L206`, 'texto', {
                cost: { pdr },
                attack: { roll: 'nenhum' },
                unresolved: [`${line}: ${nota} Dano automático por metro afastado: unidade "metro" fora de PER_UNITS.`],
            })
        ),
    }),
    forma({
        ordinal: 6,
        itemKey: 'aranha.6.2',
        groupKey: 'aranha.6',
        variantLabel: '2ª Variação - Rede Defensiva',
        name: 'A Imparável Linha do Destino',
        nameJp: 'Roku no Kata - Tomaranai Unmei-sen',
        sheet: `${FILE}:L208-L224`,
        maneuver: REACAO,
        unresolved: ['L222: bônus não se estende a novas ações do inimigo: escopo por ação não tem campo.'],
        levels: [
            [1, 'L214', 2],
            [2, 'L216', 2],
            [3, 'L218', 4],
            [4, 'L220', 4],
        ].map(([n, line, pdr]) =>
            nivel(n, `${line};L210;L212;L222;L224`, 'utilidade', {
                cost: { pdr },
                buff: [buff('bloqueio', 0, { target: 'self', duration: 'reacao', attrOpt: ['DEX', 'FDV'], condition: 'contra o ataque à distância anunciado: +DEX ou FDV à escolha (L214)' })],
                unresolved: n >= 3 ? [`${line}: o bônus vale para todas as rolagens de Bloqueio contra a mesma ação inimiga: escopo por ação não tipado.`] : [],
            })
        ),
    }),
];
/* ------------------------------------------------------------------ combinações */
export const COMBOS = [];
