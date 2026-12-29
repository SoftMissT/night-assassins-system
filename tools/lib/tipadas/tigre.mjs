/**
 * Respiração do Tigre, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Tigre.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): "mantém" e "recebe os efeitos anteriores" são explícitos
 * e copiam o nível anterior; o efeito herdado de outro nível cita a linha desse nível (para a regra de dados). "O bônus
 * aumenta para…" substitui o valor anterior. A 5ª Forma escolhe uma modalidade por nível (cada nível é um efeito próprio, não
 * cumulativo). A 10ª Forma não tem Nível 1 (Indisponível).
 *
 * Recursos especiais: Ferocidade (passiva Rugido da Fera, 0 a 22, limpa no fim do combate) e Troféus de Caça (passiva,
 * permanente, 1 por combate). Dado por unidade (Ferocidade consumida) não está em PER_UNITS: fica em pendência.
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Quando um efeito é herdado com dado, cita a linha de origem.
 */
import { buff, dmg, extra, forma, gap, ganho, manobra, nivel, passiva, patamar, perda, recurso, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'tigre';
export const FILE = 'Respiração do Tigre.md';

/** Linhas que não viram Item: título, introdução e rodapé de versão. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 26,
        kind: 'introducao',
        title: 'Introdução da Respiração do Tigre',
    },
    {
        from: 306,
        to: 306,
        kind: 'exemplo',
        title: 'Exemplo numérico da 9ª Forma',
    },
    {
        from: 369,
        to: 371,
        kind: 'rodape',
        title: 'Rodapé da Respiração do Tigre (versão)',
    },
]);

/** CD 10 + FOR do praticante (L176, L237, L220, L239). */
const CD_10_FOR = { base: 10, attrs: ['FOR'], levelHalf: false };
/** CD 10 + DEX (L195). */
const CD_10_DEX = { base: 10, attrs: ['DEX'], levelHalf: false };

const COMPLETA = manobra('Completa', 'one', ['completa']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const MOVIMENTO = manobra('Movimento', 'one', ['movimento']);
const UNICA = manobra('Única', 'one', ['única']);

/** Recurso especial de combate: Ferocidade (passiva Rugido da Fera), consumido pela 9ª Forma. */
const FEROCIDADE = 'Ferocidade';

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Troféus de Caça',
        sheet: `${FILE}:L28-L49`,
        kind: 'passiva',
        order: 1,
        src: 'L32;L34;L36;L38;L40;L42;L44;L46;L49',
        limits: { perCombat: 1 },
        resources: [
            recursoPassiva({
                name: 'Troféus de Caça',
                unit: 'Troféu',
                cap: null,
                gains: [
                    ganho('uso', 1, {
                        condition:
                            'participação decisiva na derrota de um Oni de nível superior ao seu; um por combate (L32)',
                    }),
                ],
                losses: [],
                spends: [],
                tiers: [
                    patamar(5, { note: '+1 em Iniciativa (L36)' }),
                    patamar(10, {
                        buff: [buff('deslocamento', 1.5, { target: 'self', duration: 'combate', condition: '+1,5 m de Deslocamento (L38)' })],
                    }),
                    patamar(15, {
                        buff: [
                            buff('dano-arma', 1, {
                                target: 'self',
                                duration: 'turno',
                                condition: '+1 de dano no primeiro ataque bem-sucedido de cada turno (L40)',
                            }),
                        ],
                    }),
                    patamar(20, {
                        buff: [
                            buff('esquiva', 1, { target: 'self', duration: 'combate', condition: '+1 em Esquiva (L42)' }),
                            buff('bloqueio', 1, { target: 'self', duration: 'combate', condition: '+1 em Bloqueio (L42)' }),
                        ],
                    }),
                    patamar(30, { note: 'Amplia a margem de crítico em 1, sem acumular com outras ampliações da mesma categoria (L44)' }),
                    patamar(50, {
                        note: 'Vantagem em Intimidação contra Onis e +2 em testes de resistência contra Amedrontado (L46)',
                    }),
                ],
                recover: null,
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L36: +1 em Iniciativa (5 Troféus): Iniciativa não é stat de buff no contrato.',
            'L44: ampliação de margem de crítico em 1 (30 Troféus), sem acumular: a margem fica como nota (critMin é por Forma).',
            'L46: Vantagem em Intimidação contra Onis (50 Troféus): teste de Intimidação sem campo.',
            'L49: os benefícios permanecem mesmo sem o adorno físico: regra sem campo.',
        ],
    }),
    passiva({
        name: 'Rugido da Fera',
        sheet: `${FILE}:L51-L88`,
        kind: 'passiva',
        order: 2,
        src: 'L53;L57;L59;L61;L63;L65;L68;L72;L74;L76;L78;L80;L82;L84;L86;L88',
        resources: [
            recursoPassiva({
                name: FEROCIDADE,
                unit: 'Ferocidade',
                cap: 22,
                gains: [
                    ganho('acerto', 1, { condition: 'primeiro ataque bem-sucedido de cada turno (L57)' }),
                    ganho('acerto', 1, {
                        condition: 'primeiro ataque bem-sucedido contra inimigo com Sangramento em cada turno: adicional (L59)',
                    }),
                    ganho('uso', 2, { condition: 'eliminar um inimigo (L61)' }),
                    ganho('dano-sofrido', 1, { condition: 'sofrer um Acerto Crítico (L63)' }),
                    ganho('movimento', 1, {
                        condition: 'aproximação furtiva bem-sucedida pela primeira vez no combate (L65)',
                    }),
                ],
                losses: [
                    perda('uso', 'gastar Ferocidade reduz imediatamente os estágios disponíveis (L86)'),
                    perda('combate', 'fim do combate: toda Ferocidade restante desaparece (L88)'),
                ],
                spends: [],
                tiers: [
                    patamar(4, { note: 'Sede de Sangue: uma vez por rodada, ao acertar um inimigo sob Sangramento, recupera 1d4 PDV (L74)' }),
                    patamar(8, {
                        buff: [buff('deslocamento', 2, { target: 'self', duration: 'combate', condition: 'ao se aproximar de um inimigo (L76)' })],
                    }),
                    patamar(12, {
                        buff: [
                            buff('acerto', 2, {
                                target: 'self',
                                duration: 'turno',
                                turns: 2,
                                condition: 'se um aliado fizer teste de morte ou usar habilidade para evitá-lo; uma vez por combate (L78)',
                            }),
                            buff('dano-arma', 2, { target: 'self', duration: 'turno', turns: 2, condition: 'mesmo caso (L78)' }),
                        ],
                    }),
                    patamar(16, {
                        buff: [
                            buff('esquiva', -1, { target: 'self', duration: 'combate', condition: 'Desnecessário?! (L80)' }),
                            buff('bloqueio', -1, { target: 'self', duration: 'combate', condition: 'Desnecessário?! (L80)' }),
                        ],
                        note: 'Ataques ignoram até 2 pontos de RD (L80): RD ignorada sem campo',
                    }),
                    patamar(18, { note: 'Gatos Sempre Caem de Pé!: +2 em testes para resistir a Derrubado, Empurrado e Atordoamento (L82)' }),
                    patamar(22, {
                        note: 'Selvageria: ao Acerto Crítico, inimigo testa FDV contra CD 10 + FOR; falha: Amedrontado por 1 turno; uma aplicação por alvo por combate (L84)',
                    }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L68: máximo de 22 pontos de Ferocidade: teto tipado em cap.',
            'L74, L80, L82, L84: 1d4 de PDV por rodada (L74), RD ignorada (L80), testes de resistência contra estados (L82) e Amedrontado no Acerto Crítico (L84): sem campo; ficam como nota no patamar.',
            'L86: gastar Ferocidade reduz os estágios: o gasto pela 9ª Forma tem campo de recurso; o reajuste automático dos estágios não tem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Tigre',
        sheet: `${FILE}:L349-L367`,
        kind: 'regra',
        order: 3,
        src: 'L351;L353;L355;L357;L359;L361;L363;L365;L367',
        unresolved: [
            'L355: novas aplicações da mesma Forma não somam o dano contínuo de Sangramento: regra sem campo.',
            'L361: Atordoamento não é aplicado automaticamente pelas dez Formas: regra sem campo.',
            'L367: a Respiração não concede Ações Únicas adicionais: regra sem campo.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Investida do Tigre Branco: Completa; avanço de 4,5 a 9 m sem OA; 1d8 a 2d8 Cortante; +1 em Acerto se terminar atrás. */
    forma({
        ordinal: 1,
        itemKey: 'tigre.1',
        name: 'Investida do Tigre Branco',
        nameJp: 'Ichi no Kata - Byakko no Tosshin',
        sheet: `${FILE}:L92-L111`,
        maneuver: COMPLETA,
        unresolved: [
            'L111: Instinto de Iniciativa: se a rolagem natural de Iniciativa superar a do alvo, dano adicional igual à diferença, limitado ao Nível de Respiração: Iniciativa não tem campo de dano.',
        ],
        levels: [
            { n: 1, line: 'L99', pdr: 2, move: 4.5, dado: '1d8' },
            { n: 2, line: 'L101', pdr: 3, move: 6, dado: '1d10' },
            { n: 3, line: 'L103', pdr: 4, move: 7.5, dado: '1d12' },
            { n: 4, line: 'L105', pdr: 6, move: 9, dado: '2d8' },
        ].map((l) =>
            nivel(l.n, `${l.line};L107;L109;L111`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                move: { distance: l.move, noOA: true },
                damage: [dmg(l.dado, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('acerto', 1, { target: 'self', duration: 'ataque', condition: 'se terminar atrás do inimigo (L109)' })],
            })
        ),
    }),
    /* 2ª Presas Dente-de-Sabre: Ataque; duas estocadas com rolagem própria; 1d6 a 2d8 Perfurante; Sangramento de 1d4 a 1d8. */
    forma({
        ordinal: 2,
        itemKey: 'tigre.2',
        name: 'Presas Dente-de-Sabre',
        nameJp: 'Ni no Kata - Kenshi no Kiba',
        sheet: `${FILE}:L115-L134`,
        maneuver: ATAQUE,
        unresolved: [
            'L134: o dano contínuo ocorre no início dos turnos do alvo: duração do Sangramento tipada em turns.',
        ],
        levels: [
            { n: 1, line: 'L124', pdr: 3, die: '1d6', sang: '1d4', turnos: 1 },
            { n: 2, line: 'L126', pdr: 4, die: '1d8', sang: '1d4', turnos: 2 },
            { n: 3, line: 'L128', pdr: 5, die: '2d6', sang: '1d6', turnos: 2 },
            { n: 4, line: 'L130', pdr: 6, die: '2d8', sang: '1d8', turnos: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L122;L132`, 'ataque-multiplo', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true },
                damage: [dmg(l.die, { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { dice: l.sang, duration: { turns: l.turnos, until: '' }, condition: 'acerto', once: true })],
            })
        ),
    }),
    /* 3ª Domínio Territorial: O Círculo: Reação; +2 a +5 em Bloqueio; contra-ataque 1d6 e 1d8 Cortante; empurrão de 1,5 m no N3. */
    forma({
        ordinal: 3,
        itemKey: 'tigre.3',
        name: 'Domínio Territorial: O Círculo',
        nameJp: 'San no Kata - Ryōiki En',
        sheet: `${FILE}:L138-L155`,
        maneuver: REACAO,
        unresolved: [
            'L153: a técnica protege contra um único ataque e exige Reação disponível: limite de uso e custo de ação sem campo.',
            'L155: não anula automaticamente Kekkijutsus, ataques em área ou efeitos que não permitam Bloqueio: exceções sem campo.',
            'L149: o empurrão de 1,5 m do N3 depende da falha do atacante em VIT CD 10 + FOR: condição de empurrão sem campo em push.',
            'L151: o novo Acerto contra projétil bloqueado do N4 usa o dano de 1d8 Cortante: gatilho específico de projétil sem campo.',
        ],
        levels: [
            { n: 1, line: 'L145', pdr: 3, bloq: 2, dados: [], src: 'L145', push: null, teste: false },
            { n: 2, line: 'L147', pdr: 4, bloq: 3, dados: ['1d6'], src: 'L147', push: null, teste: false },
            { n: 3, line: 'L149', pdr: 5, bloq: 4, dados: ['1d6'], src: 'L149;L147', push: 1.5, teste: true },
            { n: 4, line: 'L151', pdr: 6, bloq: 5, dados: ['1d6', '1d8'], src: 'L151;L147;L149', push: 1.5, teste: true },
        ].map((l) =>
            nivel(l.n, `${l.src};L153;L155`, l.dados.length ? 'reacao-bloqueio-contra-ataque' : 'reacao-bloqueio', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('bloqueio', l.bloq, {
                        target: 'self',
                        duration: 'reacao',
                        stacking: 'substitui',
                        condition: 'contra um ataque físico (L145)',
                    }),
                ],
                damage: l.dados.map((d) => dmg(d, { type: 'Cortante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })),
                push: l.push,
                test: l.teste ? teste('VIT', CD_10_FOR, { who: 'alvo', onSuccess: 'nada', onFail: 'nada' }) : null,
                unresolved:
                    l.n >= 3
                        ? ['L147: o 1d6 do N2 é herdado nos N3 e N4 (o nível não o repete): leitura de variação, a confirmar; no N4, o empurrão de 1,5 m do N3 (L149) é herdado.']
                        : [],
            })
        ),
    }),
    /* 4ª Rugido do Rei: Onda de Choque: Ataque; cone de 4,5 a 12 m; 2d6 a 5d6 Concussão; VIT CD 10 + FOR; Desequilibrado. */
    forma({
        ordinal: 4,
        itemKey: 'tigre.4',
        name: 'Rugido do Rei: Onda de Choque',
        nameJp: 'Shi no Kata - Ōja no Hōkō',
        sheet: `${FILE}:L159-L178`,
        maneuver: ATAQUE,
        unresolved: [
            'L178: no N4, Desorientado por 1 turno no lugar de Desequilibrado para um único inimigo que tenha falhado: escolha de um alvo sem campo.',
        ],
        levels: [
            { n: 1, line: 'L166', pdr: 3, cone: 4.5, dado: '2d6' },
            { n: 2, line: 'L168', pdr: 4, cone: 6, dado: '3d6' },
            { n: 3, line: 'L170', pdr: 5, cone: 9, dado: '4d6' },
            { n: 4, line: 'L172', pdr: 6, cone: 12, dado: '5d6' },
        ].map((l) =>
            nivel(l.n, `${l.line};L174;L176;L178`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'cone', radius: null, length: l.cone, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg(l.dado, { type: 'Concussão', scope: 'area', when: 'acerto' })],
                test: teste('VIT', CD_10_FOR, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            })
        ),
    }),
    /* 5ª Ocultação na Grama Alta: Espreita: Especial; uma modalidade por nível, cada uma com efeito próprio. */
    forma({
        ordinal: 5,
        itemKey: 'tigre.5',
        name: 'Ocultação na Grama Alta: Espreita',
        nameJp: 'Go no Kata - Yabu no Onmitsu',
        sheet: `${FILE}:L182-L199`,
        maneuver: ESPECIAL,
        unresolved: [
            'L189: cada nível traz uma modalidade própria ("escolha uma modalidade disponível em seu Nível"): os efeitos não se somam entre níveis.',
            'L199: não concede invisibilidade, teletransporte ou Ações de Ataque adicionais: regra sem campo.',
            'L195: a falha do VIT contra CD 10 + DEX só vale após um ataque bem-sucedido neste turno: condição do teste sem campo.',
            'L197: o +2d6 vale no primeiro acerto contra o alvo escolhido, no mesmo turno: condição de alvo sem campo.',
        ],
        levels: [
            {
                n: 1,
                line: 'L191',
                pdr: 2,
                mecanica: 'utilidade',
                move: { distance: 3, noOA: true },
                buff: [buff('furtividade', 2, { target: 'self', duration: 'execucao', condition: 'durante esse movimento (L191)' })],
            },
            {
                n: 2,
                line: 'L193',
                pdr: 3,
                mecanica: 'utilidade',
                move: { distance: 4.5, noOA: false },
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', condition: 'contra inimigo que tenha conseguido flanquear (L193)' })],
            },
            {
                n: 3,
                line: 'L195',
                pdr: 4,
                mecanica: 'status-no-alvo',
                test: teste('VIT', CD_10_DEX, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('desequilibrado', { condition: 'falha-no-teste' })],
            },
            {
                n: 4,
                line: 'L197',
                pdr: 5,
                mecanica: 'dano-proximo-ataque',
                move: { distance: 9, noOA: true },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
            },
        ].map((l) =>
            nivel(l.n, `${l.line};L189;L199`, l.mecanica, {
                cost: { pdr: l.pdr },
                move: l.move ?? null,
                buff: l.buff ?? [],
                test: l.test ?? null,
                apply: l.apply ?? [],
                damage: l.damage ?? [],
            })
        ),
    }),
    /* 6ª Garra do Tigre Celestial: Completa; cinco cortes, uma rolagem; 5d4 a 5d10 Cortante; Cortes Profundos (cura reduzida) do N2. */
    forma({
        ordinal: 6,
        itemKey: 'tigre.6',
        name: 'Garra do Tigre Celestial',
        nameJp: 'Roku no Kata - Tenkū no Tsume',
        sheet: `${FILE}:L203-L224`,
        maneuver: COMPLETA,
        unresolved: [
            'L220: Cortes Profundos (N2 em diante): falha em VIT CD 10 + FOR reduz a próxima cura à metade até o fim do próximo turno: redução de cura sem campo.',
            'L222: no N4, Desorientado por 1 turno se o dano for de pelo menos 20 após reduções e o alvo falhar em VIT: condição de dano sem campo (não tipado para não aplicar a mais).',
            'L224: a técnica não aplica Atordoamento automático: regra sem campo.',
        ],
        levels: [
            { n: 1, line: 'L212', pdr: 4, die: '5d4', profundos: false },
            { n: 2, line: 'L214', pdr: 5, die: '5d6', profundos: true },
            { n: 3, line: 'L216', pdr: 7, die: '5d8', profundos: true },
            { n: 4, line: 'L218', pdr: 9, die: '5d10', profundos: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L210;L220${l.n === 4 ? ';L222' : ''}`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(l.die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: l.profundos ? teste('VIT', CD_10_FOR, { who: 'alvo', onSuccess: 'nada', onFail: 'nada' }) : null,
            })
        ),
    }),
    /* 7ª Mordida na Jugular: Ataque; requisito alvo adjacente; 1d6 a 4d10 + FOR Concussivo; Derrubado; Restrição; execução no N4. */
    forma({
        ordinal: 7,
        itemKey: 'tigre.7',
        name: 'Mordida na Jugular',
        nameJp: 'Shichi no Kata - Nodōbue Kamikudaki',
        sheet: `${FILE}:L228-L256`,
        maneuver: ATAQUE,
        unresolved: [
            'L235: requisito "alvo adjacente": distância sem campo de adjacência (a regra de distância mínima não cobre a adjacência).',
            'L247-L256: execução instantânea de inimigo comum com menos de 25% do PDV Máximo antes do ataque, com VIT CD 10 + FOR: sem campo de execução; chefes, elites e Doze Luas não são executados, e recebem só o dano de 4d10 + FOR.',
            'L256: uma tentativa de execução por combate: limite da execução, sem campo próprio.',
        ],
        levels: [
            { n: 1, line: 'L237', pdr: 3, die: '1d6', status: ['derrubado'], restr: false },
            { n: 2, line: 'L239', pdr: 4, die: '2d6', status: ['derrubado', 'restricao'], restr: true },
            { n: 3, line: 'L241', pdr: 5, die: '3d6', status: ['derrubado', 'restricao'], restr: true, acerto2: true },
            { n: 4, line: 'L243', pdr: 6, die: '4d10', status: [], restr: false, execucao: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L235;L247${l.execucao ? ';L249;L251;L254;L256' : ''}`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(l.die, { type: 'Concussão', attrs: ['FOR'], scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', CD_10_FOR, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: l.status.map((s) =>
                    s === 'restricao'
                        ? status('restricao', { duration: { turns: 1, until: 'proximo-turno' }, condition: 'falha-no-teste' })
                        : status(s, { condition: 'falha-no-teste' })
                ),
                buff: l.acerto2
                    ? [buff('acerto', 2, { target: 'self', duration: 'ataque', condition: 'contra inimigos sob Sangramento (L241)' })]
                    : [],
                limits: {},
                unresolved:
                    l.execucao
                        ? ['L254: contra chefes, elites e Doze Luas só o dano de 4d10 + FOR: Derrubado e Restrição (N2 e N3) não são aplicados no N4 (leitura literal). A execução de L247 a L256 e o limite de uma tentativa por combate (L256) não têm campo.']
                        : [],
            })
        ),
    }),
    /* 8ª Dança do Vento e Trovão: Movimento; Corrida Vertical (N1), Salto do Trovão (N2), Predador Aéreo (N3), Movimento Tridimensional (N4). */
    forma({
        ordinal: 8,
        itemKey: 'tigre.8',
        name: 'Dança do Vento e Trovão',
        nameJp: 'Hachi no Kata - Fūrai no Mai',
        sheet: `${FILE}:L262-L275`,
        maneuver: MOVIMENTO,
        unresolved: [
            'L267: Corrida Vertical: percorrer paredes durante o deslocamento, terminando em superfície segura: movimento especial sem campo.',
            'L269: Salto do Trovão dobra o alcance dos saltos: sem campo de multiplicador de salto.',
            'L271: +1d6 de Concussão no primeiro acerto se o ataque for a partir de posição elevada: condição de posição sem campo.',
            'L273: ignora Terreno Difícil e +5 m de alcance do movimento: sem campo.',
            'L275: não concede voo, teletransporte ou Ações de Movimento adicionais: regra sem campo.',
        ],
        levels: [
            { n: 1, line: 'L267', pdr: 2, rd: false, dano: false },
            { n: 2, line: 'L269', pdr: 3, rd: true, dano: false },
            { n: 3, line: 'L271', pdr: 4, rd: true, dano: true },
            { n: 4, line: 'L273', pdr: 5, rd: true, dano: true },
        ].map((l) => {
            const linhas = [`${l.line}`, ...(l.n >= 2 ? ['L269'] : []), ...(l.n >= 3 ? ['L271'] : []), 'L275'];
            const unicas = [...new Set(linhas)];
            const mecanica = l.dano ? 'dano-proximo-ataque' : l.rd ? 'utilidade' : 'texto';
            return nivel(l.n, unicas.join(';'), mecanica, {
                cost: { pdr: l.pdr },
                buff: l.rd
                    ? [buff('rd', 0, { dice: '2d6', attr: '', target: 'self', duration: 'turno', condition: 'redução do Dano de Queda, após utilizar esta Forma (L269)' })]
                    : [],
                damage: l.dano
                    ? [dmg('1d6', { type: 'Concussão', scope: 'proximo-ataque', when: 'acerto' })]
                    : [],
                unresolved: l.rd || l.dano ? [] : ['L267: Corrida Vertical não tem campo de movimento em parede; texto transcrito, sem mecânica própria.'],
            });
        }),
    }),
    /* 9ª O Grande Cataclismo Zero: Ataque; 4d10 a 8d12 Concussão; consome 4 a 10 Ferocidade; 1d6 por 2 consumidos (fora do campo). */
    forma({
        ordinal: 9,
        itemKey: 'tigre.9',
        name: 'O Grande Cataclismo Zero',
        nameJp: 'Ku no Kata - Dai-saigai Zero',
        sheet: `${FILE}:L281-L308`,
        maneuver: ATAQUE,
        unresolved: [
            'L300: +1d6 de Concussão para cada 2 pontos de Ferocidade consumidos: tipado com perUnit "ferocidade" e teto em dados (2/3/4/5); degrau de 2 pontos por dado sem campo dedicado.',
            'L304: a Ferocidade é perdida mesmo se o ataque falhar: regra sem campo.',
            'L308: os estágios são recalculados após o consumo: regra sem campo.',
        ],
        levels: [
            { n: 1, line: 'L288', pdr: 6, die: '4d10', max: 4 },
            { n: 2, line: 'L290', pdr: 8, die: '5d10', max: 6 },
            { n: 3, line: 'L292', pdr: 10, die: '6d12', max: 8 },
            { n: 4, line: 'L294', pdr: 12, die: '8d12', max: 10 },
        ].map((l) =>
            nivel(l.n, `${l.line};L298;L300;L302;L304`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                requires: [{ kind: 'recurso-minimo', value: `${FEROCIDADE}: 4 (L298)` }],
                damage: [
                    dmg(l.die, { type: 'Concussão', scope: 'alvo', when: 'acerto' }),
                    dmg('1d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: { unit: 'ferocidade', attr: '', min: 2, max: l.max / 2 },
                    }),
                ],
                resource: [
                    recurso(FEROCIDADE, {
                        target: 'self',
                        spendAll: true,
                        cap: l.max,
                        when: 'uso',
                        condition: `consome até ${l.max} Ferocidade, declarada antes da rolagem de Acerto (L302)`,
                    }),
                ],
            })
        ),
    }),
    /* 10ª Encarnação do Tigre Branco: Deus da Montanha: Especial; até 3 turnos; PDR inicial mais PDV por turno; Nível 1 indisponível. */
    forma({
        ordinal: 10,
        itemKey: 'tigre.10',
        name: 'Encarnação do Tigre Branco: Deus da Montanha',
        nameJp: 'Jū no Kata - Byakko Yama no Kami',
        sheet: `${FILE}:L312-L344`,
        maneuver: ESPECIAL,
        unresolved: [
            'L320: custo de PDV por turno enquanto ativa, incluindo o turno de ativação: upkeep tipado por turno.',
            'L324: +1,5 m de alcance em ataques corpo a corpo e visão em ambientes escuros: alcance e visão sem campo.',
            'L326: +2 em resistências contra Amedrontado: teste de resistência sem campo.',
            'L328: ignora até 2 pontos de RD do alvo: ignorar parte da RD não tem campo.',
            'L336-L342: PDV gasto não é recuperado enquanto ativa; encerrar no início do turno antes do custo; Exaustão ao terminar; não reativar antes de Descanso Longo: regras sem campo, exceto o nível de Exaustão (tipado).',
            'L344: sem imunidade automática a Atordoamento nem ignora toda RD: regra sem campo.',
        ],
        levels: [
            gap(1, 'L322'),
            { n: 2, line: 'L324', pdr: 10, pdv: 4 },
            { n: 3, line: 'L326', pdr: 12, pdv: 5 },
            { n: 4, line: 'L328', pdr: 15, pdv: 6 },
        ].map((l) => {
            if (l.gap) return l;
            const acerto = l.n === 4;
            return nivel(l.n, `${l.line};L320;L340`, l.n >= 3 ? 'utilidade' : 'texto', {
                cost: {
                    pdr: l.pdr,
                    upkeep: { amount: l.pdv, resource: 'PDV', per: 'turno' },
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                damage: [],
                buff: [
                    ...(l.n >= 3
                        ? [buff('dano-arma', 2, { target: 'self', duration: 'turno', turns: 3, condition: 'primeiro ataque bem-sucedido de cada turno (L326); mantido no N4 (L328)' })]
                        : []),
                    ...(acerto
                        ? [buff('acerto', 1, { target: 'self', duration: 'turno', turns: 3, condition: 'enquanto a Forma estiver ativa (até 3 turnos), L328' })]
                        : []),
                ],
                unresolved:
                    l.n >= 2
                        ? ['L324: alcance e visão do N2 não têm campo: texto transcrito, sem mecânica própria.']
                        : [],
            });
        }),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
