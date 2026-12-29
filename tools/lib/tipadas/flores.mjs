/**
 * Respiração das Flores, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração das Flores.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível.
 *
 * Decisões de transcrição:
 * - 1ª Forma (Sementes): os três Tipos (Cipó Florido, Espinhos Sufocantes, Girassol Atordoante) são variações com
 *   groupKey; os níveis de cada Tipo são 1 a 4 Sementes (não Níveis de Respiração). Custo por semente é pendência
 *   (cost.pdr nulo), porque a fonte cobra 1 PDR por semente ativada.
 * - 2ª Forma: a variação de Reação (flores.2.2) tem custo e bônus próprios; a base é flores.2.1.
 * - 4ª Forma (Manto de Cártamo): quatro variações (Corpo a Corpo e À Distância, 1ª e 2ª), cada uma com quatro níveis
 *   iguais (levelsShared).
 * - 6ª Forma (Pêssego de Roda) não tem níveis: quatro níveis idênticos (levelsShared), custo fixo de 1 PDR.
 * - Estilo Final (Olhos de Lírios Escarlates) e Pétalas Caindo: técnicas de 4 níveis iguais (form-combo, steps vazio).
 * - Pétalas Caindo (Reação, uma vez por combate): técnica de 4 níveis iguais (form-combo).
 * - Recurso: Pétalas Rubras (passiva Dança das Mil Pétalas, 0 a 6). Sementes Acopladas são limitadas a 4 por inimigo
 *   e ficam por inimigo, não por personagem (ver plans/lotes/recursos-flores.md).
 */
