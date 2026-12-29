/**
 * Respiração do Sol, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Sol.md (Lote 1 do Patch 2).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível: linhas que trazem dado de outra regra (ex.: 1d4 de Sangramento, 6d10 da Conclusão) ficam em
 * `unresolved` e não em `src`. Variações são Itens próprios (mesmo `groupKey` da Forma). A 13ª Forma é uma sequência
 * de três turnos: não tem executor, então o nível 4 é `texto` com pendências, e os níveis 1 a 3 são lacunas com a
 * exigência de Nível 4 (L334).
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
    combo,
} from './base.mjs';

export const KEY = 'sol';
export const FILE = 'Respiração do Sol.md';

/** Linhas que não viram Item: frontmatter, introdução e rodapé (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 12,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração do Sol',
    },
    {
        from: 13,
        to: 18,
        kind: 'introducao',
        title: 'Introdução da Respiração do Sol',
    },
    {
        from: 407,
        to: 409,
        kind: 'notas',
        title: 'Rodapé da Respiração do Sol',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ESPECIAL_MOVIMENTO = manobra('Especial + Movimento', 'and', ['especial', 'movimento']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ATAQUE_OU_REACAO = manobra('Ataque ou Reação', 'or', ['ataque', 'reação']);
const ATAQUE_E_ESPECIAL = manobra('Ataque + Especial', 'and', ['ataque', 'especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);
const SEQUENCIA = manobra('Sequência de três Ações Completas', 'one', ['sequência']);

/** Raio ganho ao acertar uma Forma ofensiva (uma Forma com rolagem de Acerto contra o alvo). Teto 6 (L24). */
/* ------------------------------------------------------------------ passivas */

const RAIOS_TIERS = [
    patamar(3, {
        buff: [
            buff('acerto', 1, {
                target: 'self',
                duration: 'turno',
                turns: 1,
                stacking: 'nao-acumula',
                condition: 'primeiro ataque de Forma de cada turno, com 3 a 5 Raios (L40)',
            }),
        ],
        note: '3 a 5 Raios: +1 em Acerto no primeiro ataque de Forma de cada turno (L40).',
    }),
    patamar(6, {
        note: '6 Raios: mantém o bônus de 3 a 5 e permite ativar a 13ª Forma, que consome todos os Raios (L41; L43).',
    }),
];

