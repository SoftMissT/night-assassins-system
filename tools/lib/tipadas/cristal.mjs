/**
 * Respiração do Cristal, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Cristal.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): "mantém o benefício anterior" e "mantém os efeitos
 * anteriores" são explícitos e copiam o nível anterior. "O bônus aumenta para…" substitui o valor anterior (stacking
 * 'substitui'). O que o nível não repete e a ficha não manda retirar é herdado, tipado e marcado em pendência com a linha.
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Nunca cita linha de dados ou de PDR de outro nível.
 * Espelhos Reversos: o dado de Reflexão (1d6, L91) não é dado de Forma; a linha fica fora de `src` e a rolagem vai para
 * pendência. Dado com unidade (PDR por espelho) é PDR por unidade: o valor do nível é o custo por espelho, e a multiplicação
 * fica em pendência.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, patamar, recurso, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'cristal';
export const FILE = 'Respiração do Cristal.md';

/** Linhas que não viram Item: front matter, introdução e identidade (títulos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 25,
        kind: 'introducao',
        title: 'Introdução da Respiração do Cristal',
    },
    {
        from: 448,
        to: 456,
        kind: 'referencia',
        title: 'Identidade da Respiração do Cristal',
    },
]);

/** CD de VIT/SAB/FOR das Formas que usam "CD 10 + FDV do praticante" (L328, L379). */
const CD_FDV = { base: 10, attrs: ['FDV'], levelHalf: false };

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Lótus Prismática',
        sheet: `${FILE}:L28-L67`,
        kind: 'passiva',
        order: 1,
        src: 'L32;L34;L36;L38;L42;L52;L54;L56;L58;L60;L62;L64',
        limits: { perCombat: 1 },
        resources: [
            recursoPassiva({
                name: 'Lótus Prismática',
                unit: 'aliado',
                cap: 4,
                gains: [],
                losses: [],
                spends: [],
                tiers: [
                    patamar(1, { note: 'Nível 1: beneficia até 1 aliado compatível (L42)' }),
                    patamar(2, { note: 'Nível 2: beneficia até 2 aliados compatíveis (L44)' }),
                    patamar(3, { note: 'Nível 3: beneficia até 3 aliados compatíveis (L46)' }),
                    patamar(4, { note: 'Nível 4: beneficia até 4 aliados compatíveis (L48)' }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L32: a quantidade de aliados é igual ao Nível de Respiração atual, escolhida no início do combate sem ação: escolha de aliados não tem campo.',
            'L36: Lótus Vital: +2 de PDV Máximo temporário e 2 PDV temporários: sem campo de PDV Máximo temporário em buff.',
            'L38: Lótus Espiritual: +2 de PDR Máximo temporário e 2 PDR temporários: sem campo de PDR Máximo temporário em buff.',
            'L52: cada aliado recebe um só benefício por combate, e o mesmo personagem não acumula várias Lótus (L54): regra de escolha sem campo.',
            'L62: ao final do combate, limites voltam ao normal e excedentes somem: tipado como clearsAt "combate"; o excedente não tem campo.',
            'L64: sem aliados compatíveis suficientes, os benefícios restantes não são distribuídos: regra sem campo.',
            'L67: Respirações compatíveis: Pedra, Areia e Luz. Lista de compatibilidade não tem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Cristal',
        sheet: `${FILE}:L406-L444`,
        kind: 'regra',
        order: 2,
        src: 'L408;L410;L412;L414;L416;L418;L420;L422;L426;L440;L444',
        unresolved: [
            'L408: somente uma gema entre Esmeraldas, Topázio, Rubi e Ametista fica ativa; ativar outra encerra a anterior: exclusão entre Formas sem campo.',
            'L410: Diamante Aquarela também encerra a gema ativa: exclusão sem campo.',
            'L414-L416: bônus de Acerto e de Esquiva/Bloqueio concedidos pela Respiração não passam de +2 por rolagem: teto sem campo.',
            'L420: efeitos que acrescentam dados ao dano valem uma vez por ação: sem campo.',
            'L426: Dano de Ferida não é aplicado por nenhuma Forma desta versão: regra sem campo.',
            'L430: Dano Perfurante (fragmentos) e L432: Dano de Fogo (calor da Lava) usados como tipos das Formas, sem regra extra.',
            'L440: margem de crítico ampliada só pelo Topázio: sem campo.',
            'L444: Formas de 2 turnos vão do turno de ativação até o fim do turno seguinte do praticante: duração sem campo.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Espelhos Reversos: Especial; alcance 9 m; 1 a 3 espelhos a 2 PDR cada; reflexão com 1d6; +1 em Acerto no N4. */
    forma({
        ordinal: 1,
        itemKey: 'cristal.1',
        name: 'Espelhos Reversos',
        nameJp: 'Ichi no Kata - Ribasumira',
        sheet: `${FILE}:L71-L109`,
        maneuver: ESPECIAL,
        unresolved: [
            'L79-L85: "2 PDR por espelho": o custo é por espelho ativo; a multiplicação pelo número de espelhos não tem campo (cost.pdr é o valor por espelho).',
            'L91: rolagem de Reflexão de 1d6 (igual ou inferior aos espelhos ativos): rolagem própria, sem campo; fora do src para não confundir com dado de Forma.',
            'L103: cada espelho dura até 3 turnos do praticante, incluindo o da criação: duração de área sem campo.',
            'L105: um espelho por ativação e uma reflexão por turno: a limitação de criação não tem campo; a de reflexão é limits.perTurn.',
            'L107: sofrer 1 PDV de dano destrói um espelho ativo: gatilho de destruição sem campo.',
        ],
        levels: [
            { n: 1, line: 'L79', pdr: 2, buff: false },
            { n: 2, line: 'L81', pdr: 2, buff: false },
            { n: 3, line: 'L83', pdr: 2, buff: false },
            { n: 4, line: 'L85', pdr: 2, buff: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L89;L93;L95;L101;L109${l.buff ? ';L85' : ''}`, 'utilidade', {
                cost: { pdr: l.pdr },
                range: { m: 9, target: 'inimigo' },
                limits: { perTurn: 1 },
                buff: l.buff
                    ? [buff('acerto', 1, { target: 'self', duration: 'ataque', condition: 'ataque com sucesso através de reflexão (L85)' })]
                    : [],
            })
        ),
    }),
    /* 2ª Esmeraldas Cintilantes: Especial; alcance da arma 3 a 9 m; ataque com a arma; recupera 1d4 a 1d6 + PDV; 2 a 4 PDR. */
    forma({
        ordinal: 2,
        itemKey: 'cristal.2',
        name: 'Esmeraldas Cintilantes',
        nameJp: 'Ni no Kata - Kagayaku Emerarudo',
        sheet: `${FILE}:L113-L145`,
        maneuver: ESPECIAL,
        unresolved: [
            'L129: duração de 2 turnos incluindo o da ativação: duração sem campo.',
            'L133: Afinidade com Florestas (+1 de dano no primeiro ataque bem-sucedido em terreno florestal): condição de terreno sem campo.',
            'L137: a recuperação de PDV vale só uma vez por combate, mesmo se a Forma for ativada de novo: limite da recuperação, não da Forma, sem campo (removido do nível).',
            'L139-L141: o ataque à distância é o ataque normal da arma (alcance em range), não um ataque da Forma; a técnica não concede ataques adicionais: sem attack nem dano próprios.',
            'L145: ativar outra gema encerra esta Forma: exclusão sem campo.',
        ],
        levels: [
            { n: 1, line: 'L121', pdr: 2, alcance: 3, dado: '1d4', mais: 0 },
            { n: 2, line: 'L123', pdr: 3, alcance: 6, dado: '1d4', mais: 1 },
            { n: 3, line: 'L125', pdr: 3, alcance: 6, dado: '1d6', mais: 1 },
            { n: 4, line: 'L127', pdr: 4, alcance: 9, dado: '1d6', mais: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L137;L139;L141;L143`, 'recurso', {
                cost: { pdr: l.pdr },
                range: { m: l.alcance, target: 'inimigo' },
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        dice: l.dado,
                        gain: l.mais,
                        when: 'uso',
                        condition: `ao ativar a técnica: ${l.dado} + ${l.mais} PDV (L${l.line.slice(1)})`,
                        breathingLevel: null,
                    }),
                ],
            })
        ),
    }),
    /* 3ª Topázio das Profundezas: Especial; +1 e depois +2 em Acerto no primeiro ataque do turno; Acerto Crítico no 19 no N4. */
    forma({
        ordinal: 3,
        itemKey: 'cristal.3',
        name: 'Topázio das Profundezas',
        nameJp: 'San no Kata - Fukai Tokoro Kara no Topazu',
        sheet: `${FILE}:L150-L180`,
        maneuver: ESPECIAL,
        unresolved: [
            'L160: +1 nos testes de Respiração da Recuperação enquanto a Forma estiver ativa: teste de recuperação sem campo de bônus.',
            'L162: o benefício de Recuperação continua no N3: mesma pendência do N2 (L160).',
            'L164: crítico no 19 ou 20 natural: vale uma vez por ativação e só no primeiro ataque da Forma; critMin aplica a todos os ataques, então o limite fica em pendência.',
            'L170: Afinidade com Águas Profundas (+1 na primeira Esquiva do turno perto de água): condição de terreno sem campo.',
            'L176: o bônus de Recuperação não concede novas utilizações da Respiração da Recuperação: regra sem campo.',
            'L178: os bônus de Acerto não se multiplicam pela quantidade de ataques: regra sem campo.',
            'L166: duração de 2 turnos incluindo o da ativação: sem campo.',
        ],
        levels: [
            { n: 1, line: 'L158', pdr: 2, acerto: 1, crit: null },
            { n: 2, line: 'L160', pdr: 3, acerto: 1, crit: null },
            { n: 3, line: 'L162', pdr: 3, acerto: 2, crit: null },
            { n: 4, line: 'L164', pdr: 4, acerto: 2, crit: 19 },
        ].map((l) =>
            nivel(l.n, `${l.line};L166;L174;L176;L178`, 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('acerto', l.acerto, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'substitui',
                        condition: 'primeiro ataque realizado em cada turno (L158, L162); Forma de 2 turnos (L166)',
                    }),
                ],
                attack: { critMin: l.crit },
            })
        ),
    }),
    /* 4ª Rubi da Princesa: Especial; +1 e +2 em Bloqueio; Sangramento 1d4/1d6 por 2 turnos; retaliação 1d4/1d6 Perfurante. */
    forma({
        ordinal: 4,
        itemKey: 'cristal.4',
        name: 'Rubi da Princesa',
        nameJp: 'Shi no Kata - Purinsesu Rubi',
        sheet: `${FILE}:L185-L221`,
        maneuver: ESPECIAL,
        unresolved: [
            'L199: retaliação só com margem de Bloqueio 3 ou mais: margem de Bloqueio sem campo.',
            'L199: a retaliação usa a Reação disponível: custo de ação sem campo.',
            'L207: Afinidade com Montanhas (fragmentos alcançam atacante a até 3 m): alcance de retaliação sem campo.',
            'L213: Sangramentos da própria Respiração não acumulam dados; vale o maior e a duração correspondente: sem campo.',
            'L215: a retaliação ocorre uma vez por ativação: limite sem campo.',
            'L217: a retaliação não é novo Ataque Padrão nem recebe bônus de dano da arma: regra sem campo.',
            'L199: o Sangramento de 1d4 do N2 é herdado no N3 (o N3 não o repete): leitura de variação, a confirmar.',
            'L219: o dano não é Dano de Ferida: sem campo (regra de tipo).',
        ],
        levels: [
            { n: 1, line: 'L195', pdr: 3, bloq: 1, sang: null, retal: null },
            { n: 2, line: 'L197', pdr: 3, bloq: 1, sang: '1d4', retal: null },
            { n: 3, line: 'L199', pdr: 4, bloq: 2, sang: '1d4', retal: '1d4' },
            { n: 4, line: 'L201', pdr: 5, bloq: 2, sang: '1d6', retal: '1d6' },
        ].map((l) =>
            nivel(l.n, `${l.line};L203;L211;L213;L215;L217;L219`, l.retal ? 'reacao-bloqueio-contra-ataque' : 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [buff('bloqueio', l.bloq, { target: 'self', duration: 'turno', turns: 2, stacking: 'substitui', condition: 'enquanto a Forma estiver ativa' })],
                apply: l.sang
                    ? [status('sangramento', { dice: l.sang, duration: { turns: 2, until: '' }, condition: 'acerto', once: true })]
                    : [],
                damage: l.retal
                    ? [dmg(l.retal, { type: 'Perfurante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })]
                    : [],
                unresolved: [],
            })
        ),
    }),
    /* 5ª Ametista Enigmática: Especial; VIT CD 10 + CAR; Desequilibrado ou Desorientado; dano 1d4 a 2d4 Perfurante. */
    forma({
        ordinal: 5,
        itemKey: 'cristal.5',
        name: 'Ametista Enigmática',
        nameJp: 'Go no Kata - Nazo no Amejisuto',
        sheet: `${FILE}:L226-L265`,
        maneuver: ESPECIAL,
        unresolved: [
            'L250: o teste para aplicar Desequilibrado ou Desorientado vale uma vez por ativação: limite de teste sem campo (once "por-ativacao" no teste).',
            'L252: os dados adicionais valem uma vez por turno: limite de dano por turno sem campo.',
            'L256: a técnica não aplica Exaustão automaticamente: regra sem campo.',
            'L258: o dano adicional não aumenta os dados de Sangramento ou Envenenamento já presentes: regra sem campo.',
            'L246: Afinidade com Centros Urbanos (+1 na primeira Esquiva do turno): condição de terreno sem campo.',
            'L242: duração de 2 turnos incluindo o da ativação: sem campo.',
            'L234: o teste vale no primeiro ataque bem-sucedido da ativação (once por-ativacao); não é Ação de Ataque adicional.',
            'L236/L254: o dano adicional vale no próximo ataque bem-sucedido (escopo proximo-ataque); a limitação de uma vez por turno não tem campo.',
        ],
        levels: [
            { n: 1, line: 'L234', pdr: 3, dano: null, status: 'desequilibrado' },
            { n: 2, line: 'L236', pdr: 4, dano: '1d4', status: 'desequilibrado' },
            { n: 3, line: 'L238', pdr: 5, dano: '1d6', status: 'desorientado' },
            { n: 4, line: 'L240', pdr: 5, dano: '2d4', status: 'desorientado' },
        ].map((l) =>
            nivel(l.n, `${l.line};L250;L252;L256;L258`, l.dano ? 'dano-proximo-ataque' : 'status-no-alvo', {
                cost: { pdr: l.pdr },
                damage: l.dano ? [dmg(l.dano, { type: 'Perfurante', scope: 'proximo-ataque', when: 'acerto' })] : [],
                test: teste('VIT', { base: 10, attrs: ['CAR'] }, { who: 'alvo', onSuccess: 'nada', onFail: 'status', once: 'por-ativacao' }),
                apply: [
                    l.status === 'desequilibrado'
                        ? status('desequilibrado', { condition: 'falha-no-teste' })
                        : status('desorientado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } }),
                ],
                unresolved:
                    l.n === 3
                        ? ['L238: Desorientado no lugar de Desequilibrado, em falha de VIT: substitui o status do N1 e N2 (leitura literal, a confirmar).']
                        : [],
            })
        ),
    }),
    /* 6ª Diamante Aquarela: Completa; +1 e +2 em Esquiva e Bloqueio; Vantagem e dados no próximo turno; 5 a 8 PDR; 1 por combate. */
    forma({
        ordinal: 6,
        itemKey: 'cristal.6',
        name: 'Diamante Aquarela',
        nameJp: 'Roku no Kata - Suisai Daiyamondo',
        sheet: `${FILE}:L269-L301`,
        maneuver: COMPLETA,
        unresolved: [
            'L287: duração de 2 turnos incluindo o da ativação: sem campo.',
            'L293: o praticante permanece visível e pode ser escolhido como alvo: sem Invisibilidade nem imunidade (regra sem campo).',
            'L297: bônus defensivos não se acumulam com outras gemas: regra de exclusão sem campo.',
            'L299: os dados adicionais valem uma só vez: limite sem campo.',
        ],
        levels: [
            { n: 1, line: 'L279', pdr: 5, def: 1, dano: null },
            { n: 2, line: 'L281', pdr: 6, def: 2, dano: null },
            { n: 3, line: 'L283', pdr: 7, def: 2, dano: '1d6' },
            { n: 4, line: 'L285', pdr: 8, def: 2, dano: '2d6' },
        ].map((l) =>
            nivel(l.n, `${l.line};L289;L293;L299;L301`, l.dano ? 'dano-proximo-ataque' : 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('esquiva', l.def, { target: 'self', duration: 'turno', turns: 2, stacking: 'substitui', condition: 'enquanto a Forma estiver ativa' }),
                    buff('bloqueio', l.def, { target: 'self', duration: 'turno', turns: 2, stacking: 'substitui', condition: 'enquanto a Forma estiver ativa' }),
                    buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', condition: 'primeiro ataque do próximo turno (L289)' }),
                ],
                damage: l.dano
                    ? [dmg(l.dano, { type: 'Perfurante', scope: 'proximo-ataque', when: 'acerto' })]
                    : [],
                limits: { perCombat: 1 },
            })
        ),
    }),
    /* 7ª Câmara de Pressão: Completa; até 3 inimigos em área de 3 a 4,5 m; Perfurante + Fogo; FOR CD 10 + FDV. */
    forma({
        ordinal: 7,
        itemKey: 'cristal.7',
        name: 'Câmara de Pressão',
        nameJp: 'Shichi no Kata - Atsuroku no Ma',
        sheet: `${FILE}:L306-L352`,
        maneuver: COMPLETA,
        unresolved: [
            'L326: uma única rolagem de Acerto comparada à Defesa individual de cada alvo: tipado como acerto simples; a comparação por alvo fica em pendência.',
            'L338: região residual de 1,5 m após o N4 não tem campo de área; o 1d4 de Perfurante é tipado como dano de início de turno no N4.',
            'L344: os dados não são multiplicados pela quantidade de alvos: regra sem campo.',
            'L346: cada inimigo sofre uma aplicação do dano residual por utilização; áreas residuais não acumulam: sem campo.',
            'L352: a técnica não ignora automaticamente Reduções de Dano ou Resistências: sem campo.',
        ],
        levels: [
            gap(1, 'L316'),
            { n: 2, line: 'L318', pdr: 6, raio: 3, dano: [['2d6', 'Perfurante'], ['1d6', 'Fogo']], status: 'desequilibrado' },
            { n: 3, line: 'L320', pdr: 7, raio: 4.5, dano: [['3d6', 'Perfurante'], ['1d6', 'Fogo']], status: 'derrubado' },
            { n: 4, line: 'L322', pdr: 8, raio: 4.5, dano: [['4d6', 'Perfurante'], ['2d6', 'Fogo'], ['1d4', 'Perfurante']], status: 'derrubado', residual: true },
        ].map((l) => {
            if (l.gap) return l;
            const efeito = l.n === 2 ? 'L330' : 'L332';
            const linhas = l.residual ? `${l.line};L324;L326;L328;L332;L336;L338;L342;L346` : `${l.line};L324;L326;L328;${efeito};L342;L346`;
            return nivel(l.n, linhas, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: l.raio, length: null, maxTargets: 3, includesAllies: false, turns: null },
                damage: l.dano.map(([die, tipo]) =>
                    dmg(die, {
                        type: tipo,
                        scope: 'area',
                        when: die === '1d4' ? 'inicio-do-turno' : 'acerto',
                    })
                ),
                test: teste('FOR', CD_FDV, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status(l.status, { condition: 'falha-no-teste' })],
                limits: { perCombat: 1 },
                unresolved:
                    l.n === 2
                        ? ['L330: Desequilibrado no N2 em falha de FOR; no N3 e N4 a falha dá Derrubado (L332), e a lista de status é por nível.']
                        : l.residual
                          ? ['L338: o 1d4 residual vale uma vez por duração, para quem entra ou começa o turno na região: área de 1,5 m não tem campo.']
                          : [],
            });
        }),
    }),
    /* 8ª Cristalização Absoluta: Completa; golpe único; N3 4d10 Cortante + 1d8 Fogo + 1d6 Perfurante; N4 5d10 + 2d8 + 1d8; 9 e 10 PDR. */
    forma({
        ordinal: 8,
        itemKey: 'cristal.8',
        name: 'Cristalização Absoluta',
        nameJp: 'Hachi no Kata - Zettai Kesshō',
        sheet: `${FILE}:L357-L402`,
        maneuver: COMPLETA,
        unresolved: [
            'L373: ignora até 4 pontos de Redução de Dano Física (N4) e até 3 (N3, L371): ignorar parte da RD não tem campo no dano.',
            'L389: não ignora Resistências espirituais nem imunidades: regra sem campo.',
            'L391: a redução ignorada vale uma vez no ataque, não para cada tipo: sem campo.',
            'L393: o Dano de Fogo segue as proteções contra Fogo: regra sem campo.',
            'L395: Sangramento não acumula com outros Sangramentos do Cristal: sem campo.',
            'L397: sem Invisibilidade nem imunidade durante a execução: sem campo.',
            'L402: após a execução, −1 em Esquiva e Bloqueio até o início do próximo turno: tipado como buff nos N3 e N4.',
        ],
        levels: [
            gap(1, 'L367'),
            gap(2, 'L369'),
            { n: 3, line: 'L371', pdr: 9, dano: [['4d10', 'Cortante'], ['1d8', 'Fogo'], ['1d6', 'Perfurante']], sang: '1d4', sangTurnos: 1 },
            { n: 4, line: 'L373', pdr: 10, dano: [['5d10', 'Cortante'], ['2d8', 'Fogo'], ['1d8', 'Perfurante']], sang: '1d4', sangTurnos: 2 },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L375;L379;${l.n === 3 ? 'L381' : 'L383'};L402`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                damage: l.dano.map(([die, tipo]) => dmg(die, { type: tipo, scope: 'alvo', when: 'acerto' })),
                test: teste('VIT', CD_FDV, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('sangramento', { dice: l.sang, duration: { turns: l.sangTurnos, until: '' }, condition: 'falha-no-teste' })],
                buff: [
                    buff('esquiva', -1, { target: 'self', duration: 'turno', turns: 1, condition: 'após a execução, até o início do próximo turno (L402)' }),
                    buff('bloqueio', -1, { target: 'self', duration: 'turno', turns: 1, condition: 'após a execução, até o início do próximo turno (L402)' }),
                ],
                limits: { perCombat: 1 },
                unresolved: [],
            });
        }),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
