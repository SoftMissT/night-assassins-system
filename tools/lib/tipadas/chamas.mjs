/**
 * Respiração das Chamas, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Chamas.md.
 * `src` = linhas da ficha de onde saiu o nível; `sheet` = seção inteira lida (cobertura). Valores que a ficha não diz
 * ficam em `unresolved` com a linha. Conflitos de fonte ficam em `uncertain`. Tipo de dano que a ficha não diz = 'indefinido'.
 */
import { buff, dmg, extra, forma, gap, manobra, nivel, passiva, recurso, status, teste, combo, recursoPassiva, ganho, perda, patamar } from './base.mjs';

export const KEY = 'chamas';
export const FILE = 'Respiração da Chamas.md';

/** Linhas que não viram Item: frontmatter, introdução e notas de revisão (balanceamento, ver L362-L370). */
export const LORE = Object.freeze([
    { from: 1, to: 11, kind: 'frontmatter', title: 'Frontmatter da ficha' },
    { from: 12, to: 24, kind: 'introducao', title: 'Introdução da Respiração das Chamas' },
    { from: 360, to: 370, kind: 'notas', title: 'Revisões de mesa e pendência de balanceamento' },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const UNICA = manobra('Única', 'one', ['única']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/** Dano da arma (dano normal da arma, somado). Usado nas Formas que dizem "dano da arma + ...". */
const DANO_ARMA = dmg('', { type: 'da-arma', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] }, when: 'acerto' });

/** Fogo Fátuo ganho na arma ao usar a Forma (independe de acertar). */
const fogoFatuo = (n) => recurso('fogo-fatuo', { target: 'self', gain: n, when: 'uso', condition: 'na arma; independe de acertar' });
/** Brasas Ardentes no inimigo ao acertar. */
const brasas = (n, cond = 'ataque que acerta; incluindo o ponto normal da passiva Esquentar') =>
    recurso('brasas', { target: 'inimigo', gain: n, when: 'acerto', condition: cond });

/* ------------------------------------------------------------------ passiva: Esquentar (Brasas e Fogo Fátuo) */

const BRASAS_TIERS = [
    patamar(5, {
        damage: [dmg('1d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        note: 'Patamar de 5: 1d8 de Fogo por turno; o inimigo começa a Queimar (L100).',
    }),
    patamar(10, {
        damage: [dmg('2d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        note: 'Patamar de 10: 2d8 de Fogo por turno; intensificação do dano (L101).',
    }),
    patamar(20, {
        damage: [dmg('3d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        apply: [status('exaustao', { condition: 'ao-atingir-patamar', once: true })],
        note: 'Patamar de 20: 3d8 de Fogo por turno; +1 Ponto de Exaustão, uma única vez (L102, L112).',
    }),
    patamar(30, {
        damage: [dmg('4d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        note: 'Patamar de 30: 4d8 de Fogo por turno; intensificação do dano (L103).',
    }),
    patamar(40, {
        damage: [dmg('5d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        apply: [status('exaustao', { condition: 'ao-atingir-patamar', once: true })],
        note: 'Patamar de 40: 5d8 de Fogo por turno; +1 Ponto de Exaustão, uma única vez (L104, L112).',
    }),
    patamar(50, {
        damage: [dmg('6d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        apply: [
            status('atordoado', {
                duration: { turns: 1, until: '' },
                condition: 'ao-atingir-patamar',
                once: true,
                test: teste('VIT', { base: 8, attrs: ['FOR'], levelHalf: true }, { onSuccess: 'nada', onFail: 'status', once: 'nenhum', who: 'alvo' }),
            }),
        ],
        note: 'Patamar de 50: 6d8 de Fogo por turno; VIT contra CD 8 + FOR + metade do Nível, uma vez; falha = Atordoado 1 turno (L105, L110).',
    }),
    patamar(60, {
        damage: [dmg('8d8', { type: 'Fogo', scope: 'alvo', when: 'inicio-do-turno' })],
        note: 'Patamar de 60: 8d8 de Fogo por turno; Rengoku atingido causa FDV × FOR a mais (L106).',
    }),
];

/**
 * Patamares do Fogo Fátuo (arma). Benefícios de um patamar substituem os anteriores (L124). Sobreaquecimento
 * no 60 (L138) e "+100% de dano final" (L134 e L140, conflito com L368).
 */
const FFT_TIERS = [
    patamar(5, { buff: [buff('acerto', 1, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 1, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })] }),
    patamar(10, { buff: [buff('acerto', 1, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 2, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })] }),
    patamar(20, { buff: [buff('acerto', 2, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 3, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })] }),
    patamar(30, {
        buff: [buff('acerto', 2, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 4, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })],
        damage: [dmg('1d6', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
        note: '+1d6 nas técnicas ofensivas (L131); o dado extra segue o maior patamar e não substitui o dano próprio (L142).',
    }),
    patamar(40, {
        buff: [buff('acerto', 3, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 4, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })],
        damage: [dmg('1d8', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
        note: '+1d8 nas técnicas ofensivas (L132).',
    }),
    patamar(50, {
        buff: [buff('acerto', 3, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }), buff('dano-arma', 5, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' })],
        damage: [dmg('2d8', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
        note: '+2d8 nas técnicas ofensivas (L133).',
    }),
    patamar(60, {
        buff: [
            buff('acerto', 4, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }),
            buff('dano-arma', 6, { duration: 'combate', stacking: 'substitui', condition: 'patamar de Fogo Fátuo' }),
            buff('dano-final', 100, { duration: 'combate', stacking: 'substitui', condition: 'dobra o dano final: decisão do operador (L140); conflita com L134 e L368' }),
        ],
        damage: [
            dmg('3d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' }),
            dmg('', { flat: 12, type: 'Concussão', scope: 'self', when: 'entrada-no-patamar' }),
            dmg('', { flat: 12, type: 'Concussão', scope: 'self', when: 'inicio-do-turno' }),
        ],
        note: 'Patamar de 60: +4 Acerto, +6 na arma, +3d10 nas ofensivas, dano final dobrado (L140); 12 de Concussão ao entrar e no início de cada turno seguinte enquanto houver 60 ou mais (L136-L138).',
    }),
];

const ESQUENTAR = passiva({
    name: 'Esquentar',
    nameJp: 'San no Kata - Hīto Appu',
    sheet: 'L80-L154;L336-L358',
    kind: 'passiva',
    order: 1,
    src: 'L80-L154',
    uncertain: [
        'L134 x L140 x L368: +100% de dano final no patamar 60 de Fogo Fátuo. L134 e L140 dizem que dobra (L140 registra decisão do operador); L368 diz que o multiplicador foi removido e trocado por +3d10. Tipado conforme L140, incerto.',
    ],
    unresolved: [
        'L100: "Queimando" não existe em statuses.mjs; o recorrente vale como dano por turno, sem status próprio.',
        'L101 e L103: "intensificação do dano" não tem valor na ficha; nenhum dado extra é inventado.',
        'L152: curas que não sejam da Respiração da Recuperação não reduzem o Fogo Fátuo; sem campo de origem da cura.',
    ],
    resources: [
        recursoPassiva({
            name: 'Brasas Ardentes',
            unit: 'brasa',
            gains: [ganho('acerto', 1, { condition: 'por inimigo atingido por Ataque Padrão ou técnica ofensiva; técnica com uma rolagem conta uma vez (L90-L94)' })],
            losses: [perda('combate', 'não são apagadas por ação comum; zeradas ao fim do combate (L116, L154)')],
            tiers: BRASAS_TIERS,
            clearsAt: 'combate',
        }),
        recursoPassiva({
            name: 'Fogo Fátuo',
            unit: 'fogo-fatuo',
            gains: [ganho('uso', 0, { condition: 'quantidade indicada em cada Forma; independe de acertar (L120)' })],
            losses: [perda('forma-recuperacao-sucesso', 'com 60 ou mais: reduz para 30, depois da Forma (L148-L150); não desfaz o dano')],
            tiers: FFT_TIERS,
            clearsAt: 'combate',
        }),
    ],
});

export const PASSIVAS = [ESQUENTAR];

/* ------------------------------------------------------------------ Formas */

export const FORMAS = [
    /* 1º Estilo: Especial; dados vão para o próximo ataque bem-sucedido. */
    forma({
        ordinal: 1,
        itemKey: 'chamas.1',
        name: 'Fogo Desconhecido / Tempestade Ígnea',
        nameJp: 'Ichi no Kata - Shiranui',
        sheet: `${FILE}:L26-L47`,
        maneuver: ESPECIAL,
        levels: [
            nivel(1, 'L34;L36;L41;L43', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [dmg('2d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                resource: [fogoFatuo(4)],
            }),
            nivel(2, 'L34;L36;L37;L41;L43', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                attack: { extraAttacks: 1 },
                damage: [dmg('2d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                resource: [fogoFatuo(4)],
            }),
            nivel(3, 'L34;L36;L38;L41;L43', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                attack: { extraAttacks: 1 },
                damage: [
                    dmg('2d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('1d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                resource: [fogoFatuo(4)],
                unresolved: ['L38: +1d4 vale só para o Ataque Padrão adicional; o escopo "proximo-ataque" não separa o golpe adicional do principal (tipado como soma).'],
            }),
            nivel(4, 'L34;L36;L39;L41;L43', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                attack: { extraAttacks: 1 },
                damage: [
                    dmg('2d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('2d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                resource: [fogoFatuo(4)],
                unresolved: ['L39: "+2d4 de dano cada" ao ataque principal e ao adicional; a ficha não diz se substitui o +1d4 do Nível 3. Tipado como 2d4 por ataque (incerto).'],
            }),
        ],
        unresolved: ['L45-L47: combinação com Rengoku é exceção às regras de ação; tipada no combo "Combinação 1º + 9º Estilo".'],
    }),

    /* 2º Estilo: Ataque, um golpe; Acerto Crítico automático. */
    forma({
        ordinal: 2,
        itemKey: 'chamas.2',
        name: 'Céu em Chamas Ascendentes',
        nameJp: 'Ni no Kata - Nobori En Ten',
        sheet: `${FILE}:L51-L76`,
        maneuver: ATAQUE,
        levels: [
            nivel(1, 'L57;L59;L61;L63;L65;L70;L72;L74;L76', 'ataque', {
                cost: { pdr: 3 },
                attack: {
                    roll: 'acerto',
                    critical: 'automatico',
                    conditionalBonus: [{ resource: 'fogo-fatuo', min: 10, bonus: 2 }],
                },
                damage: [DANO_ARMA, dmg('2d10', { type: 'Fogo', scope: 'alvo', when: 'acerto' })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
            nivel(2, 'L57;L59;L61;L63;L66;L70;L72;L74;L76', 'ataque', {
                cost: { pdr: 3 },
                attack: {
                    roll: 'acerto',
                    critical: 'automatico',
                    conditionalBonus: [{ resource: 'fogo-fatuo', min: 10, bonus: 2 }],
                },
                damage: [DANO_ARMA, dmg('4d10', { type: 'Fogo', scope: 'alvo', when: 'acerto' })],
                buff: [buff('bloqueio', -2, { target: 'alvo', duration: 'turno', condition: 'próximos 2 turnos do alvo (L66)' })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
            nivel(3, 'L57;L59;L61;L63;L67;L70;L72;L74;L76', 'ataque', {
                cost: { pdr: 3 },
                attack: {
                    roll: 'acerto',
                    bonus: 1,
                    critical: 'automatico',
                    conditionalBonus: [{ resource: 'fogo-fatuo', min: 10, bonus: 2 }],
                },
                damage: [DANO_ARMA, dmg('6d10', { type: 'Fogo', attrs: ['FOR'], scope: 'alvo', when: 'acerto' })],
                buff: [buff('bloqueio', -2, { target: 'alvo', duration: 'turno', condition: 'próximos 2 turnos do alvo (L66)' })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
            nivel(4, 'L57;L59;L61;L63;L68;L70;L72;L74;L76', 'ataque', {
                cost: { pdr: 3 },
                attack: {
                    roll: 'acerto',
                    bonus: 2,
                    critical: 'automatico',
                    conditionalBonus: [{ resource: 'fogo-fatuo', min: 10, bonus: 2 }],
                },
                damage: [DANO_ARMA, dmg('8d10', { type: 'Fogo', attrs: ['FOR', 'FDV'], scope: 'alvo', when: 'acerto' })],
                buff: [buff('bloqueio', -2, { target: 'alvo', duration: 'turno', condition: 'próximos 2 turnos do alvo (L66)' })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
        ],
    }),

    /* 4º Estilo: Reação. Bloqueio por nível (4.1) e Proteção de Aliados com FFT 30 (4.2). */
    forma({
        ordinal: 4,
        itemKey: 'chamas.4.1',
        groupKey: 'chamas.4',
        variantLabel: 'Bloqueio contra o ataque anunciado',
        name: 'Ondulação da Chama Fluorescente',
        nameJp: 'Shi no Kata - Sei En no Uneri',
        sheet: `${FILE}:L158-L171`,
        maneuver: REACAO,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, `L164;L166;L${167 + n}`, 'reacao-bloqueio', {
                cost: { pdr: [1, 1, 2, 3][n - 1] },
                buff: [buff('bloqueio', n, { target: 'self', duration: 'reacao', condition: 'contra o ataque anunciado' })],
                resource: [fogoFatuo(4)],
            }),
        ),
    }),
    forma({
        ordinal: 4,
        itemKey: 'chamas.4.2',
        groupKey: 'chamas.4',
        variantLabel: 'Proteção de Aliados',
        name: 'Ondulação da Chama Fluorescente',
        nameJp: 'Shi no Kata - Sei En no Uneri',
        sheet: `${FILE}:L158-L175`,
        maneuver: REACAO,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, `L173;L175;L${167 + n}`, 'reacao-protecao', {
                cost: { pdr: [1, 1, 2, 3][n - 1] },
                buff: [buff('bloqueio', n, { target: 'self', duration: 'reacao', condition: 'bônus do nível usado no teste de Bloqueio do aliado' })],
                range: { m: 3, target: 'aliado' },
                requires: [
                    { kind: 'fogo-fatuo-minimo', value: '30' },
                    { kind: 'aliado-proximo', value: 'aliado a até 3 m; consome a Reação e o PDR da Forma (L175)' },
                ],
            }),
        ),
    }),

    /* 5º Estilo: Ataque; Vantagem com 30 Fogo Fátuo. */
    forma({
        ordinal: 5,
        itemKey: 'chamas.5',
        name: 'Tigre Ardente',
        nameJp: 'Go no Kata - Enko',
        sheet: `${FILE}:L179-L202`,
        maneuver: ATAQUE,
        levels: [
            nivel(1, 'L185;L187;L189;L191;L193;L195;L200;L202', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'com 30 ou mais Pontos de Fogo Fátuo (L193)' })],
                resource: [fogoFatuo(6), brasas(9)],
                unresolved: ['L185: "sequência de 3 golpes" é uma única execução com uma rolagem de Acerto (L187, L200); o número de golpes não entra no plano.'],
            }),
            nivel(2, 'L185;L187;L193;L196;L200;L202', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                damage: [dmg('5d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'com 30 ou mais Pontos de Fogo Fátuo (L193)' })],
                resource: [fogoFatuo(6), brasas(9)],
            }),
            nivel(3, 'L185;L187;L193;L197;L200;L202', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                damage: [dmg('6d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'com 30 ou mais Pontos de Fogo Fátuo (L193)' })],
                resource: [fogoFatuo(6), brasas(9)],
            }),
            nivel(4, 'L185;L187;L193;L198;L200;L202', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                damage: [dmg('6d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [status('exaustao', { condition: 'dano-maior-que-30', once: false })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'com 30 ou mais Pontos de Fogo Fátuo (L193)' })],
                resource: [fogoFatuo(6), brasas(9)],
            }),
        ],
    }),

    /* 6º Estilo: área de 10 m com teste de Esquiva CD 16; Nível 1 e 2 são lacunas. */
    forma({
        ordinal: 6,
        itemKey: 'chamas.6',
        name: 'Tormenta de Chamas',
        nameJp: 'Roku no Kata - Honō Arashi',
        sheet: `${FILE}:L206-L227`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L218'),
            gap(2, 'L219'),
            nivel(3, 'L210;L212;L214;L216;L220;L225', 'ataque-area', {
                cost: { pdr: 6 },
                attack: { roll: 'nenhum' },
                damage: [dmg('8d8', { type: 'indefinido', scope: 'area', when: 'sempre', perTarget: true })],
                test: teste('ESQUIVA', { base: 16 }, { onSuccess: 'metade', onFail: 'nada', once: 'por-execucao', who: 'alvo' }),
                area: { shape: 'circulo', radius: 10, length: null, maxTargets: null, includesAllies: true, turns: null },
                resource: [fogoFatuo(7), brasas(11, 'inimigo atingido; aliados na área não recebem (L225)')],
            }),
            nivel(4, 'L210;L212;L214;L216;L220;L221;L223;L225', 'ataque-area', {
                cost: { pdr: 8 },
                attack: { roll: 'nenhum' },
                damage: [
                    dmg('8d8', { type: 'indefinido', scope: 'area', when: 'sempre', perTarget: true }),
                    dmg('1d8', { type: 'indefinido', scope: 'area', when: 'sempre', perTarget: true, perUnit: { unit: 'brasa-no-alvo', attr: '', min: 0, max: null } }),
                ],
                test: teste('ESQUIVA', { base: 16 }, { onSuccess: 'metade', onFail: 'nada', once: 'por-execucao', who: 'alvo' }),
                area: { shape: 'circulo', radius: 10, length: null, maxTargets: null, includesAllies: true, turns: null },
                resource: [fogoFatuo(7), brasas(11, 'inimigo atingido; aliados na área não recebem (L225)')],
            }),
        ],
    }),

    /* 7º Estilo: Única; avanço por nível e teste de VIT para evitar Derrubado. */
    forma({
        ordinal: 7,
        itemKey: 'chamas.7',
        name: 'Universo Flamejante',
        nameJp: 'Shichi no Kata - Kien Banshō',
        sheet: `${FILE}:L229-L252`,
        maneuver: UNICA,
        levels: [
            nivel(1, 'L235;L237;L239;L244;L246;L248', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                damage: [dmg('2d10', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 3, noOA: false },
                test: teste('VIT', { base: 8, attrs: ['FOR'], levelHalf: true }, { onSuccess: 'nada', onFail: 'status', once: 'por-execucao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste', once: true })],
                resource: [fogoFatuo(5), brasas(7)],
                unresolved: ['L239: a linha não traz a CD do teste para evitar Derrubado; usada a CD do Impacto Descendente (L248). Incerto.'],
            }),
            nivel(2, 'L235;L237;L240;L244;L246;L248', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                damage: [dmg('3d10', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 4.5, noOA: false },
                test: teste('VIT', { base: 8, attrs: ['FOR'], levelHalf: true }, { onSuccess: 'nada', onFail: 'status', once: 'por-execucao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste', once: true })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
            nivel(3, 'L235;L237;L241;L244;L246;L248', 'dano-proximo-ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d10', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 6, noOA: false },
                test: teste('VIT', { base: 8, attrs: ['FOR'], levelHalf: true }, { onSuccess: 'nada', onFail: 'status', once: 'por-execucao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste', once: true })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
            nivel(4, 'L235;L237;L242;L244;L246;L248', 'dano-proximo-ataque', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto' },
                damage: [dmg('5d10', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 7.5, noOA: false },
                test: teste('VIT', { base: 8, attrs: ['FOR'], levelHalf: true }, { onSuccess: 'nada', onFail: 'status', once: 'por-execucao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste', once: true })],
                resource: [fogoFatuo(5), brasas(7)],
            }),
        ],
    }),

    /* 8º Estilo: Especial; só Níveis 3 e 4. O custo por turno não tem duração no contrato. */
    forma({
        ordinal: 8,
        itemKey: 'chamas.8',
        name: 'Ignição',
        nameJp: 'Hachi no Kata - Tenka',
        sheet: `${FILE}:L254-L271`,
        maneuver: ESPECIAL,
        levels: [
            gap(1, 'L264'),
            gap(2, 'L265'),
            nivel(3, 'L266;L269;L271', 'dano-proximo-ataque', {
                cost: { pdr: 5, upkeep: { amount: 5, resource: 'PDV', per: 'turno' } },
                damage: [dmg('2d8', { type: 'Concussão', scope: 'proximo-ataque', when: 'sempre' })],
                resource: [fogoFatuo(5)],
                unresolved: [
                    'L266: o custo de 5 PDV por turno vale por 3 turnos; o campo upkeep não tem duração.',
                    'L266: o bônus de +2d8 concussivo vale enquanto a técnica estiver ativa (3 turnos); o estado não é modelado aqui.',
                ],
            }),
            nivel(4, 'L267;L269;L271', 'dano-proximo-ataque', {
                cost: { pdr: 5, upkeep: { amount: 5, resource: 'PDV', per: 'turno' } },
                damage: [dmg('4d8', { type: 'Concussão', scope: 'proximo-ataque', when: 'sempre' })],
                resource: [fogoFatuo(5)],
                unresolved: [
                    'L267: o custo de 5 PDV por turno vale por 3 turnos; o campo upkeep não tem duração.',
                    'L267: o bônus de +4d8 concussivo vale enquanto a técnica estiver ativa (3 turnos); o estado não é modelado aqui.',
                ],
            }),
        ],
    }),

    /* 9º Estilo: Completa; uma vez por combate; FDV do inimigo antes do ataque. Nível 1 é lacuna. */
    forma({
        ordinal: 9,
        itemKey: 'chamas.9',
        name: 'Rengoku',
        nameJp: 'Ku no Kata - Rengoku',
        sheet: `${FILE}:L274-L332`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L298'),
            nivel(2, 'L282;L284;L286;L290;L292;L294;L300;L306;L316', 'ataque-teste-alvo', {
                cost: { pdr: 9 },
                attack: { roll: 'acerto', bonus: 4 },
                test: teste('FDV', { base: 25, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'nada', once: 'por-execucao', who: 'alvo' }),
                damage: [
                    dmg('12d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('4d10', { type: 'Fogo', attrs: ['FOR', 'FDV'], scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'fogo-fatuo', attr: '', min: 0, max: null }, flatPerUnit: 3, scope: 'alvo', when: 'acerto' }),
                    dmg('', { flat: 6, type: 'da-arma', scope: 'alvo', when: 'acerto' }),
                ],
                apply: [
                    status('regeneracao_suprimida', { duration: { turns: 2, until: '' }, condition: 'acerto' }),
                    status('vulneravel', { condition: 'falha-no-teste', once: true }),
                    status('em_chamas', {
                        dice: '1d4',
                        perTurn: true,
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 25, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'nenhum', who: 'alvo' }),
                    }),
                ],
                resource: [fogoFatuo(8), brasas(13, 'Rengoku acerta; incluindo o ponto normal de Esquentar (L286)')],
                limits: { perCombat: 1 },
                unresolved: [
                    'L292: se o inimigo falha no teste de FDV, o golpe acerta sozinho e é Acerto Crítico: o contrato não tem acerto/crítico condicionado a teste.',
                    'L292: "dobrado pelo crítico e dobrado novamente pela Vulnerabilidade": o status Vulnerável não é modelado no executor.',
                    'L314: Encorajado vai a todos os aliados e ao próprio usuário até o fim do combate; apply não tem alvo.',
                    'L316: Em Chamas se apaga com Ação de Movimento, Ataque ou Especial, ou com Água ou Dano Congelante; a duração não é tipada.',
                    'L320: aliados das Respirações Amor, Vento, Magma e Sol gastam 2 PDR cada para +5; custo pago pelos aliados, não tipado aqui.',
                ],
            }),
            nivel(3, 'L282;L284;L286;L290;L292;L294;L302;L306;L316', 'ataque-teste-alvo', {
                cost: { pdr: 11 },
                attack: { roll: 'acerto', bonus: 4 },
                test: teste('FDV', { base: 33, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'nada', once: 'por-execucao', who: 'alvo' }),
                damage: [
                    dmg('21d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('8d10', { type: 'Fogo', scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'attr', attr: 'FOR', min: 0, max: null }, flatPerUnit: 6, scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'attr', attr: 'FDV', min: 0, max: null }, flatPerUnit: 6, scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'fogo-fatuo', attr: '', min: 0, max: null }, flatPerUnit: 10, scope: 'alvo', when: 'acerto' }),
                    dmg('', { flat: 6, type: 'da-arma', scope: 'alvo', when: 'acerto' }),
                ],
                apply: [
                    status('regeneracao_suprimida', { duration: { turns: 2, until: '' }, condition: 'acerto' }),
                    status('vulneravel', { condition: 'falha-no-teste', once: true }),
                    status('em_chamas', {
                        dice: '1d4',
                        perTurn: true,
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 33, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'nenhum', who: 'alvo' }),
                    }),
                ],
                resource: [fogoFatuo(8), brasas(13, 'Rengoku acerta; incluindo o ponto normal de Esquentar (L286)')],
                limits: { perCombat: 1 },
                unresolved: [
                    'L292: acerto e crítico automáticos quando o inimigo falha no teste de FDV: sem campo condicional.',
                    'L292: Vulnerável dobra o dano: efeito do status não é modelado no executor.',
                    'L312: Brasas Supremas (60 Brasas: FDV × FOR antes dos multiplicadores) não tem campo de produto de atributos.',
                    'L320: custo de 2 PDR por aliado das Respirações Amor, Vento, Magma e Sol; custo pago pelos aliados, não tipado aqui.',
                ],
            }),
            nivel(4, 'L282;L284;L286;L290;L292;L294;L304;L306;L316', 'ataque-teste-alvo', {
                cost: { pdr: 13 },
                attack: { roll: 'acerto', bonus: 4 },
                test: teste('FDV', { base: 40, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'nada', once: 'por-execucao', who: 'alvo' }),
                damage: [
                    dmg('42d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('12d10', { type: 'Fogo', scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'attr', attr: 'FOR', min: 0, max: null }, flatPerUnit: 6, scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'attr', attr: 'FDV', min: 0, max: null }, flatPerUnit: 6, scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'indefinido', perUnit: { unit: 'fogo-fatuo', attr: '', min: 0, max: null }, flatPerUnit: 10, scope: 'alvo', when: 'acerto' }),
                    dmg('1d12', { type: 'Fogo', scope: 'alvo', when: 'acerto', perUnit: { unit: 'brasa-no-alvo', attr: '', min: 0, max: null } }),
                    dmg('', { flat: 6, type: 'da-arma', scope: 'alvo', when: 'acerto' }),
                ],
                apply: [
                    status('regeneracao_suprimida', { duration: { turns: 2, until: '' }, condition: 'acerto' }),
                    status('vulneravel', { condition: 'falha-no-teste', once: true }),
                    status('exaustao', { condition: 'acerto', once: true }),
                    status('em_chamas', {
                        dice: '1d4',
                        perTurn: true,
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 40, attrs: ['FOR', 'FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'nenhum', who: 'alvo' }),
                    }),
                ],
                resource: [fogoFatuo(8), brasas(13, 'Rengoku acerta; incluindo o ponto normal de Esquentar (L286)')],
                limits: { perCombat: 1 },
                unresolved: [
                    'L292: acerto e crítico automáticos quando o inimigo falha no teste de FDV: sem campo condicional.',
                    'L304: Brasas Supremas (60 ou mais Brasas, FDV × FOR antes dos multiplicadores) não tem campo de produto de atributos.',
                    'L320: custo de 2 PDR por aliado das Respirações Amor, Vento, Magma e Sol; custo pago pelos aliados, não tipado aqui.',
                ],
            }),
        ],
        unresolved: [
            'L282: Rengoku não gasta Fogo Fátuo nem remove Brasas do inimigo, e não recebe o antigo +100% de Esquentar (L332).',
        ],
    }),
];

/* ------------------------------------------------------------------ combos */

export const COMBOS = [
    combo({
        name: 'Combinação 1ª + 9ª',
        order: 1,
        sheet: `${FILE}:L45-L47;L324-L332`,
        steps: [
            { form: 'chamas.1', role: 'no mesmo turno de Rengoku (1ª Forma e Ataque Padrão extra)', note: '' },
            { form: 'chamas.9', role: 'Rengoku; mesmo com Ação Completa', note: '' },
        ],
        limit: 'Rengoku: uma vez por combate.',
        limits: { perCombat: 1 },
        requires: 'Fogo Fátuo das duas técnicas é somado antes do dano; Rengoku recebe os dados adicionais do 1º Estilo (L326-L328).',
        unresolved: ['L330: exceção específica às regras de ação (uso no mesmo turno de Rengoku com Ação Completa).'],
    }),
];