export const PASSIVAS = [
    passiva({
        name: 'Raios de Luz',
        nameJp: '',
        sheet: 'L20-L45',
        kind: 'recurso',
        order: 1,
        src: 'L20;L22;L24;L26;L28;L30;L32;L35;L37;L39;L41;L43;L45',
        unresolved: [
            'L35: limite de 2 Raios por rodada: o recurso não tem campo de limite por rodada; o ganho fica registrado em condition.',
            'L43: os Raios não substituem PDR e não concedem ações extras (L391): negação, sem efeito tipado.',
        ],
        resources: [
            recursoPassiva({
                name: 'Raios de Luz',
                unit: 'raio',
                cap: 6,
                gains: [
                    ganho('acerto', 1, {
                        bonusIfSwitch: 1,
                        condition:
                            '+1 ao acertar uma Forma ofensiva (L28); +1 adicional se a Forma acertada for diferente da utilizada no turno anterior (L30); limite de 2 Raios por rodada (L35)',
                    }),
                    ganho('esquiva', 1, {
                        condition: '+1 ao evitar um ataque com a 4ª Forma (L32)',
                    }),
                ],
                losses: [
                    perda(
                        'combate',
                        'zerados ao terminar o combate ou ao ficar inconsciente (L43)',
                        null
                    ),
                    perda('uso', 'a 13ª Forma consome todos os Raios (L43; L335)', null),
                ],
                tiers: RAIOS_TIERS,
                clearsAt: 'combate',
            }),
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Sol',
        sheet: 'L389-L405',
        kind: 'regra',
        order: 2,
        src: 'L391;L393;L395;L397;L399;L401;L403;L405',
        unresolved: [
            'L399: o brilho solar é descrição visual; os danos usam os tipos indicados. Não há campo de tipo visual.',
            'L405: uma Ação Única por rodada e Ações Completas consomem Ataque e Movimento: economia de ações não tipada.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */

export const FORMAS = [
    /* 1ª Valsa: Completa; avança 6 m; 2d8 a 5d8 + FDV Cortante; teste de FDV CD 11 dá +1d6. */
    forma({
        ordinal: 1,
        itemKey: 'sol.1',
        name: 'Valsa',
        nameJp: 'Hinokami Kagura - Enbu',
        sheet: `${FILE}:L47-L66`,
        maneuver: COMPLETA,
        unresolved: [
            'L66: uma falha no teste de FDV não cancela o ataque: a ficha não condiciona o golpe ao teste.',
        ],
        levels: [
            nivel(1, 'L55;L49;L53;L64', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 1, vs: 'defesa' },
                damage: [
                    dmg('2d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'sucesso-no-teste' }),
                ],
                test: teste('FDV', { base: 11 }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                move: { distance: 6, noOA: false },
            }),
            nivel(2, 'L57;L49;L53;L64', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: 1, vs: 'defesa' },
                damage: [
                    dmg('3d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'sucesso-no-teste' }),
                ],
                test: teste('FDV', { base: 11 }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                move: { distance: 6, noOA: false },
            }),
            nivel(3, 'L59;L49;L53;L64', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', bonus: 2, critMin: 19, vs: 'defesa' },
                damage: [
                    dmg('4d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'sucesso-no-teste' }),
                ],
                test: teste('FDV', { base: 11 }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                move: { distance: 6, noOA: false },
                unresolved: [
                    'L64: 19 ou 20 natural no Acerto é crítico a partir do Nível 3: a margem de crítico do nível está em critMin.',
                ],
            }),
            nivel(4, 'L61;L49;L53;L64', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', bonus: 2, critMin: 19, vs: 'defesa' },
                damage: [
                    dmg('5d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'sucesso-no-teste' }),
                ],
                test: teste('FDV', { base: 11 }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                move: { distance: 6, noOA: false },
            }),
        ],
    }),
    /* 1ª Valsa, Variação: Valsa Veloz (Requisito: Nível 2 e ter presenciado a 1ª Forma do Trovão). */
    forma({
        ordinal: 1,
        itemKey: 'sol.1.1',
        catalogId: 'sol_01', // variação: aprende pela Forma pai
        groupKey: 'sol.1',
        variantLabel: '1ª Variação - Valsa Veloz',
        name: 'Valsa',
        nameJp: 'Enbu Issen',
        sheet: `${FILE}:L68-L83`,
        maneuver: COMPLETA,
        unresolved: [
            'L72: requisito "ter presenciado a Primeira Forma do Trovão": a ficha não tem campo de requisito de conhecimento.',
            'L76 a L80: o custo de +2/+2/+3 PDR é somado ao custo da Valsa do mesmo nível: a soma entre Itens não é tipada.',
            'L83: a variação mantém os efeitos da Valsa e não concede outro ataque; o ganho de Raios fica com a Valsa (não é duplicado).',
        ],
        levels: [
            gap(1, ''),
            nivel(2, 'L76;L74;L70;L83', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 3, noOA: false },
            }),
            nivel(3, 'L78;L74;L70;L83', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [dmg('3d6', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 3, noOA: false },
            }),
            nivel(4, 'L80;L74;L70;L83', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [dmg('4d6', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                move: { distance: 3, noOA: false },
            }),
        ],
    }),
    /* 2ª Céu Azul: Única; próximo Ataque Padrão ou Forma ofensiva: +1d4/+2d4/+2d6/+3d6 de dano e +1/+1/+2/+2 em Acerto. */
    forma({
        ordinal: 2,
        itemKey: 'sol.2',
        name: 'Céu Azul',
        nameJp: 'Hinokami Kagura - Heki-ra no Ten',
        sheet: `${FILE}:L85-L102`,
        maneuver: UNICA,
        unresolved: [
            'L102: o bônus vale para o próximo Ataque Padrão ou Forma ofensiva do mesmo turno, exceto a 13ª: o escopo "próximo ataque no turno" não tem campo.',
        ],
        levels: [
            nivel(1, 'L93;L87;L91;L102', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [dmg('1d4', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('acerto', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
            nivel(2, 'L95;L87;L91;L102', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [dmg('2d4', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('acerto', 1, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
            nivel(3, 'L97;L87;L91;L102', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('2d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
            nivel(4, 'L99;L87;L91;L102', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [dmg('3d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'proximo-ataque',
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
        ],
    }),
    /* 3ª Espelho Carmesim Ardente: Ataque; bônus de Bloqueio de +2 a +5, com RD 2 a 4 no Nível 2 em diante. */
    forma({
        ordinal: 3,
        itemKey: 'sol.3',
        name: 'Espelho Carmesim Ardente',
        nameJp: 'Hinokami Kagura - Retsujitsu Kōkyō',
        sheet: `${FILE}:L104-L123`,
        maneuver: ATAQUE,
        unresolved: [
            'L121: o benefício dura até o início do próximo turno ou até a primeira tentativa de Bloqueio: a duração "o que vier primeiro" não tem campo.',
            'L123: o agressor que sofre um Bloqueio bem-sucedido corpo a corpo realiza VIT contra CD 10 + FDV; a condição "Bloqueio bem-sucedido corpo a corpo" está no teste do nível.',
        ],
        levels: [
            nivel(1, 'L112;L106;L121;L123', 'reacao-bloqueio', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'próximo Bloqueio (L112)',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
            nivel(2, 'L114;L106;L121;L123', 'reacao-bloqueio', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 3, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'próximo Bloqueio (L114)',
                    }),
                    buff('rd', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque bloqueado (L114)',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
            nivel(3, 'L116;L106;L121;L123', 'reacao-bloqueio', {
                cost: { pdr: 4 },
                buff: [
                    buff('bloqueio', 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'próximo Bloqueio (L116)',
                    }),
                    buff('rd', 3, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque bloqueado (L116)',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
            nivel(4, 'L118;L106;L121;L123', 'reacao-bloqueio', {
                cost: { pdr: 5 },
                buff: [
                    buff('bloqueio', 5, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'próximo Bloqueio (L118)',
                    }),
                    buff('rd', 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque bloqueado (L118)',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
        ],
    }),
    /* 4ª Arco-Íris Parhelion: Reação; +2 a +4 em Esquiva; Nível 1 indisponível. */
    forma({
        ordinal: 4,
        itemKey: 'sol.4',
        name: 'Arco-Íris Parhelion',
        nameJp: "Hinokami Kagura - Gen'nichi Kō",
        sheet: `${FILE}:L125-L144`,
        maneuver: REACAO,
        unresolved: [
            'L142: uma Esquiva bem-sucedida permite executar a 5ª Forma, Variação 1, na mesma Reação: encadeamento entre Itens não tem campo.',
            'L144: o encadeamento vale uma vez por combate e não concede outra Reação: limite do encadeamento, não da Forma.',
        ],
        levels: [
            gap(1, 'L133'),
            nivel(2, 'L135;L129;L131;L142;L144', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque que motivou a Reação (L131)',
                    }),
                ],
            }),
            nivel(3, 'L137;L129;L131;L142;L144', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('esquiva', 3, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque que motivou a Reação (L131)',
                    }),
                ],
            }),
            nivel(4, 'L139;L129;L131;L142;L144', 'utilidade', {
                cost: { pdr: 5 },
                buff: [
                    buff('esquiva', 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'contra o ataque que motivou a Reação (L131)',
                    }),
                ],
            }),
        ],
    }),
    /* 5ª Carruagem de Fogo: sem nível próprio na ficha; só as variações (1: após Parhelion; 2: mortal por cima). */
    forma({
        ordinal: 5,
        itemKey: 'sol.5.1',
        groupKey: 'sol.5',
        variantLabel: '1ª Variação - Após Parhelion',
        name: 'Carruagem de Fogo',
        nameJp: 'Hinokami Kagura - Kasha',
        sheet: `${FILE}:L146-L163`,
        maneuver: REACAO,
        unresolved: [
            'L163: um acerto aplica Desequilibrado se o alvo falhar em VIT contra CD 10 + FDV: o teste é do alvo e a condição fica no teste do nível.',
        ],
        levels: [
            gap(1, 'L158'),
            nivel(2, 'L159;L152;L154;L156;L163', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', advantage: true, vs: 'defesa' },
                damage: [dmg('2d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                requires: [{ kind: 'forma-anterior', value: 'esquiva bem-sucedida com a 4ª Forma (L156)' }],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
            nivel(3, 'L160;L152;L154;L156;L163', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', advantage: true, vs: 'defesa' },
                damage: [dmg('3d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                requires: [{ kind: 'forma-anterior', value: 'esquiva bem-sucedida com a 4ª Forma (L156)' }],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
            nivel(4, 'L161;L152;L154;L156;L163', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', advantage: true, vs: 'defesa' },
                damage: [dmg('4d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                requires: [{ kind: 'forma-anterior', value: 'esquiva bem-sucedida com a 4ª Forma (L156)' }],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            }),
        ],
    }),
    forma({
        ordinal: 5,
        itemKey: 'sol.5.2',
        catalogId: 'sol_05', // variação: aprende pela Forma pai
        groupKey: 'sol.5',
        variantLabel: '2ª Variação - Mortal por Cima',
        name: 'Carruagem de Fogo',
        nameJp: 'Hinokami Kagura - Kasha',
        sheet: `${FILE}:L165-L176`,
        maneuver: ATAQUE_E_ESPECIAL,
        unresolved: [
            'L174: 1 nível de Exaustão para +2d8 de dano, uma única vez por execução: custo opcional com dado extra não tem campo; não é tipado.',
            'L176: não produz crítico automático: a regra de crítico do nível não tem campo.',
        ],
        levels: [
            gap(1, 'L171'),
            gap(2, 'L171'),
            nivel(3, 'L172;L165;L167;L169', 'ataque', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto', advantage: true, vs: 'defesa' },
                damage: [dmg('4d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                requires: [
                    {
                        kind: 'estado-ativo',
                        value: 'alvo Derrubado, Atordoado, Desequilibrado ou sob Restrição de Movimentos (L169)',
                    },
                ],
            }),
            nivel(4, 'L173;L165;L167;L169', 'ataque', {
                cost: { pdr: 9 },
                attack: { roll: 'acerto', advantage: true, vs: 'defesa' },
                damage: [dmg('5d8', { attrs: ['FDV'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                requires: [
                    {
                        kind: 'estado-ativo',
                        value: 'alvo Derrubado, Atordoado, Desequilibrado ou sob Restrição de Movimentos (L169)',
                    },
                ],
            }),
        ],
    }),
    /* 6ª Sol Queimador de Ossos: Única; +1/+2/+2/+3 nas Defesas; Vantagem no próximo Acerto; dano +1d4/+1d6/+1d8 no Nível 2 em diante. */
    forma({
        ordinal: 6,
        itemKey: 'sol.6',
        name: 'Sol Queimador de Ossos',
        nameJp: "Hinokami Kagura - Shakkotsu En'yō",
        sheet: `${FILE}:L178-L197`,
        maneuver: UNICA,
        unresolved: [
            'L197: o bônus de dano vale apenas para um ataque realizado no turno da ativação: escopo de turno não tem campo além do próximo ataque.',
        ],
        levels: [
            nivel(1, 'L186;L180;L195;L197', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('bloqueio', 1, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'próximo Acerto (L186)' }),
                ],
            }),
            nivel(2, 'L188;L180;L195;L197', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [dmg('1d4', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'Vantagem ofensiva mantida (L195)' }),
                ],
            }),
            nivel(3, 'L190;L180;L195;L197', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('1d6', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'Vantagem ofensiva mantida (L195)' }),
                ],
            }),
            nivel(4, 'L192;L180;L195;L197', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [dmg('1d8', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('bloqueio', 3, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L197)' }),
                    buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'Vantagem ofensiva mantida (L195)' }),
                ],
            }),
        ],
    }),
    /* 7ª Lança do Girassol: Ataque ou Reação; 2d6 a 5d6 + FDV Perfurante; Efeito Solar (regeneração suprimida) nos Níveis 3 e 4. */
    forma({
        ordinal: 7,
        itemKey: 'sol.7',
        name: 'Lança do Girassol',
        nameJp: 'Hinokami Kagura - Yōkatotsu',
        sheet: `${FILE}:L199-L222`,
        maneuver: ATAQUE_OU_REACAO,
        unresolved: [
            'L218: no Nível 4, uma vez por combate, um Acerto Crítico converte 1d4 do dano causado em Dano de Ferida: a conversão de dado em Ferida não tem campo.',
            'L220 a L222: variação de Reação (gastar o PDR da Forma +2 para anular um ataque; perde a Ação de Ataque no turno seguinte; uma vez por combate; não anula área nem dano contínuo): sem Item próprio no contrato.',
        ],
        levels: [
            nivel(1, 'L207;L203;L205', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('2d6', { attrs: ['FDV'], type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L209;L203;L205', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('3d6', { attrs: ['FDV'], type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L211;L203;L205;L216', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('4d6', { attrs: ['FDV'], type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
                apply: [status('regeneracao_suprimida', { condition: 'acerto', duration: { turns: 1, until: '' } })],
            }),
            nivel(4, 'L213;L203;L205;L216', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('5d6', { attrs: ['FDV'], type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
                apply: [status('regeneracao_suprimida', { condition: 'acerto', duration: { turns: 2, until: '' } })],
            }),
        ],
    }),
    /* 8ª Névoa de Chama Ardente: Única; −1/−2/−2/−3 na Defesa do alvo; teste de SAB CD 10 + FDV evita. */
    forma({
        ordinal: 8,
        itemKey: 'sol.8',
        name: 'Névoa de Chama Ardente',
        nameJp: 'Hinokami Kagura - Hirin Kagerō',
        sheet: `${FILE}:L224-L245`,
        maneuver: UNICA,
        unresolved: [
            'L241: o alvo resiste com SAB ou INT: a escolha do atributo pelo alvo não tem campo; o teste tipado usa SAB.',
            'L236 e L238: impede Reações contra o golpe: a restrição de Reação não tem campo.',
            'L243: no Nível 4, falhar na resistência e ser atingido aplica Desorientado por 1 turno: a condição conjunta de falha e acerto não tem campo.',
            'L245: a técnica não transforma o golpe em acerto automático: negação, sem efeito tipado.',
        ],
        levels: [
            nivel(1, 'L232;L226;L241;L245', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('defesa', -1, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'alvo sem sucesso no teste de SAB (L241)',
                    }),
                ],
                test: teste('SAB', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada', once: 'por-ativacao', who: 'alvo' }),
            }),
            nivel(2, 'L234;L226;L241;L245', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('defesa', -2, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'alvo sem sucesso no teste de SAB (L241)',
                    }),
                ],
                test: teste('SAB', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada', once: 'por-ativacao', who: 'alvo' }),
            }),
            nivel(3, 'L236;L226;L241;L245', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('defesa', -2, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'alvo sem sucesso no teste de SAB (L241)',
                    }),
                ],
                test: teste('SAB', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada', once: 'por-ativacao', who: 'alvo' }),
            }),
            nivel(4, 'L238;L226;L241;L245', 'utilidade', {
                cost: { pdr: 5 },
                buff: [
                    buff('defesa', -3, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'alvo sem sucesso no teste de SAB (L241)',
                    }),
                ],
                test: teste('SAB', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada', once: 'por-ativacao', who: 'alvo' }),
            }),
        ],
    }),
    /* 9ª Transformação do Sol Potente: Especial + Movimento; +2 a +4 no Acerto, −1 a −2 na Defesa; 1d6 no Nível 4. */
    forma({
        ordinal: 9,
        itemKey: 'sol.9',
        name: 'Transformação do Sol Potente',
        nameJp: 'Hinokami Kagura - Shayō Tenshin',
        sheet: `${FILE}:L247-L264`,
        maneuver: ESPECIAL_MOVIMENTO,
        unresolved: [
            'L264: o bônus ofensivo vale para o próximo ataque do mesmo turno; a penalidade defensiva dura até o início do próximo turno: o escopo "próximo ataque" e a duração ficam em condition.',
        ],
        levels: [
            nivel(1, 'L255;L249;L264', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('acerto', 2, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula' }),
                    buff('defesa', -2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L264)' }),
                ],
            }),
            nivel(2, 'L257;L249;L264', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula' }),
                    buff('defesa', -2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L264)' }),
                ],
            }),
            nivel(3, 'L259;L249;L264', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula' }),
                    buff('defesa', -1, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L264)' }),
                ],
            }),
            nivel(4, 'L261;L249;L264', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('1d6', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('acerto', 4, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula' }),
                    buff('defesa', -2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno (L264)' }),
                ],
            }),
        ],
    }),
    /* 10ª Raio Brilhante de Graça: Completa; área de 3 m (Nível 3) ou 4,5 m (Nível 4); 4d8 a 5d8 + FDV Cortante. */
    forma({
        ordinal: 10,
        itemKey: 'sol.10',
        name: 'Raio Brilhante de Graça',
        nameJp: 'Hinokami Kagura - Kiki Onkō',
        sheet: `${FILE}:L266-L283`,
        maneuver: COMPLETA,
        unresolved: [
            'L283: sucesso na Defesa reduz o dano à metade: a redução por Defesa bem-sucedida não tem campo de área.',
        ],
        levels: [
            gap(1, 'L274'),
            gap(2, 'L274'),
            nivel(3, 'L276;L268;L281;L283', 'ataque-area', {
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                attack: { roll: 'acerto', vs: 'defesa', count: 1, perAttackRoll: false },
                damage: [dmg('4d8', { attrs: ['FDV'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(4, 'L278;L268;L281;L283', 'ataque-area', {
                cost: { pdr: 9 },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: null, includesAllies: false, turns: null },
                attack: { roll: 'acerto', vs: 'defesa', count: 1, perAttackRoll: false },
                damage: [dmg('5d8', { attrs: ['FDV'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
        ],
    }),
    /* 11ª Dança Solar da Auréola do Dragão: Completa; seis golpes de 1d6 ou 1d8 Cortante; Acerto próprio por golpe. */
    forma({
        ordinal: 11,
        itemKey: 'sol.11',
        name: 'Dança Solar da Auréola do Dragão',
        nameJp: 'Hinokami Kagura - Nichiun no Ryū Kaburimai',
        sheet: `${FILE}:L285-L304`,
        maneuver: COMPLETA,
        unresolved: [
            'L300: um mesmo alvo recebe até 3 golpes: limite por alvo não tem campo.',
            'L304: cada acerto consecutivo dá +1 em Acerto ao próximo golpe, até +2; um erro reinicia: bônus de sequência não tem campo.',
            'L302: percorre até 6 m distribuindo os ataques: a distribuição entre alvos não tem campo.',
        ],
        levels: [
            gap(1, 'L293'),
            gap(2, 'L293'),
            nivel(3, 'L295;L287;L289;L300;L302;L304', 'ataque-multiplo', {
                cost: { pdr: 8 },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                move: { distance: 6, noOA: false },
            }),
            nivel(4, 'L297;L287;L289;L300;L302;L304', 'ataque-multiplo', {
                cost: { pdr: 9 },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                move: { distance: 6, noOA: false },
            }),
        ],
    }),
    /* 12ª Chama da Valsa: Única; dois Ataques Padrão com +1 a +2 em Acerto e +1 a +2 de dano; Sangramento 1d4 no Nível 4. */
    forma({
        ordinal: 12,
        itemKey: 'sol.12',
        name: 'Chama da Valsa',
        nameJp: 'Hinokami Kagura - Enbu',
        sheet: `${FILE}:L306-L325`,
        maneuver: UNICA,
        unresolved: [
            'L325: os ataques exigem rolagens independentes e não geram ataques adicionais: a exclusão de ataque extra não tem campo.',
        ],
        levels: [
            nivel(1, 'L314;L308;L325', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 1, count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(2, 'L316;L308;L325', 'ataque-multiplo', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: 1, count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [
                    dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } }),
                    dmg('', { flat: 1, type: 'indefinido', scope: 'alvo', when: 'acerto' }),
                ],
            }),
            nivel(3, 'L318;L308;L325', 'ataque-multiplo', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', bonus: 2, count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [
                    dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } }),
                    dmg('', { flat: 2, type: 'indefinido', scope: 'alvo', when: 'acerto' }),
                ],
            }),
            nivel(4, 'L320;L308;L323;L325', 'ataque-multiplo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', bonus: 2, count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [
                    dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } }),
                    dmg('', { flat: 2, type: 'indefinido', scope: 'alvo', when: 'acerto' }),
                ],
                apply: [
                    status('sangramento', {
                        dice: '1d4',
                        condition: 'acerto-critico',
                        duration: { turns: 2, until: '' },
                    }),
                ],
            }),
        ],
    }),
];

/* ------------------------------------------------------------------ combinações (combos) */

/** A 13ª Forma (A Valsa Completa) é uma sequência de três turnos (L329-L385): combinação, não Forma. */
export const COMBOS = Object.freeze([
    combo({
        name: '13ª Forma - A Valsa Completa',
        order: 1,
        sheet: `${FILE}:L329-L385`,
        src: 'L334;L335;L336;L338;L342;L344;L348;L349;L350;L352;L354;L356;L358;L360;L364;L366;L370;L374;L376;L378;L380;L382;L384',
        steps: [
            { form: 'sol.1', role: '1º turno: 1ª a 4ª (CD 12; 4d8 + FDV Cortante, L348)', note: '' },
            { form: 'sol.5.1', role: '2º turno: 5ª a 8ª (CD 14; 5d8 + FDV Cortante, L349); a 5ª não tem nível próprio, o passo usa a 1ª variação (decisão do operador)', note: '' },
            { form: 'sol.9', role: '3º turno: 9ª a 12ª (CD 16; 6d8 + FDV Cortante, L350)', note: '' },
        ],
        fixedCost: 12,
        costUnit: 'PDR',
        limit: 'Uma utilização por combate.',
        requires: 'Nível 4 de Respiração, FDV 6 ou superior e 6 Raios de Luz (L334)',
        finisher: 'Conclusão: 6d10 + FDV Cortante após o 3º turno, com nova rolagem de Acerto (L366); acerto em Oni impede regeneração por 2 turnos (L370)',
        unresolved: [
            'L334: requisito FDV 6 ou superior: o contrato não tem requisito de atributo mínimo (só DEX).',
            'L344: teste de FDV no início de cada turno para manter a sequência (CD 12, 14 e 16 em L348-L350): sem executor.',
            'L348: 1º turno, Formas 1 a 4, CD 12, dano 4d8 + FDV Cortante; L349: 2º turno, Formas 5 a 8, CD 14, dano 5d8 + FDV Cortante; L350: 3º turno, Formas 9 a 12, CD 16, dano 6d8 + FDV Cortante.',
            'L352 e L358: falha no FDV permite aceitar 1 nível de Exaustão para continuar, no máximo 2 vezes; a terceira falha encerra a dança: sem executor.',
            'L360: falha no Acerto de uma etapa perde só o dano daquela etapa: sem executor.',
            'L364 a L366: ao fim do 3º turno, com ao menos 2 de 3 etapas acertadas, golpe final de 6d10 + FDV Cortante; a regeneração do dano causado fica impedida por 2 turnos (L370): sem executor.',
            'L374 a L384: as doze Formas se encadeiam sem ativação separada; não pagam PDR de novo; impedem outras Formas nos três turnos; Raios não acumulam; ao concluir ou interromper, +1 nível de Exaustão: sem executor.',
            'L335: custo fixo de 12 PDR e todos os Raios acumulados (consumo dos Raios: pendência de execução).',
        ],
    }),
]);

