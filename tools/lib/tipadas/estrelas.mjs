/**
 * Respiração das Estrelas, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração das Estrelas.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): "o dano aumenta…" e "o deslocamento aumenta…" descrevem
 * variação do nível anterior; o efeito que o nível não repete é herdado, tipado e marcado em pendência com a linha.
 * "Mantém os efeitos anteriores" é explícito e copia o nível anterior.
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Nunca cita linha de dados ou de PDR de outro nível.
 * Dado "por Constelação" (1d6 por Constelação consumida etc.) não tem unidade em PER_UNITS: fica em pendência e não entra
 * como dado fixo. O teste exclui esse padrão do conjunto de dados da ficha.
 * Estado Supremo (Supernova) não é Forma: é passiva de estado, e seus Níveis 1 a 4 ficam em pendência com a linha
 * (passiva não tem níveis de dano). Ver recursos-estrelas.md.
 */
import { buff, dmg, forma, ganho, manobra, nivel, passiva, patamar, perda, recurso, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'estrelas';
export const FILE = 'Respiração das Estrelas.md';

/** Linhas que não viram Item: introdução e identidade (títulos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 13,
        kind: 'introducao',
        title: 'Introdução da Respiração das Estrelas',
    },
    {
        from: 413,
        to: 421,
        kind: 'referencia',
        title: 'Identidade da Respiração das Estrelas',
    },
]);

/** Dano Perfurante, Cortante e Concussão estão no enum. Nenhum tipo fora dele nesta fonte. */

/** CD das Estrelas (L385): 10 + metade do Nível de Personagem, arredondada para baixo, + FDV. */
const CD = { base: 10, attrs: ['FDV'], levelHalf: true };

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const COMPLETA_E_ATAQUE = manobra('Completa e Ataque', 'and', ['completa', 'ataque']);

/** Nome do recurso da passiva Lucidez Estelar (Constelações), usado pelas Formas. */
const CONSTELACOES = 'Constelações';

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Lucidez Estelar',
        sheet: `${FILE}:L15-L39`,
        kind: 'passiva',
        order: 1,
        src: 'L19;L21;L23;L25;L27;L29;L31;L33;L35;L37;L39',
        limits: { perRound: 2 },
        resources: [
            recursoPassiva({
                name: CONSTELACOES,
                unit: 'Constelação',
                cap: 7,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'acerta um inimigo a pelo menos 6 m, ou um inimigo que desconhece sua posição (L23); um mesmo ataque concede só 1 pelos gatilhos normais (L25)',
                    }),
                    ganho('turno', 1, {
                        condition: 'completa uma rodada inteira fora do alcance corpo a corpo dos adversários (L23)',
                    }),
                ],
                losses: [perda('combate', 'fim do combate ou praticante Inconsciente (L39)')],
                spends: [],
                tiers: [
                    patamar(2, { note: 'Alcance das Formas +1,5 m (L27)' }),
                    patamar(4, { note: 'Alcance total +3 m e desbloqueia Curvatura Estelar (L29, L35)' }),
                    patamar(6, { note: 'Alcance total +4,5 m (L31)' }),
                    patamar(7, { note: 'Permite ativar a Supernova (L33)' }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L27-L31: aumento de alcance das Formas: BUFF não tem stat de alcance; o patamar fica como nota.',
            'L35: Curvatura Estelar (consumir 1 Constelação para ignorar penalidades de cobertura parcial): ação de custo não tem campo no recurso.',
            'L37: o alcance adicional não aumenta os raios de área: regra de escopo não tem campo.',
            'L25: limite de 2 por rodada tipado em limits.perRound (passiva).',
        ],
    }),
    passiva({
        name: 'Rastros de Luz',
        sheet: `${FILE}:L41-L49`,
        kind: 'passiva',
        order: 2,
        src: 'L43;L45;L47;L49',
        limits: { perTurn: 1 },
        unresolved: [
            'L43: uma vez por turno, ao executar Forma ofensiva, pode deixar trajetória de até 1,5 m: a passiva não tem campo de área de rastro.',
            'L45: inimigos que atravessarem o rastro recebem 1d4 de Dano Cortante, uma vez por turno: dano de passiva sem campo de dano.',
            'L47: criar o rastro sob um inimigo não causa dano imediato: regra sem campo.',
        ],
    }),
    passiva({
        name: 'Supernova',
        sheet: `${FILE}:L53-L83`,
        kind: 'estado',
        order: 3,
        src: 'L57;L59;L63;L65;L67;L77;L79;L81;L83',
        states: [{ name: 'Supernova', effects: [] }],
        unresolved: [
            'L63: ativação consome 7 Constelações e 6 PDR: gasto de recurso e PDR para estado não tem campo nesta passiva.',
            'L65: Salto Estelar de até 15 m sem Ataques de Oportunidade: deslocamento de estado não tem campo.',
            'L67: no turno seguinte, Ação de Ataque libera explosão de 9 m de raio centrada no ponto do salto: área de estado não tem campo.',
            'L69-L75: Nível 1 causa 4d8 + FDV de Concussão; Nível 2, 6d8 + FDV; Nível 3, 8d8 + FDV; Nível 4, 10d8 + FDV. Estado Supremo não é Forma e passiva não tem níveis de dano: danos transcritos aqui, sem Item tipado.',
            'L77: uma única rolagem de Acerto comparada às Defesas dos inimigos na área: sem campo de estado.',
            'L79: se não executar a explosão no próximo turno, a Supernova termina: condição sem campo.',
            'L81: após a explosão, o praticante recebe Cegueira Parcial até o início do próximo turno (autoaplicação): apply não tem alvo próprio.',
            'L83: Eco da Supernova: até o fim do próximo turno, a 9ª Forma pode ser usada sem o requisito de Constelações, com as disponíveis para o dano variável: regra sem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração das Estrelas',
        sheet: `${FILE}:L383-L409`,
        kind: 'regra',
        order: 4,
        src: 'L385;L393;L403;L405;L407',
        unresolved: [
            'L403: Constelações limitadas a 7, com ganhos especiais respeitando 2 por rodada: limites já em limits e no recurso da Lucidez Estelar.',
            'L405: efeitos de contato valem uma vez por ação, salvo exceção expressa: regra sem campo.',
            'L409: Dano Solar não é provocado automaticamente: sem campo (não há tipo Solar no enum).',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Brilho Anterior: Ataque; alcance 12 m; 3d6 a 6d6 + FDV Perfurante; Vantagem ou +2 em Acerto; SAB no N4. */
    forma({
        ordinal: 1,
        itemKey: 'estrelas.1',
        name: 'Brilho Anterior',
        nameJp: 'Ichi no Kata - Sente no Hikari',
        sheet: `${FILE}:L87-L109`,
        maneuver: ATAQUE,
        unresolved: [
            'L107: a partir do N3, RD física ignorada (3 no N3 e 4 no N4) contra inimigos desprevenidos a 9 m: ignorar parte da RD não tem campo.',
            'L109: o teste de SAB do N4 só vale para o alvo que desconhecia a posição do praticante: condição do teste não tem campo.',
        ],
        levels: [
            { n: 1, line: 'L97', pdr: 2, die: '3d6' },
            { n: 2, line: 'L99', pdr: 3, die: '4d6' },
            { n: 3, line: 'L101', pdr: 4, die: '5d6', rd: true },
            { n: 4, line: 'L103', pdr: 5, die: '6d6', rd: true, teste: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L105${l.rd ? ';L107' : ''}${l.teste ? ';L109' : ''}`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                range: { m: 12, target: 'inimigo' },
                damage: [dmg(l.die, { type: 'Perfurante', attrs: ['FDV'], scope: 'alvo', when: 'acerto' })],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'ataque',
                        condition: 'alvo desconhece a posição do praticante (L105)',
                    }),
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'ataque',
                        condition: 'alvo conhece a posição do praticante: +2 em Acerto (L105)',
                    }),
                ],
                test: l.teste
                    ? teste('SAB', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' })
                    : null,
                apply: l.teste ? [status('desorientado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } })] : [],
            })
        ),
    }),
    /* 2ª Ponto Falso: Especial; deslocamento de 6 m a 9 m sem OA; +2 em Esquiva e Bloqueio no N3; Rastro Refratado no N4. */
    forma({
        ordinal: 2,
        itemKey: 'estrelas.2',
        name: 'Ponto Falso',
        nameJp: 'Ni no Kata - Kyoiten',
        sheet: `${FILE}:L113-L131`,
        maneuver: ESPECIAL,
        unresolved: [
            'L129: o deslocamento não consome a Ação de Movimento: custo de ação não tem campo.',
            'L127: Rastro Refratado (N4) em área de trajetória: a forma da área não tem campo; 1d6 de Cortante tipado com alcance de atravessar.',
            'L131: terminar fora do alcance corpo a corpo dá +1 Constelação, com limite por rodada: ganho condicional sem campo de condição, removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L121', pdr: 1, move: 6 },
            { n: 2, line: 'L123', pdr: 2, move: 7.5 },
            { n: 3, line: 'L125', pdr: 2, move: 9, buff: true },
            { n: 4, line: 'L127', pdr: 3, move: 9, buff: true, rastro: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L129;L131`, l.n >= 3 ? 'utilidade' : 'texto', {
                cost: { pdr: l.pdr },
                move: { distance: l.move, noOA: true },
                buff: l.buff
                    ? [
                          buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 1, condition: 'até o início do próximo turno (L125)' }),
                          buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 1, condition: 'até o início do próximo turno (L125)' }),
                      ]
                    : [],
                damage: l.rastro ? [dmg('1d6', { type: 'Cortante', scope: 'area', when: 'movimento' })] : [],
                unresolved:
                    l.n === 4
                        ? ['L127: "mantém os efeitos anteriores" (explícito): deslocamento de 9 m, +2 em Esquiva e Bloqueio mantidos.']
                        : l.n <= 2
                          ? ['L121-L123: o deslocamento sem OA está tipado em move; sem mecânica de executor própria (texto).']
                          : [],
            })
        ),
    }),
    /* 3ª Mapa Ilegível: Ataque; requisito 4,5 m do alvo; 3 ataques de 1d8 a 3d10 Cortante; FDV uma vez; FDV contra desorientar. */
    forma({
        ordinal: 3,
        itemKey: 'estrelas.3',
        name: 'Mapa Ilegível',
        nameJp: 'San no Kata - Yomenai Chizu',
        sheet: `${FILE}:L135-L161`,
        maneuver: ATAQUE,
        unresolved: [
            'L161: efeitos de contato limitados a uma aplicação por ação: regra sem campo.',
            'L155: o FDV é somado uma vez ao total; o tipo do acréscimo segue o dos ataques (Cortante), por leitura da ficha. O executor soma cada entrada de dano uma vez por plano e não multiplica por ataques: se a UI repetir o plano por acerto, o FDV soma em cada acerto (ponto de integração).',
            'L159: no N4, acertar os três ataques dá +1 Constelação com limite por rodada: ganho condicional sem campo, removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L145', pdr: 4, die: '1d8' },
            { n: 2, line: 'L147', pdr: 5, die: '2d6' },
            { n: 3, line: 'L149', pdr: 6, die: '2d8' },
            { n: 4, line: 'L151', pdr: 8, die: '3d10', constelacao: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L153;L155;L157;L159;L161`, 'ataque-multiplo', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', count: 3, perAttackRoll: true },
                requires: [{ kind: 'distancia-minima', value: '4,5 m do alvo (L141)' }],
                damage: [
                    dmg(l.die, { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('', { type: 'Cortante', attrs: ['FDV'], scope: 'alvo', when: 'acerto' }),
                ],
                test: teste('FDV', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('desorientado', { condition: 'dois-acertos-no-alvo', duration: { turns: 1, until: '' } })],
            })
        ),
    }),
    /* 4ª Luz Curvada: Ataque; requisito 2 Constelações; alcance 15 m; 3d8 a 6d8 + FDV Cortante; ignora cobertura parcial. */
    forma({
        ordinal: 4,
        itemKey: 'estrelas.4',
        name: 'Luz Curvada',
        nameJp: 'Shi no Kata - Magariru Hikari',
        sheet: `${FILE}:L165-L191`,
        maneuver: ATAQUE,
        unresolved: [
            'L185: ignora penalidade de cobertura parcial e contorna cobertura total com trajetória desobstruída: sem campo de cobertura.',
            'L187: não atravessa paredes totalmente fechadas: sem campo.',
            'L189: o teste de SAB e o Desequilibrado valem só para inimigo atingido atrás de cobertura total: condição de cobertura sem campo.',
        ],
        levels: [
            { n: 1, line: 'L177', pdr: 3, die: '3d8' },
            { n: 2, line: 'L179', pdr: 4, die: '4d8' },
            { n: 3, line: 'L181', pdr: 5, die: '5d8', desq: true },
            { n: 4, line: 'L183', pdr: 6, die: '6d8', desq: true, acerto2: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L185;L187${l.desq ? ';L189' : ''}${l.acerto2 ? ';L191' : ''}`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 2 (L171)` }],
                range: { m: 15, target: 'inimigo' },
                damage: [dmg(l.die, { type: 'Cortante', attrs: ['FDV'], scope: 'alvo', when: 'acerto' })],
                test: l.desq ? teste('SAB', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }) : null,
                apply: l.desq ? [status('desequilibrado', { condition: 'falha-no-teste' })] : [],
                buff: l.acerto2
                    ? [buff('acerto', 2, { target: 'self', duration: 'proximo-ataque', condition: 'próximo ataque contra o mesmo inimigo neste turno (L191)' })]
                    : [],
            })
        ),
    }),
    /* 5ª Recuo Estelar: Reação; requisito 1 Constelação; recuo de 4,5 m a 6 m sem OA; teste de DEX CD 13 a 11 (N4 sem teste). */
    forma({
        ordinal: 5,
        itemKey: 'estrelas.5',
        name: 'Recuo Estelar',
        nameJp: 'Go no Kata - Hoshi no Taihi',
        sheet: `${FILE}:L195-L221`,
        maneuver: REACAO,
        unresolved: [
            'L213: falha no teste de DEX permite metade do deslocamento: campo de falha parcial não tem.',
            'L217: se terminar fora do alcance e o inimigo não puder alcançá-lo, o ataque falha: regra sem campo.',
            'L219: a partir do N2, o agressor recebe Desvantagem no próximo Acerto contra o praticante até o fim do próximo turno: Desvantagem não tem campo em buff.',
            'L211: N4 reage a ataques à distância originados a até 6 m: gatilho de reação não tem campo.',
            'L221: se o recuo fizer o ataque falhar, +1 Constelação com limite por rodada: ganho condicional sem campo, removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L205', pdr: 2, move: 4.5, cd: 13 },
            { n: 2, line: 'L207', pdr: 3, move: 4.5, cd: 12 },
            { n: 3, line: 'L209', pdr: 3, move: 6, cd: 11 },
            { n: 4, line: 'L211', pdr: 4, move: 6, cd: null },
        ].map((l) =>
            nivel(l.n, `${l.line};L213;L215;L217;L219;L221`, 'texto', {
                cost: { pdr: l.pdr },
                move: { distance: l.move, noOA: true },
                test: l.cd === null ? null : teste('DEX', { base: l.cd }, { who: 'self', onSuccess: 'nada', onFail: 'nada' }),
                unresolved: ['L213-L221: recuo e teste de DEX tipados; o efeito de reação e a falha pela metade não têm mecânica própria no executor (texto).'],
            })
        ),
    }),
    /* 6ª Estrela Cadente: Completa e Ataque no turno seguinte; requisito 3 Constelações; alcance 30 m; RD da carga; disparo com Vantagem. */
    forma({
        ordinal: 6,
        itemKey: 'estrelas.6',
        name: 'Estrela Cadente',
        nameJp: 'Roku no Kata - Nagareboshi',
        sheet: `${FILE}:L225-L251`,
        maneuver: COMPLETA_E_ATAQUE,
        unresolved: [
            'L237: "dano máximo dos dados da arma": o dado da arma não tem valor máximo fixo (maxOnCrit só cobre Acerto Crítico): sem campo.',
            'L245-L247: a carga usa a Ação Completa no primeiro turno e o disparo a Ação de Ataque no segundo: sem campo de turno de carga.',
            'L251: o carregamento termina se o praticante ficar Atordoado ou Inconsciente antes do disparo: condição sem campo.',
        ],
        levels: [
            { n: 1, line: 'L237', pdr: 5, rd: 0, die: '2d8' },
            { n: 2, line: 'L239', pdr: 6, rd: 2, die: '3d8' },
            { n: 3, line: 'L241', pdr: 7, rd: 4, die: '4d8' },
            { n: 4, line: 'L243', pdr: 8, rd: 6, die: '6d8' },
        ].map((l) =>
            nivel(l.n, `${l.line};L233;L245;L247;L249;L251`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', advantage: true },
                range: { m: 30, target: 'inimigo' },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 3 (L231)` }],
                buff: [buff('rd', l.rd, { attr: 'FDV', target: 'self', duration: 'turno', turns: 1, condition: 'durante a carga (L237, L239, L241, L243)' })],
                damage: [
                    dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } }),
                    dmg(l.die, { type: 'Perfurante', attrs: ['FDV'], scope: 'alvo', when: 'acerto' }),
                ],
            })
        ),
    }),
    /* 7ª Constelação Nova: Ataque; requisito 4 Constelações; alcance 18 m; consome todas; 1d8 a 2d10 + FDV Concussão. */
    forma({
        ordinal: 7,
        itemKey: 'estrelas.7',
        name: 'Constelação Nova',
        nameJp: 'Shichi no Kata - Shin Seiza',
        sheet: `${FILE}:L255-L281`,
        maneuver: ATAQUE,
        unresolved: [
            'L273 e L275: ignora até 4 e até 6 pontos de RD física: ignorar parte da RD não tem campo.',
            'L281: no N4, consumir exatamente 7 Constelações estende a explosão a inimigos em raio de 6 m, com metade do dano: área secundária sem campo.',
            'L279: ao reduzir o alvo a 0 PDV, recupera 2 (N1 e N2) ou 3 (N3 e N4) Constelações: ganho condicional sem campo, removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L269', pdr: 5, porConst: '1d6', die: '1d8', recupera: 2 },
            { n: 2, line: 'L271', pdr: 6, porConst: '1d8', die: '1d8', recupera: 2 },
            { n: 3, line: 'L273', pdr: 7, porConst: '1d10', die: '2d8', recupera: 3 },
            { n: 4, line: 'L275', pdr: 9, porConst: '1d12', die: '2d10', recupera: 3 },
        ].map((l) =>
            nivel(l.n, `${l.line};L277;L279;L281`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                range: { m: 18, target: 'inimigo' },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 4 (L261)` }],
                damage: [
                    dmg(l.porConst, {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: { unit: 'constelacao', attr: '', min: 4, max: null },
                    }),
                    dmg(l.die, { type: 'Concussão', scope: 'alvo', when: 'acerto', attrs: l.n === 4 ? ['FDV'] : [] }),
                ],
                resource: [
                    recurso(CONSTELACOES, { target: 'self', spendAll: true, when: 'uso', condition: 'consome todas as Constelações ao declarar (L267)' }),
                ],
            })
        ),
    }),
    /* 8ª Olho do Céu: Especial; requisito 5 Constelações; área de raio 18 m; revela ocultos; 1 Constelação por revelado, máx 2. */
    forma({
        ordinal: 8,
        itemKey: 'estrelas.8',
        name: 'Olho do Céu',
        nameJp: 'Hachi no Kata - Tenkū no Me',
        sheet: `${FILE}:L285-L309`,
        maneuver: ESPECIAL,
        unresolved: [
            'L305: duração de 1 + FDV turnos, máximo 5: duração por atributo com teto não tem campo na área.',
            'L301: N3, inimigos revelados recebem Desvantagem no primeiro ataque contra o praticante na próxima rodada: Desvantagem não tem campo em buff.',
            'L309: a Forma revela posições, mas não remove Inalvejável nem permite atacar através de barreiras fechadas: sem campo.',
            'L307: 1 Constelação por inimigo efetivamente oculto revelado, máximo 2 por ativação: ganho condicional sem campo, removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L297', pdr: 5 },
            { n: 2, line: 'L299', pdr: 6 },
            { n: 3, line: 'L301', pdr: 7 },
            { n: 4, line: 'L303', pdr: 8 },
        ].map((l) =>
            nivel(l.n, `${l.line};L295;L305;L307;L309`, 'utilidade', {
                cost: { pdr: l.pdr },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 5 (L291)` }],
                area: { shape: 'circulo', radius: 18, length: null, maxTargets: null, includesAllies: false, turns: null },
            })
        ),
    }),
    /* 9ª Luz Póstuma: Completa; requisito 6 Constelações ou Eco da Supernova; alcance 30 m; +3 em Acerto; consome todas. */
    forma({
        ordinal: 9,
        itemKey: 'estrelas.9',
        name: 'Luz Póstuma',
        nameJp: 'Ku no Kata - Zanshō no Hikari',
        sheet: `${FILE}:L313-L341`,
        maneuver: COMPLETA,
        unresolved: [
            'L329: o tipo Perfurante dos N2 a N4 é herdado do N1 (a linha não repete o tipo).',
            'L331 e L333: ignora até 5 e até 7 pontos de RD física: ignorar parte da RD não tem campo.',
            'L335: não sofre penalidades comuns de longo alcance dentro da distância permitida: sem campo.',
            'L341: usando o Eco da Supernova sem Constelações, aplica só o dano fixo do Nível: dano fixo por nível não tipado.',
        ],
        levels: [
            { n: 1, line: 'L327', pdr: 8, porConst: '1d8', die: '3d8' },
            { n: 2, line: 'L329', pdr: 9, porConst: '1d10', die: '4d8' },
            { n: 3, line: 'L331', pdr: 10, porConst: '2d8', die: '5d8' },
            { n: 4, line: 'L333', pdr: 11, porConst: '1d12', die: '6d10', fdv: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L335;L337;L339;L341`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                range: { m: 30, target: 'inimigo' },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 6 ou Eco da Supernova (L319)` }],
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'ataque', condition: '+3 em Acerto (L335)' }),
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'ataque',
                        condition: 'alvo Atordoado, com Cegueira Parcial ou incapaz de identificar a posição (L337)',
                    }),
                ],
                damage: [
                    dmg(l.porConst, {
                        type: 'Perfurante',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: { unit: 'constelacao', attr: '', min: 0, max: null },
                    }),
                    dmg(l.die, { type: 'Perfurante', attrs: l.fdv ? ['FDV'] : [], scope: 'alvo', when: 'acerto' }),
                ],
                resource: [recurso(CONSTELACOES, { target: 'self', spendAll: true, when: 'uso', condition: 'consome todas ao declarar (L325)' })],
            })
        ),
    }),
    /* 10ª Impacto Galáctico: Completa; requisito 5 Constelações; salto de 12 m sem OA; área de 6 a 9 m; FOR CD; Derrubado. */
    forma({
        ordinal: 10,
        itemKey: 'estrelas.10',
        name: 'Impacto Galáctico',
        nameJp: 'Jū no Kata - Ginga no Shōgeki',
        sheet: `${FILE}:L345-L379`,
        maneuver: COMPLETA,
        unresolved: [
            'L373 e L375: falhar por 5 ou mais aplica Desorientado (a partir do N2) e, no N4, Atordoamento em vez de Desorientado: a margem de falha não tem campo.',
            'L377: Cicatriz Galáctica (N4): área de 3 m por 2 turnos com 2d8 de Concussão por turno a quem entrar: área persistente com dano por turno não tem campo.',
            'L379: após executar, o praticante recebe Cegueira Parcial até o início do próximo turno (autoaplicação): apply não tem alvo próprio.',
        ],
        levels: [
            { n: 1, line: 'L359', pdr: 8, porConst: '1d6', die: '2d8', raio: 6 },
            { n: 2, line: 'L361', pdr: 9, porConst: '1d8', die: '3d8', raio: 6 },
            { n: 3, line: 'L363', pdr: 10, porConst: '1d8', die: '4d8', raio: 7.5 },
            { n: 4, line: 'L365', pdr: 12, porConst: '1d10', die: '5d10', raio: 9 },
        ].map((l) =>
            nivel(l.n, `${l.line};L367;L369;L371`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: l.raio, length: null, maxTargets: null, includesAllies: false, turns: null },
                requires: [{ kind: 'recurso-minimo', value: `${CONSTELACOES}: 5 (L351)` }],
                move: { distance: 12, noOA: true },
                damage: [
                    dmg(l.porConst, {
                        type: 'Concussão',
                        scope: 'area',
                        when: 'acerto',
                        perUnit: { unit: 'constelacao', attr: '', min: 5, max: null },
                    }),
                    dmg(l.die, { type: 'Concussão', scope: 'area', when: 'acerto' }),
                ],
                test: teste('FOR', CD, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
                resource: [recurso(CONSTELACOES, { target: 'self', spendAll: true, when: 'uso', condition: 'consome todas ao declarar (L357)' })],
            })
        ),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
