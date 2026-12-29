/**
 * Respiração da Tormenta, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Tormenta.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): o texto "o dano aumenta…" descreve variação do nível
 * anterior, então o efeito que o nível não repete é herdado. A herança fica tipada e sai em `unresolved` com a linha. Quando
 * o nível restaura a lista de falha inteira (5º Estilo, Nível 3), a lista do nível substitui a anterior, e isso também
 * sai em pendência.
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Nunca cita linha de dados ou de PDR de outro nível.
 * Impacto, Elétrico e Colapso não estão em DAMAGE_TYPES: entram como 'indefinido' com pendência, sem mapear para outro tipo.
 */
import {
    buff,
    dmg,
    extra,
    forma,
    ganho,
    gap,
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

export const KEY = 'tormenta';
export const FILE = 'Respiração da Tormenta.md';

/** Linhas que não viram Item: título, nome japonês e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 13,
        kind: 'introducao',
        title: 'Introdução da Respiração da Tormenta',
    },
]);

/** Dano de Impacto (L96, L308), Elétrico (L136-L148) e Colapso (L290, L316): tipos oficiais em DAMAGE_TYPES. */
const IMPACTO = 'Impacto';
const ELETRICO = 'Elétrico';
const COLAPSO = 'Colapso';

/** CD da Tormenta (L302): 8 + FOR + metade do Nível de Personagem, arredondada para baixo. */
const CD = { base: 8, attrs: ['FOR'], levelHalf: true };
/** CD do Grito da Tormenta nos Níveis 3 e 4 (L202): 10 + DEX + FDV. */
const CD_GRITO_ALTO = { base: 10, attrs: ['DEX', 'FDV'], levelHalf: false };

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);