import { buff, combo, dmg, extra, forma, ganho, gap, manobra, nivel, passiva, patamar, perda, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'flores';
export const FILE = 'Respiração das Flores.md';

/** Linhas que não viram Item: frontmatter, introdução e identidade (títulos e textos exatos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração das Flores',
    },
    {
        from: 12,
        to: 22,
        kind: 'introducao',
        title: 'Introdução da Respiração das Flores',
    },
    {
        from: 365,
        to: 373,
        kind: 'identidade',
        title: 'Identidade da Respiração das Flores',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);

/** Dano normal da arma (Ataque Padrão ou contra-ataque com a arma). */
const DA_ARMA = (scope, when) => dmg('', { type: 'da-arma', scope, when, weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Dança das Mil Pétalas',
        sheet: `${FILE}:L26-L46`,
        kind: 'passiva',
        order: 1,
        src: 'L30;L32;L34;L36;L38;L40;L42;L44;L46',
        resources: [
            recursoPassiva({
                name: 'Pétalas Rubras',
                unit: 'pétalas',
                cap: 6,
                gains: [
                    ganho('acerto', 1, { condition: 'ao acertar pelo menos um ataque de uma Forma (L34)' }),
                    ganho('esquiva', 1, { condition: 'defesa bem-sucedida com a 2ª ou 6ª Forma (L34)' }),
                    ganho('acerto-critico', 1, { condition: 'Acerto Crítico (L34); uma mesma ocorrência não concede mais de uma Pétala' }),
                ],
                losses: [perda('dano-sofrido', 'ao sofrer dano de ataque inimigo, no máximo uma vez por rodada (L38)', 1)],
                tiers: [
                    patamar(2, {
                        buff: [buff('esquiva', 1, { target: 'self', duration: 'combate', condition: '2 Pétalas: Broto (L40)' })],
                    }),
                    patamar(4, {
                        buff: [buff('acerto', 1, { target: 'self', duration: 'combate', condition: '4 Pétalas: Florescimento, com técnicas das Flores (L42)' })],
                    }),
                    patamar(6, {
                        damage: [dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                        note: '6 Pétalas: Pleno Florescimento, o primeiro ataque bem-sucedido de cada turno causa +1d6 Cortante (L44)',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        limits: { perRound: 2 },
        unresolved: [
            'L38: a perda de Pétala ao sofrer dano é limitada a uma vez por rodada: perda() não tem limite por rodada.',
            'L46: os benefícios são cumulativos e dependem da quantidade atual: patamares somam, sem substituição.',
        ],
    }),
    passiva({
        name: 'Regras Gerais',
        sheet: `${FILE}:L337-L363`,
        kind: 'regra',
        order: 4,
        src: 'L339;L341;L343;L345;L347;L349;L351;L353;L355;L357;L359;L361;L363',
        unresolved: [
            'L361: ações e Reações seguem os limites do Night Assassin\'s V2.5.1; nenhuma técnica concede segunda Ação Única na mesma rodada: regra de referência, sem efeito próprio.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Pendências comuns às três variações da 1ª Forma (Sementes). */
const SEMENTES_COMUM = [
    'L68: plantar semente custa 1 PDR por acerto, com limite de uma semente por acerto e quatro por inimigo: custo de plantio e limite por inimigo sem campo (o limite não é recurso do personagem).',
    'L72: desabrochar custa 1 PDR por semente ativada, após o turno do plantio: modelado como cost.pdr igual ao número de sementes do nível (1 a 4 PDR); a ordem de plantio e desabrochar não é automática.',
    'L74: tipos diferentes podem ser combinados, com quantidades calculadas separadamente para cada tipo: escopo sem campo.',
    'L114: Regras das Sementes (Restrição de Movimentos, Desequilibrado, Desorientado, Atordoamento): condições descritas nos campos de cada nível.',
];

/** Variação de Manto de Cártamo: quatro níveis iguais (levelsShared). */
function mantoVariante(src, mechanic, pdr, campos, unresolved = []) {
    return [1, 2, 3, 4].map((n) =>
        nivel(n, src, mechanic, {
            cost: { pdr },
            ...campos,
            unresolved,
        })
    );
}

/** Nível de Semente (1ª Forma): o número do nível é a quantidade de sementes, e cada semente ativada custa 1 PDR (L72). */
const nivelSemente = (n, src, mechanic, o = {}) => nivel(n, src, mechanic, { ...o, cost: { ...(o.cost ?? {}), pdr: n } });

export const FORMAS = [
    /* 1ª Forma, Especial, Tipo Cipó Florido: −2 em Esquiva e Acerto; Restrição e Desequilibrado com teste de FOR (L76-L86). */
    forma({
        ordinal: 1,
        itemKey: 'flores.1.1',
        groupKey: 'flores.1',
        niveisSaoQuantidade: true,
        variantLabel: 'Cipó Florido',
        name: 'Sementes Acopladas / Crescimento Desenfreado',
        nameJp: 'Ichi no Kata - Ketsugō Sareta Shushi',
        sheet: `${FILE}:L62-L86`,
        maneuver: ESPECIAL,
        unresolved: SEMENTES_COMUM,
        levels: [
            nivelSemente(1, 'L80', 'utilidade', {
                cost: { pdr: null },
                buff: [buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: '1 semente: −2 em Esquiva por 2 turnos (L80)' })],
            }),
            nivelSemente(2, 'L82;L80', 'utilidade', {
                cost: { pdr: null },
                buff: [
                    buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: 'mantém −2 em Esquiva (L80)' }),
                    buff('acerto', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: '2 sementes: −2 em Acerto por 2 turnos (L82)' }),
                ],
            }),
            nivelSemente(3, 'L84;L82;L80', 'status-no-alvo', {
                cost: { pdr: null },
                buff: [
                    buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: 'mantém (L80)' }),
                    buff('acerto', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: 'mantém (L82)' }),
                ],
                test: teste('FOR', { base: 12, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                apply: [status('restricao', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' })],
                unresolved: ['L84: o teste de FOR é contra CD 12 + CAR do praticante: a CD é a da fórmula, com CAR como atributo do praticante.'],
            }),
            nivelSemente(4, 'L86;L84;L82;L80', 'status-no-alvo', {
                unresolved: ['L86: a Restrição do Nível 3 e o −2 de Esquiva e de Acerto seguem ("mantém"); o Desequilibrado usa o mesmo teste de FOR, na falha.'],
                cost: { pdr: null },
                buff: [
                    buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: 'mantém (L80)' }),
                    buff('acerto', -2, { target: 'alvo', duration: 'turno', turns: 2, condition: 'mantém (L82)' }),
                ],
                test: teste('FOR', { base: 12, attrs: ['CAR'] }, { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('restricao', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' }),
                    status('desequilibrado', { condition: 'falha-no-teste' }),
                ],
            }),
        ],
    }),
    /* 1ª Forma, Tipo Espinhos Sufocantes: dano Perfurante e Sangramento; VIT contra regeneração suprimida (L88-L100). */
    forma({
        ordinal: 1,
        itemKey: 'flores.1.2',
        groupKey: 'flores.1',
        niveisSaoQuantidade: true,
        variantLabel: 'Espinhos Sufocantes',
        name: 'Sementes Acopladas / Crescimento Desenfreado',
        nameJp: 'Ichi no Kata - Ketsugō Sareta Shushi',
        sheet: `${FILE}:L88-L100`,
        maneuver: ESPECIAL,
        unresolved: [
            ...SEMENTES_COMUM,
            'L100: o inimigo remove os espinhos com Ação de Ataque e FOR contra CD 12 + SAB do praticante, encerrando o Sangramento: ação do alvo sem campo.',
        ],
        levels: [
            nivelSemente(1, 'L92', 'ataque', {
                cost: { pdr: null },
                damage: [dmg('1d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' })],
                apply: [status('sangramento', { dice: '1d4', perTurn: true, duration: { turns: 2, until: '' }, condition: 'sempre' })],
            }),
            nivelSemente(2, 'L94;L92', 'ataque', {
                cost: { pdr: null },
                damage: [dmg('2d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' })],
                apply: [status('sangramento', { dice: '1d4', perTurn: true, duration: { turns: 2, until: '' }, condition: 'sempre' })],
                unresolved: ['L94: o dado 1d4 do Sangramento vem do Nível 1 (L92), citado aqui pela manutenção (exceção nominal no teste).'],
            }),
            nivelSemente(3, 'L96;L92', 'ataque', {
                cost: { pdr: null },
                damage: [dmg('3d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' })],
                apply: [status('sangramento', { dice: '1d4', perTurn: true, duration: { turns: 2, until: '' }, condition: 'sempre' })],
                unresolved: ['L96: o dado 1d4 do Sangramento vem do Nível 1 (L92), citado aqui pela manutenção (exceção nominal no teste).'],
            }),
            nivelSemente(4, 'L98', 'ataque', {
                unresolved: ['L98: o Sangramento de 2d4 substitui o de 1d4 do Nível 1; o teste de VIT (na falha) suprime a regeneração: substituição sem campo.'],
                cost: { pdr: null },
                damage: [dmg('3d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' })],
                apply: [
                    status('sangramento', { dice: '2d4', perTurn: true, duration: { turns: 2, until: '' }, condition: 'acerto' }),
                    status('regeneracao_suprimida', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' }),
                ],
                test: teste('VIT', { base: 12, attrs: ['SAB'] }, { who: 'alvo', onFail: 'status' }),
            }),
        ],
    }),
    /* 1ª Forma, Tipo Girassol Atordoante: −2 em Acerto, Desequilibrado, Desorientado e Atordoamento por teste de VIT (L102-L112). */
    forma({
        ordinal: 1,
        itemKey: 'flores.1.3',
        groupKey: 'flores.1',
        niveisSaoQuantidade: true,
        variantLabel: 'Girassol Atordoante',
        name: 'Sementes Acopladas / Crescimento Desenfreado',
        nameJp: 'Ichi no Kata - Ketsugō Sareta Shushi',
        sheet: `${FILE}:L102-L124`,
        maneuver: ESPECIAL,
        unresolved: SEMENTES_COMUM,
        levels: [
            nivelSemente(1, 'L106', 'utilidade', {
                cost: { pdr: null },
                buff: [buff('acerto', -2, { target: 'alvo', duration: 'turno', turns: 1, condition: '1 semente: −2 em Acerto por 1 turno (L106)' })],
            }),
            nivelSemente(2, 'L108;L106', 'status-no-alvo', {
                cost: { pdr: null },
                buff: [buff('acerto', -2, { target: 'alvo', duration: 'turno', turns: 1, condition: 'mantém (L106)' })],
                apply: [status('desequilibrado', { condition: 'sempre' })],
            }),
            nivelSemente(3, 'L110', 'status-no-alvo', {
                cost: { pdr: null },
                apply: [status('desorientado', { duration: { turns: 1, until: '' }, condition: 'sempre' })],
                unresolved: ['L110: a penalidade de Acerto do Nível 1 é substituída por Desorientado; o −2 de Acerto não é removido pelo contrato nesta linha: substituição sem campo.'],
            }),
            nivelSemente(4, 'L112', 'status-no-alvo', {
                cost: { pdr: null },
                test: teste('VIT', { base: 12, attrs: ['FDV'] }, { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('atordoado', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' }),
                    status('desorientado', { duration: { turns: 1, until: '' }, condition: 'sucesso-no-teste' }),
                ],
            }),
        ],
    }),
    /* 2ª Forma, Especial: −2 ou −3 no próximo ataque e +2 a +5 de Defesa (L136-L148). */
    forma({
        ordinal: 2,
        itemKey: 'flores.2.1',
        groupKey: 'flores.2',
        variantLabel: 'Padrão',
        name: 'Espírito Divino de Umê',
        nameJp: 'Ni no Kata - Mikage Ume',
        sheet: `${FILE}:L128-L148`,
        maneuver: ESPECIAL,
        unresolved: [
            'L144: após defesa bem-sucedida com o bônus, pode gastar 1 PDR e a Reação disponível para eclodir uma semente do atacante: custo e eclosão sem campo.',
            'L148: a variação não permite eclodir sementes na mesma Reação: sem campo.',
        ],
        levels: [
            nivel(1, 'L136', 'utilidade', {
                cost: { pdr: 1 },
                buff: [
                    buff('acerto', -2, { target: 'self', duration: 'proximo-ataque', condition: 'próximo ataque: −2 (L136)' }),
                    buff('bloqueio', 2, { target: 'self', duration: 'reacao', condition: '+2 na próxima Esquiva ou Bloqueio; a escolha da Esquiva fica pendente (L136)' }),
                ],
            }),
            nivel(2, 'L138', 'utilidade', {
                cost: { pdr: 1 },
                buff: [
                    buff('acerto', -2, { target: 'self', duration: 'proximo-ataque', condition: 'mantém −2 no ataque (L138)' }),
                    buff('bloqueio', 3, { target: 'self', duration: 'reacao', condition: 'Defesa +3 (L138)' }),
                ],
            }),
            nivel(3, 'L140', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('acerto', -3, { target: 'self', duration: 'proximo-ataque', condition: '−3 no ataque (L140)' }),
                    buff('bloqueio', 4, { target: 'self', duration: 'reacao', condition: 'Defesa +4 (L140)' }),
                ],
            }),
            nivel(4, 'L142', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('acerto', -3, { target: 'self', duration: 'proximo-ataque', condition: 'mantém −3 no ataque (L142)' }),
                    buff('bloqueio', 5, { target: 'self', duration: 'reacao', condition: 'Defesa +5 (L142)' }),
                ],
            }),
        ],
    }),
    /* 2ª Forma, Variação de Reação: pagar 4 PDR antes da rolagem inimiga; +3 em Esquiva ou Bloqueio (Níveis 1 e 2) e +4 (Níveis 3 e 4) (L146). */
    forma({
        ordinal: 2,
        itemKey: 'flores.2.2',
        groupKey: 'flores.2',
        variantLabel: 'Variação de Reação',
        name: 'Espírito Divino de Umê',
        nameJp: 'Ni no Kata - Mikage Ume',
        sheet: `${FILE}:L128-L148`,
        maneuver: REACAO,
        unresolved: ['L148: a variação não permite eclodir sementes na mesma Reação: sem campo.'],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L146', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('bloqueio', n <= 2 ? 3 : 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'variação de Reação antes da rolagem de Acerto inimiga: Esquiva ou Bloqueio (a escolha da Esquiva fica pendente, L146)',
                    }),
                ],
            })
        ),
    }),
    /* 3ª Forma, Especial: 1d4 a 4d4 Perfurante ao próximo Ataque Padrão; farpas a 6 m; combo com Tsuguko (L156-L176). */
    forma({
        ordinal: 3,
        itemKey: 'flores.3',
        name: 'Farpas Mortais',
        nameJp: 'San no Kata - Chimei-tekina Hahen',
        sheet: `${FILE}:L152-L176`,
        maneuver: ESPECIAL,
        unresolved: [
            'L170: o bônus é aplicado uma vez por ação: a limitação por ação está no escopo proximo-ataque, sem contador de ação.',
            'L174: com o antecedente Tsuguko, após acertar o ataque fortalecido, pode usar a Ação Única e pagar 1 PDR para outro Ataque Padrão com bônus de CAR no Acerto: combo com custo adicional sem campo.',
            'L176: se esse novo ataque acertar, pode gastar 5 PDR para plantar e eclodir duas sementes de um tipo: combo sem campo.',
        ],
        levels: [
            ...[
                ['L160', '1d4', 1],
                ['L162', '2d4', 1],
                ['L164', '3d4', 1],
                ['L166', '4d4', 1],
            ].map(([src, dados, pdr], i) =>
                nivel(i + 1, `${src};L168`, 'dano-proximo-ataque', {
                    cost: { pdr },
                    range: { m: 6, target: 'inimigo' },
                    damage: [dmg(dados, { type: 'Perfurante', scope: 'proximo-ataque', when: 'acerto' })],
                })
            ),
        ],
    }),
    /* 4ª Forma, Única, Corpo a Corpo, 1ª Variação: +2 de Acerto no próximo ataque (L188-L190). */
    forma({
        ordinal: 4,
        itemKey: 'flores.4.1',
        groupKey: 'flores.4',
        variantLabel: 'Corpo a Corpo - 1ª Variação',
        name: 'Manto de Cártamo',
        nameJp: 'Shi no Kata - Benihana Goromo',
        sheet: `${FILE}:L182-L202`,
        maneuver: UNICA,
        levelsShared: true,
        unresolved: ['L194: as duas variações do Corpo a Corpo podem ser usadas juntas, pagando ambos os custos: combinação sem campo.'],
        levels: mantoVariante('L190', 'utilidade', 1, {
            buff: [buff('acerto', 2, { target: 'self', duration: 'proximo-ataque', condition: '+2 de Acerto no próximo Ataque Padrão ou Técnica de Ataque neste turno (L190)' })],
        }),
    }),
    /* 4ª Forma, Única, Corpo a Corpo, 2ª Variação: após acertar, FOR contra CD 8 + DEX + SAB; falha: Derrubado (L192). */
    forma({
        ordinal: 4,
        itemKey: 'flores.4.2',
        groupKey: 'flores.4',
        variantLabel: 'Corpo a Corpo - 2ª Variação',
        name: 'Manto de Cártamo',
        nameJp: 'Shi no Kata - Benihana Goromo',
        sheet: `${FILE}:L182-L202`,
        maneuver: UNICA,
        levelsShared: true,
        unresolved: ['L202: Derrubado: o alvo fica caído e usa metade da Ação de Movimento para se levantar: efeito de status sem campo de levantar.'],
        levels: mantoVariante('L192', 'status-no-alvo', 2, {
            test: teste('FOR', { base: 8, attrs: ['DEX', 'SAB'] }, { who: 'alvo', onFail: 'status' }),
            apply: [status('derrubado', { condition: 'falha-no-teste' })],
        }),
    }),
    /* 4ª Forma, Única, À Distância, 1ª Variação: explosão ao errar; ESQUIVA contra CD 10 + DEX + SAB; 1d6 Concussão na falha (L198). */
    forma({
        ordinal: 4,
        itemKey: 'flores.4.3',
        groupKey: 'flores.4',
        variantLabel: 'À Distância - 1ª Variação',
        name: 'Manto de Cártamo',
        nameJp: 'Shi no Kata - Benihana Goromo',
        sheet: `${FILE}:L182-L202`,
        maneuver: UNICA,
        levelsShared: true,
        unresolved: ['L198: a explosão de fertilizante acontece ao errar o ataque: gatilho de erro tratado como falha no teste, sem campo de erro de ataque.'],
        levels: mantoVariante('L198', 'ataque-teste-alvo', 1, {
            test: teste('ESQUIVA', { base: 10, attrs: ['DEX', 'SAB'] }, { who: 'alvo', onFail: 'dano' }),
            damage: [dmg('1d6', { type: 'Concussão', scope: 'alvo', when: 'falha-no-teste' })],
        }),
    }),
    /* 4ª Forma, Única, À Distância, 2ª Variação: +2 de Acerto no próximo ataque (L200). */
    forma({
        ordinal: 4,
        itemKey: 'flores.4.4',
        groupKey: 'flores.4',
        variantLabel: 'À Distância - 2ª Variação',
        name: 'Manto de Cártamo',
        nameJp: 'Shi no Kata - Benihana Goromo',
        sheet: `${FILE}:L182-L202`,
        maneuver: UNICA,
        levelsShared: true,
        unresolved: [],
        levels: mantoVariante('L200', 'utilidade', 1, {
            buff: [buff('acerto', 2, { target: 'self', duration: 'proximo-ataque', condition: '+2 em Acerto no próximo Ataque Padrão ou Técnica de Ataque (L200)' })],
        }),
    }),
    /* 5ª Forma, Ataque: 9 golpes com Vantagem nos últimos; Níveis 1 e 2 são lacunas (L208-L228). */
    forma({
        ordinal: 5,
        itemKey: 'flores.5',
        name: 'Peônias da Futilidade',
        nameJp: 'Go no Kata - Ada no Shakuyaku',
        sheet: `${FILE}:L206-L228`,
        maneuver: ATAQUE,
        unresolved: [
            'L224: sementes em até dois acertos bem-sucedidos por execução, pagando os custos normais: limite de acertos sem campo.',
            'L226: as sementes plantadas não desabrocham no mesmo turno, salvo exceção expressa: sem campo.',
            'L228: a execução inteira concede no máximo 1 Pétala pelo gatilho de acerto da passiva: limite por execução sem campo.',
        ],
        levels: [
            gap(1, 'L214'),
            gap(2, 'L216'),
            nivel(3, 'L218', 'ataque-multiplo', {
                cost: { pdr: 8 },
                attack: { roll: 'acerto', count: 9, perAttackRoll: true },
                damage: [DA_ARMA('alvo', 'acerto')],
                unresolved: ['L218: Vantagem nos 3 últimos golpes: Vantagem por golpe sem campo (attack.advantage é global).'],
            }),
            nivel(4, 'L220', 'ataque-multiplo', {
                cost: { pdr: 9 },
                attack: { roll: 'acerto', count: 9, perAttackRoll: true },
                damage: [DA_ARMA('alvo', 'acerto')],
                unresolved: ['L220: Vantagem nos 5 últimos golpes: Vantagem por golpe sem campo (attack.advantage é global).'],
            }),
        ],
    }),
    /* 6ª Forma, Reação: contra-ataque com a arma após defesa bem-sucedida; 1 PDR; quatro níveis idênticos (L234-L248). */
    forma({
        ordinal: 6,
        itemKey: 'flores.6',
        name: 'Pêssego de Roda',
        nameJp: 'Roku no Kata - Uzumomo',
        sheet: `${FILE}:L232-L248`,
        maneuver: REACAO,
        levelsShared: true,
        unresolved: [
            'L236: a Forma não tem Níveis de Respiração: os quatro níveis são idênticos (levelsShared).',
            'L244: um contra-ataque por utilização da Reação: limite de uso sem campo além da Reação.',
            'L246: após Acerto Crítico com o contra-ataque, pode plantar uma semente gratuitamente, respeitando o limite de sementes: sem campo.',
            'L248: o contra-ataque não concede outra Reação: sem campo.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L240;L242', 'reacao-contra-ataque', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('contra-ataque', 'acerto')],
            })
        ),
    }),
    /* 7ª Forma, Ataque: dano normal da arma + 1d6 a 2d8 Cortante; +1 em Esquiva com 4 Pétalas; Desequilibrado com 6 (L256-L272). */
    forma({
        ordinal: 7,
        itemKey: 'flores.7',
        name: 'Fluxo de Hibisco',
        nameJp: 'Shichi no Kata - Mugunghwa no Nagare',
        sheet: `${FILE}:L252-L272`,
        maneuver: ATAQUE,
        unresolved: [
            'L270: Desequilibrado com 6 Pétalas no momento do ataque: a condição de Pétalas não tem campo no apply; o status fica como acerto, sem a condição.',
            'L272: o golpe exige uma rolagem de Acerto e não concede ataques adicionais: sem campo.',
        ],
        levels: [
            nivel(1, 'L260;L268', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1, condition: 'se acertar com pelo menos 4 Pétalas: +1 em Esquiva até o início do próximo turno (L268)' })],
            }),
            nivel(2, 'L262;L268', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1, condition: 'com 4 Pétalas (L268)' })],
            }),
            nivel(3, 'L264;L268', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('2d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1, condition: 'com 4 Pétalas (L268)' })],
            }),
            nivel(4, 'L266;L268;L270', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1, condition: 'com 4 Pétalas (L268)' })],
                apply: [status('desequilibrado', { condition: 'acerto' })],
            }),
        ],
    }),
];

/** Técnicas sem número de Forma, com 4 níveis iguais (convenção do Lote 2): custo, teste e dano tipados. */
export const COMBOS = [
    combo({
        name: 'Pétalas Caindo',
        order: 2,
        sheet: `${FILE}:L48-L58`,
        steps: [],
        limits: { perCombat: 1 },
        unresolved: [
            'L50: Tipo de Manobra Reação: a manobra é a da Reação do contra-ataque, sem campo de manobra além do Item.',
            'L54: o contra-ataque usa rolagem de Acerto Padrão contra a Defesa do agressor: a Defesa do agressor não é tipada.',
            'L56: não pode ser combinado com o 6º Estilo (Pêssego de Roda) na mesma ocasião: sem campo.',
            'L58: as Pétalas desaparecem ao final do combate ou quando o praticante fica Inconsciente: limpeza já prevista em Pétalas Rubras.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L52;L54', 'reacao-contra-ataque', {
                cost: { pdr: null, extras: [extra('recurso', 3, 'uso', 'Pétalas Rubras')] },
                attack: { roll: 'acerto' },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'contra-ataque', when: 'acerto' })],
            })
        ),
    }),
    combo({
        name: 'Olhos de Lírios Escarlates Equinociais',
        order: 3,
        sheet: `${FILE}:L276-L333`,
        steps: [],
        limits: { perCombat: 1 },
        unresolved: [
            'L288: duração máxima de 3 turnos: a sustentação é testada a cada turno (L309-L315); encerramento por teste sem campo.',
            'L300: Vantagem nos dois primeiros ataques após a ativação: Vantagem por contagem de ataques sem campo.',
            'L302: Vantagem em testes de DEX que não sejam rolagens de Acerto ou Defesa: escopo sem campo.',
            'L305: não concede Ações Únicas nem Reações adicionais: sem campo.',
            'L309: ao final de cada turno mantido, teste de VIT com CD 13 no 1º turno, 16 no 2º e 19 no 3º (L311-L315): teste de sustentação sem campo.',
            'L317: falha no teste de VIT dá Cegueira Parcial e encerra a técnica; falha por 5 ou mais dá Cegueira Total e encerra: encerramento por teste sem campo.',
            'L323: sustentar por dois turnos ou mais dá 1 Ponto de Exaustão ao encerrar; completar os três turnos dá 2 no total: Exaustão por duração sem campo.',
            'L329: Cegueira Parcial (−2 em Acerto e Defesa, Desvantagem em Percepção visual): estado sem campo no contrato.',
            'L331: Cegueira Total (−5 em Acerto, Percepção e DEX que dependam da visão): condição grave pelo Mestre, sem campo.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L286;L294;L296;L298', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 3, stacking: 'nao-acumula', condition: 'enquanto ativa: +3 em Esquiva (L294)' }),
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 3, stacking: 'nao-acumula', condition: 'enquanto ativa: +2 em Acerto (L296)' }),
                    buff('deslocamento', 3, { target: 'self', duration: 'turno', turns: 3, stacking: 'nao-acumula', condition: 'enquanto ativa: +3 m de Deslocamento (L298)' }),
                ],
            })
        ),
    }),
];