/** Nome do recurso da passiva Pétalas, usado pelo custo do 7º Estilo e pelo ganho do 6º. */
const PETALAS = 'Pétalas da Tormenta';

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Pétalas da Tormenta',
        sheet: `${FILE}:L15-L43`,
        kind: 'passiva',
        order: 1,
        src: 'L23;L25;L29;L31;L33;L35;L37;L41;L43',
        limits: { perRound: 2 },
        resources: [
            recursoPassiva({
                name: PETALAS,
                unit: 'Pétala',
                cap: 5,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'Forma ofensiva acertada; ataque contra vários inimigos concede só uma Pétala pelo acerto da Forma (L23, L25)',
                    }),
                    ganho('acerto-critico', 1, { condition: 'adicional em Acerto Crítico (L23)' }),
                    ganho('dano-sofrido', 1, {
                        condition:
                            'a 6ª Forma absorver pelo menos 8 pontos de dano (L23); a Barreira da Tormenta conta do mesmo jeito (L230)',
                    }),
                ],
                losses: [perda('combate', 'fim do combate ou praticante Inconsciente (L43)')],
                spends: [],
                tiers: [
                    patamar(1, {
                        buff: [
                            buff('deslocamento', 1.5, {
                                target: 'self',
                                duration: 'ataque',
                                condition:
                                    'Passo Residual: após acertar uma Forma, 1,5 m sem Ataque de Oportunidade do alvo atingido; uma vez por rodada (L29)',
                            }),
                        ],
                    }),
                    patamar(2, {
                        buff: [
                            buff('acerto', 1, {
                                target: 'self',
                                duration: 'ataque',
                                condition: 'Ritmo Cortante: Forma diferente da utilizada no turno anterior (L31)',
                            }),
                        ],
                    }),
                    patamar(3, {
                        damage: [dmg('1d8', { type: IMPACTO, scope: 'alvo', when: 'acerto' })],
                        note: 'Lâmina Escarlate: Forma encadeada causa +1d8 de Impacto a um dos inimigos atingidos, uma vez por rodada (L33)',
                    }),
                    patamar(4, {
                        note: 'Ângulo de Ruptura: ao Empurrar um inimigo com Forma, altera a direção em até 90°, sem aumentar a distância (L35)',
                    }),
                    patamar(5, {
                        damage: [dmg('2d8', { type: IMPACTO, scope: 'alvo', when: 'acerto' })],
                        note: 'Florescimento: a Lâmina Escarlate passa a 2d8 e permite ativar o Olho da Tormenta (L37)',
                    }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L41: Consumo Especial: gastar 2 Pétalas antes de Forma ofensiva para aplicar Desequilibrado a um inimigo atingido; o gasto de recurso não tem campo para aplicar status.',
            'L33: Lâmina Escarlate "uma vez por rodada": limite por rodada do dano de patamar não tem campo.',
            'L35: Ângulo de Ruptura muda a direção do Empurrão: deslocamento forçado com direção não tem campo.',
            'L43: a perda por Inconsciência não tem gatilho próprio no recurso (só o fim do combate).',
        ],
    }),
    passiva({
        name: 'Olho da Tormenta',
        sheet: `${FILE}:L47-L76`,
        kind: 'estado',
        order: 2,
        src: 'L53;L57;L59;L63;L65;L67;L70;L72;L74;L76',
        limits: { perCombat: 1 },
        states: [{ name: 'Olho da Tormenta', effects: [] }],
        unresolved: [
            'L51: Tipo de Manobra Única da ativação: passiva não tem campo de manobra.',
            'L57: a ativação consome as 5 Pétalas: gasto de recurso para estado não tem campo nesta passiva.',
            'L59: duração de FOR turnos com teto de 3: duração por atributo com máximo não tem campo.',
            'L63: 1d6 de Impacto aos inimigos que iniciarem o turno a até 4,5 m, uma vez por turno: dano de campo por turno não tem campo.',
            'L65: Empurrão de 3 m em Forma ofensiva bem-sucedida, sem teste; usa a maior distância se a Forma já Empurrar: efeito de campo sobre Forma não tem campo.',
            'L67: imunidade a Derrubado e Empurrado durante o estado: imunidade de estado não tem campo (só de nível).',
            'L70: no primeiro dano do campo, cada inimigo faz VIT contra a CD da Tormenta; falha: Derrubado: teste de campo não tem campo.',
            'L72: o campo não causa Atordoamento: exceção de status não tipada.',
            'L74: não acumula Pétalas durante o estado: bloqueio de ganho não tem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração da Tormenta',
        sheet: `${FILE}:L300-L332`,
        kind: 'regra',
        order: 3,
        src: 'L302;L308;L310;L314;L316;L330;L332',
        unresolved: [
            'L308: Dano de Impacto ignora RD de escudos e barreiras comuns, mas não RD natural: regra de RD por tipo não tem campo.',
            'L310: Dano Trovejante não pode ser reduzido parcialmente: regra de redução parcial não tem campo.',
            'L314: Dano Sonoro não pode ser Esquivado nem Bloqueado: regra de dano sem defesa não tem campo.',
            'L330: encadeamento de Formas diferentes em turnos seguidos não concede ação adicional: regra de contagem não tem campo.',
            'L332: uma Reação por rodada, salvo regra que permita outra: limite de Reação por rodada não tem campo.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Pressão de Entrada: Única; 1d6 a 1d12 + FOR de Impacto; alvo testa FOR para evitar o Empurrão; 2 a 4 PDR. */
    forma({
        ordinal: 1,
        itemKey: 'tormenta.1',
        name: 'Pressão de Entrada',
        nameJp: 'Ichi no Kata - Totsunyū no Atsuryoku',
        sheet: `${FILE}:L80-L100`,
        maneuver: UNICA,
        unresolved: [
            'L100: se o ataque errar, o Empurrão ainda pode ser tentado pelo teste de FOR: Empurrão independente do acerto não tem campo.',
        ],
        levels: [
            { n: 1, line: 'L88', pdr: 2, die: '1d6', push: 1.5, desq: false },
            { n: 2, line: 'L90', pdr: 3, die: '1d8', push: 1.5, desq: true },
            { n: 3, line: 'L92', pdr: 3, die: '1d10', push: 3, desq: true },
            { n: 4, line: 'L94', pdr: 4, die: '1d12', push: 3, desq: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L98;L100`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(l.die, { type: IMPACTO, attrs: ['FOR'], scope: 'alvo', when: 'acerto' })],
                push: l.push,
                test: teste('FOR', CD, { who: 'alvo', onSuccess: 'evita', onFail: 'nada' }),
                apply: l.desq ? [status('desequilibrado', { condition: 'falha-no-teste' })] : [],
                unresolved: {
                    1: [],
                    2: ['L90: Desequilibrado só se o alvo for Empurrado (falha no teste de FOR); a duração "até a próxima Defesa" (L322) não tem campo.'],
                    3: ['L92: Desequilibrado não é repetido no nível; herdado do N2 (L90) por leitura de variação.'],
                    4: ['L94: "mantendo os efeitos anteriores" (explícito): Desequilibrado mantido.'],
                }[l.n],
            })
        ),
    }),
    /* 2º Corte de Vórtice: Ataque; raio de 3 m (4,5 m a partir do 3º); 1d8 a 2d6 Cortante + Impacto; teste de FOR. */
    forma({
        ordinal: 2,
        itemKey: 'tormenta.2',
        name: 'Corte de Vórtice',
        nameJp: 'Ni no Kata - Uzu no Kiriage',
        sheet: `${FILE}:L104-L122`,
        maneuver: ATAQUE,
        unresolved: [
            'L122: o Dano de Impacto desta Forma não provoca Atordoamento: exceção de status não tipada.',
        ],
        levels: [
            { n: 1, line: 'L112', pdr: 3, die: '1d8', raio: 3, impacto: 1, push: null, unresolved: [] },
            {
                n: 2,
                line: 'L114',
                pdr: 4,
                die: '1d10',
                raio: 3,
                impacto: 1,
                push: 1.5,
                unresolved: ['L114: o Empurrão de 1,5 m só ocorre em falha de FOR (condição não tem campo em push).'],
            },
            {
                n: 3,
                line: 'L116',
                pdr: 5,
                die: '1d12',
                raio: 4.5,
                impacto: 2,
                push: 1.5,
                unresolved: ['L116: o Empurrão de 1,5 m não é repetido no N3; herdado do N2 (L114) por leitura de variação.'],
            },
            {
                n: 4,
                line: 'L118',
                pdr: 5,
                die: '2d6',
                raio: 4.5,
                impacto: 2,
                push: 3,
                unresolved: ['L118: o raio de 4,5 m não é repetido no N4; herdado do N3 (L116) por leitura de variação. O Empurrão de 3 m vale só em falha de FOR.'],
            },
        ].map((l) =>
            nivel(l.n, `${l.line};L120;L122`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: l.raio, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: [
                    dmg(l.die, { type: 'Cortante', scope: 'area', when: 'acerto' }),
                    dmg('', { type: IMPACTO, flat: l.impacto, scope: 'area', when: 'acerto' }),
                ],
                test: teste('FOR', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
                push: l.push,
                unresolved: l.unresolved,
            })
        ),
    }),
    /* 3º Descarga Atmosférica: Ataque; linha de 12 m; 1d8 a 2d6 de Impacto + 1d4 a 1d8 Elétrico ou Trovejante; VIT. */
    forma({
        ordinal: 3,
        itemKey: 'tormenta.3',
        name: 'Descarga Atmosférica',
        nameJp: 'San no Kata - Taiki Hōden',
        sheet: `${FILE}:L128-L152`,
        maneuver: ATAQUE,
        unresolved: [
            'L146: Descarga Elétrica: falha em VIT impede Reações até o início dos próximos turnos (status Sem Reação, sem campo de duração próprio); Desvantagem no teste para armadura ou arma metálica: não tipado.',
            'L148: Descarga Trovejante: falha em VIT aplica Surdez Parcial; o dano Trovejante não pode ser reduzido parcialmente: não tipado.',
            'L152: as duas manifestações são alternativas e não se acumulam: sem campo de manifestação.',
        ],
        levels: [
            { n: 1, line: 'L136', pdr: 3, impacto: '1d8', elem: '1d4' },
            { n: 2, line: 'L138', pdr: 4, impacto: '1d10', elem: '1d6' },
            { n: 3, line: 'L140', pdr: 5, impacto: '1d12', elem: '1d8' },
            { n: 4, line: 'L142', pdr: 5, impacto: '2d6', elem: '1d8' },
        ].map((l) =>
            nivel(l.n, `${l.line};L146;L148;L150`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'linha', radius: null, length: 12, maxTargets: null, includesAllies: false, turns: null },
                range: { m: 12, target: 'area' },
                damage: [
                    dmg(l.impacto, { type: IMPACTO, scope: 'area', when: 'acerto' }),
                    dmg(l.elem, { type: ELETRICO, scope: 'area', when: 'acerto' }),
                ],
                test: teste('VIT', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'nada' }),
                choice: ['Descarga Elétrica (L146)', 'Descarga Trovejante (L148)'],
                unresolved: [
                    `${l.line}: o dado de ${l.elem} é Elétrico (padrão tipado) ou Trovejante conforme a manifestação escolhida antes do ataque.`,
                ],
            })
        ),
    }),
    /* 4º Investida do Demônio: Completa; avança até 12 m; 1d10 a 2d8 Cortante + FOR de Impacto; VIT; Derrubado. */
    forma({
        ordinal: 4,
        itemKey: 'tormenta.4',
        name: 'Investida do Demônio',
        nameJp: 'Shi no Kata - Kijin no Totsunyū',
        sheet: `${FILE}:L156-L176`,
        maneuver: COMPLETA,
        unresolved: [
            'L176: a técnica não provoca Atordoamento: exceção de status não tipada.',
        ],
        levels: [
            { n: 1, line: 'L164', pdr: 3, die: '1d10', desq: false },
            { n: 2, line: 'L166', pdr: 4, die: '1d12', desq: true },
            { n: 3, line: 'L168', pdr: 5, die: '2d6', desq: true },
            { n: 4, line: 'L170', pdr: 6, die: '2d8', desq: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L172;L174;L176`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'linha', radius: null, length: 12, maxTargets: null, includesAllies: false, turns: null },
                move: { distance: 12, noOA: true },
                damage: [
                    dmg(l.die, { type: 'Cortante', scope: 'area', when: 'acerto' }),
                    dmg('', { type: IMPACTO, attrs: ['FOR'], scope: 'area', when: 'acerto' }),
                ],
                test: teste('VIT', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [
                    status('derrubado', { condition: 'falha-no-teste' }),
                    ...(l.desq ? [status('desequilibrado', { condition: 'falha-no-teste' })] : []),
                ],
                unresolved: {
                    1: [],
                    2: ['L166: Desequilibrado só em alvo Derrubado: Derrubado vem da mesma falha de VIT, então a condição é a mesma.'],
                    3: ['L168: o nível diz só "o dano aumenta": teste de VIT, Derrubado e Desequilibrado são herdados do N2 (L166) por leitura de variação.'],
                    4: ['L170: o nível diz só "o dano aumenta": teste de VIT, Derrubado e Desequilibrado são herdados do N2 (L166) por leitura de variação.'],
                }[l.n],
            })
        ),
    }),
    /* 5º Grito da Tormenta: Especial; área de raio 6 m; sem Acerto; VIT; Empurrão e Desequilibrado ou Desorientado. */
    forma({
        ordinal: 5,
        itemKey: 'tormenta.5',
        name: 'Grito da Tormenta',
        nameJp: 'Go no Kata - Arashi no Sakebi',
        sheet: `${FILE}:L180-L204`,
        maneuver: ESPECIAL,
        unresolved: [
            'L200: no sucesso o inimigo sofre metade do dano e evita as condições: o teste tipa a metade do dano; evitar as condições não tem campo próprio.',
            'L204: Dano Sonoro não pode ser Esquivado nem Bloqueado: regra de defesa não tem campo.',
        ],
        levels: [
            {
                n: 1,
                line: 'L190',
                pdr: 3,
                dados: [['1d8', IMPACTO]],
                push: 3,
                cd: CD,
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
                unresolved: ['L190: o Empurrão de 3 m só ocorre na falha de VIT (condição não tem campo em push).'],
            },
            {
                n: 2,
                line: 'L192',
                pdr: 4,
                dados: [['1d10', IMPACTO]],
                push: 3,
                cd: CD,
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
                unresolved: ['L192: "mantendo os efeitos anteriores" (explícito): Empurrão de 3 m e Desequilibrado mantidos.'],
            },
            {
                n: 3,
                line: 'L194',
                pdr: 5,
                dados: [
                    ['1d12', 'Sonoro'],
                    ['1d4', 'Sonoro'],
                ],
                push: 4.5,
                cd: CD_GRITO_ALTO,
                apply: [status('desorientado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } })],
                unresolved: ['L194: a lista de falha (Empurrado 4,5 m e Desorientado) substitui o Desequilibrado dos níveis anteriores (leitura literal, a confirmar).'],
            },
            {
                n: 4,
                line: 'L196',
                pdr: 6,
                dados: [
                    ['2d6', 'Sonoro'],
                    ['1d4', 'Sonoro'],
                ],
                push: 4.5,
                cd: CD_GRITO_ALTO,
                apply: [status('desorientado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } })],
                unresolved: ['L196: "mantendo os efeitos anteriores" (explícito): Empurrão de 4,5 m e Desorientado mantidos.'],
            },
        ].map((l) =>
            nivel(l.n, `${l.line};L198;L200${l.n >= 3 ? ';L202' : ''}`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'nenhum' },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: l.dados.map(([die, tipo]) => dmg(die, { type: tipo, scope: 'area', when: 'sempre' })),
                test: teste('VIT', l.cd, { who: 'alvo', onSuccess: 'metade', onFail: 'status' }),
                push: l.push,
                apply: l.apply,
                unresolved: l.unresolved,
            })
        ),
    }),
    /* 6º Barreira da Tormenta: Reação; reduz o dano em 4 + FOR a 10 + FOR; Empurra o atacante; 2 a 5 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'tormenta.6',
        name: 'Barreira da Tormenta',
        nameJp: 'Roku no Kata - Arashi no Kekkai',
        sheet: `${FILE}:L208-L230`,
        maneuver: REACAO,
        unresolved: [
            'L224: tipos compatíveis (Cortante, Perfurante, Concussão e Impacto): a compatibilidade de tipo na redução não tem campo.',
            'L226: não reduz Dano Trovejante nem tipos incompatíveis: a exceção de tipo na redução não tem campo.',
            'L230: +1 Pétala se a Forma impedir pelo menos 8 pontos de dano: ganho condicional ao dano absorvido, sem campo de condição (o ganho fica na passiva Pétalas, não aqui).',
        ],
        levels: [
            { n: 1, line: 'L216', pdr: 2, rd: 4, push: 1.5, unresolved: ['L216: o Empurrão de 1,5 m ao atacante só ocorre se a redução anular todo o dano compatível: condição não tem campo em push.'] },
            { n: 2, line: 'L218', pdr: 3, rd: 6, push: 1.5, unresolved: ['L218: o Empurrão de 1,5 m vale sempre que absorver dano (não só na anulação total): condição de absorção parcial não tem campo.'] },
            { n: 3, line: 'L220', pdr: 4, rd: 8, push: 3, unresolved: ['L220: Empurrão de 3 m; a condição "sempre que absorver dano" é herdada do N2 (L218) por leitura de variação.'] },
            { n: 4, line: 'L222', pdr: 5, rd: 10, push: 3, unresolved: ['L222: "mantendo o Empurrão de 3 m" (explícito).'] },
        ].map((l) =>
            nivel(l.n, `${l.line};L224;L226;L228;L230`, 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('rd', l.rd, {
                        attr: 'FOR',
                        target: 'self',
                        duration: 'reacao',
                        condition: 'redução de dano compatível (Cortante, Perfurante, Concussão e Impacto); não reduz Trovejante (L224, L226)',
                    }),
                ],
                push: l.push,
                test: teste('FOR', CD, { who: 'alvo', onSuccess: 'evita', onFail: 'nada' }),
                unresolved: l.unresolved,
            })
        ),
    }),
    /* 7º Pressão Extrema: Completa; exige 3 Pétalas; 3d8 a 5d8 + FOR de Impacto; VIT; Derrubado, Desequilibrado ou Colapso. */
    forma({
        ordinal: 7,
        itemKey: 'tormenta.7',
        name: 'Pressão Extrema',
        nameJp: 'Shichi no Kata - Goku Atsuryoku',
        sheet: `${FILE}:L234-L256`,
        maneuver: COMPLETA,
        unresolved: [
            'L254: Colapso: recuperação com Ação Completa e VIT CD 15 não tem campo de recuperação de status.',
        ],
        levels: [
            gap(1, 'L244'),
            {
                n: 2,
                line: 'L246',
                pdr: 6,
                die: '3d8',
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
                unresolved: [],
            },
            {
                n: 3,
                line: 'L248',
                pdr: 7,
                die: '4d8',
                apply: [
                    status('derrubado', { condition: 'falha-no-teste' }),
                    status('desequilibrado', { condition: 'falha-no-teste' }),
                ],
                unresolved: [],
            },
            {
                n: 4,
                line: 'L250',
                pdr: 8,
                die: '5d8',
                apply: [status('colapso', { condition: 'falha-no-teste' })],
                unresolved: ['L250: Colapso substitui as condições anteriores: o nível não repete Derrubado nem Desequilibrado, então ficam fora.'],
            },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L240;L252`, 'ataque', {
                cost: {
                    pdr: l.pdr,
                    extras: [extra('recurso', 2, 'uso', PETALAS)],
                },
                attack: { roll: 'acerto' },
                damage: [dmg(l.die, { type: IMPACTO, attrs: ['FOR'], scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: l.apply,
                requires: [{ kind: 'recurso-minimo', value: `${PETALAS}: 3 (L240)` }],
                unresolved: l.unresolved,
            });
        }),
    }),
    /* 8º O Que Sōken Fez no Final: Completa; exige Nível 3; raio de 6 m; 5d10 a 6d10 Impacto + Trovejante; VIT; 1 Exaustão. */
    forma({
        ordinal: 8,
        itemKey: 'tormenta.8',
        name: 'O Que Sōken Fez no Final',
        nameJp: 'Hachi no Kata - Sōken no Saigo',
        sheet: `${FILE}:L262-L296`,
        maneuver: COMPLETA,
        unresolved: [
            'L270: núcleo de 3 m não é tipado: sem campo de área aninhada; só o raio de 6 m entra.',
            'L290: no núcleo de 3 m o Impacto vira Colapso (sem campo de área aninhada); o Trovejante permanece.',
            'L292: o Dano Trovejante não pode ser reduzido parcialmente: regra de redução não tem campo.',
        ],
        levels: [
            gap(1, 'L272'),
            gap(2, 'L274'),
            {
                n: 3,
                line: 'L276',
                pdr: 10,
                dados: [
                    ['5d10', IMPACTO],
                    ['2d8', 'Trovejante'],
                ],
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
                unresolved: ['L286: Atordoamento de 1 turno só no núcleo de 3 m: sem campo de área aninhada; não aplicado (subaplica dentro do núcleo).'],
            },
            {
                n: 4,
                line: 'L278',
                pdr: 12,
                dados: [
                    ['6d10', IMPACTO],
                    ['3d8', 'Trovejante'],
                ],
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
                unresolved: ['L288: no núcleo de 3 m, Colapso substitui Derrubado e Atordoamento: sem campo de área aninhada; aplicado Derrubado a toda a área (subaplica dentro do núcleo).'],
            },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L266;L280;L282;L294;L296`, 'ataque-area', {
                cost: {
                    pdr: l.pdr,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: l.dados.map(([die, tipo]) => dmg(die, { type: tipo, scope: 'area', when: 'acerto' })),
                test: teste('VIT', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: l.apply,
                requires: [{ kind: 'nivel-respiracao', value: '3' }],
                limits: { perCombat: 1 },
                unresolved: l.unresolved,
            });
        }),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
