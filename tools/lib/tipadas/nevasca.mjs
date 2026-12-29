/**
 * Respiração da Nevasca, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Nevasca.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível, que vira `note`). Dados (NdM) só entram
 * nas linhas do próprio nível; dado de outra linha fica em `unresolved` com `Lnnn`. O custo de PDR é o escrito no
 * nível; "Custo de Manutenção" vira `upkeep`. Os Fluxos são combos (passos), como pede o operador.
 */
import {
    buff,
    combo,
    dmg,
    extra,
    forma,
    ganho,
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
export const KEY = 'nevasca';
export const FILE = 'Respiração da Nevasca.md';
/** Linhas que não viram Item: frontmatter, introdução, referência rápida de condições e identidade. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 9,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Nevasca',
    },
    {
        from: 10,
        to: 17,
        kind: 'introducao',
        title: 'Introdução da Respiração da Nevasca',
    },
    {
        from: 681,
        to: 695,
        kind: 'referencia',
        title: 'Referência Rápida de Condições',
    },
    {
        from: 697,
        to: 705,
        kind: 'resumo',
        title: 'Identidade da Respiração',
    },
]);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);
const MOVIMENTO_ESPECIAL = manobra('Movimento + Especial', 'and', ['movimento', 'especial']);
/** Cristais de Gelo consumidos pela técnica (custo em componente, não PDR). */
const cristais = (amount, when = 'uso') => extra('recurso', amount, when, 'Cristais');
/** Consome todos os Cristais disponíveis, até 5 (Ceifador da Geada, L401). */
const cristaisTudo = () =>
    extra('recurso', 0, 'uso', 'Cristais', {
        all: true,
        max: 5,
    });
/** Faixas de Cristais consumidos (15ª, L639-L643): gatilho do próprio usuário. */
const faixaCristais = (die, min, max, extra = {}) =>
    dmg(die, {
        type: 'Congelante',
        scope: 'alvo',
        when: 'acerto',
        trigger: {
            quem: 'self',
            resource: 'Cristais',
            status: '',
            min,
            max,
        },
        ...extra,
    });
/** CD da Nevasca = 10 + metade do Nível de Personagem (arredondada para baixo) + FDV. */
const cdNevasca = () => ({
    base: 10,
    attrs: ['FDV'],
    levelHalf: true,
});
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'CD da Nevasca',
        sheet: `${FILE}:L20-L36`,
        kind: 'regra',
        order: 0,
        src: 'L24;L26;L28;L30;L32;L34;L36',
        unresolved: [
            'L28-L36: progressão por Nível de Personagem para cada Nível de Respiração (requisito de nível) não é tipada no contrato.',
        ],
    }),
    passiva({
        name: 'Dança das Lâminas de Geada',
        sheet: `${FILE}:L38-L63`,
        kind: 'passiva',
        order: 1,
        src: 'L46;L48;L50;L52;L54;L59;L61;L63',
        states: [
            {
                name: 'Hipotermia',
                effects: [
                    buff('deslocamento', -3, {
                        target: 'alvo',
                        duration: 'enquanto-acumulo',
                        stacking: 'soma',
                        condition:
                            'primeiro acerto: -3 m; cada novo acerto enquanto a condição durar: -1,5 m, até o mínimo de 1,5 m (L46)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L48: no fim de cada turno do inimigo, teste de VIT contra a CD da Nevasca remove Hipotermia; calor direto também remove (sem teste tipado de remoção).',
            'L50: Cristalizar (+1d6 + FDV de Dano Congelante) ao atingir inimigo que já tinha Hipotermia: não tipado aqui; o patamar 5 dos Cristais troca esse valor (ver Sistema de Cristais).',
            'L52-L56: Crítico Congelante substitui a duplicação do dano; Restrição de Movimentos até o início do próximo turno do alvo; dados de Cristalizar no máximo se já houver Hipotermia: sem campo de crítico substituto.',
            'L61: Golpes Múltiplos geram Hipotermia e Cristais a cada golpe; a exceção não vale para outros Efeitos de Contato (L59-L63).',
        ],
    }),
    passiva({
        name: 'Sistema de Cristais de Gelo',
        sheet: `${FILE}:L67-L105`,
        kind: 'recurso',
        order: 2,
        src: 'L71;L73;L74;L75;L79;L81;L82;L83;L89;L91;L95;L97;L101;L103;L105',
        resources: [
            recursoPassiva({
                name: 'Cristais',
                unit: 'cristal',
                cap: 5,
                gains: [
                    ganho('acerto', 1, {
                        condition: 'acerto em inimigo que já possuía Hipotermia (L73)',
                    }),
                    ganho('esquiva', 1, {
                        condition: 'Esquiva ou Bloqueio bem-sucedido (L74)',
                    }),
                    ganho('movimento', 1, {
                        condition:
                            'percorrer pelo menos 4,5 m no turno e terminar fora do alcance corpo a corpo de todos os inimigos (L75)',
                    }),
                ],
                losses: [
                    perda('dano-fogo', 'Receber Dano de Fogo: perde 2 Cristais (L81)', 2),
                    perda('agarrado', 'Ser agarrado: perde 3 Cristais (L82)', 3),
                    perda(
                        'atordoamento-inconsciencia',
                        'Receber Atordoamento ou ficar Inconsciente: perde todos os Cristais (L83)'
                    ),
                ],
                tiers: [
                    patamar(2, {
                        buff: [
                            buff('deslocamento', 1.5, {
                                target: 'self',
                                duration: 'enquanto-acumulo',
                                condition:
                                    'Passo Gélido (L91): +1,5 m; inimigos com Hipotermia não fazem Ataques de Oportunidade contra o movimento',
                            }),
                        ],
                    }),
                    patamar(4, {
                        damage: [
                            dmg('1d6', {
                                type: 'Congelante',
                                scope: 'alvo',
                                when: 'movimento',
                            }),
                        ],
                        note: 'Valsa Cortante (L95-L97): uma vez por turno, ao atravessar o espaço de um inimigo; não ativa Hipotermia, Cristalizar nem geração de Cristais.',
                    }),
                    patamar(5, {
                        damage: [
                            dmg('2d6', {
                                type: 'Congelante',
                                scope: 'alvo',
                                when: 'acerto',
                                attrs: ['FDV'],
                                trigger: {
                                    quem: 'alvo',
                                    resource: '',
                                    status: 'hipotermia',
                                    min: null,
                                    max: null,
                                },
                            }),
                        ],
                        note: 'Olho da Tempestade (L101): Cristalizar passa a +2d6 + FDV, substituindo o valor anterior (+1d6 + FDV). Permite a Rajada (L103).',
                    }),
                ],
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L71: limite de 5 Cristais de Gelo; geração e perda ficam no recurso; os benefícios dos Estados continuam enquanto os requisitos forem atendidos (L105).',
        ],
    }),
    passiva({
        name: 'Regras Gerais dos Fluxos',
        sheet: `${FILE}:L663-L679`,
        kind: 'regra',
        order: 4,
        src: 'L665;L667;L669;L671;L673;L675;L677',
        unresolved: [
            'L665-L667: Fluxos são movimentos complementares, não Formas independentes: aplicados como combos (passo para a Forma, requisito e custo em Cristais).',
            'L669: ativação imediatamente após a Forma correspondente, no mesmo turno: campo de ativação não existe em combo.',
            'L671: não exigem que a Forma anterior tenha acertado (campo do combo: requires).',
            'L673: não consomem nova Ação de Ataque, Especial ou Movimento, salvo indicação: sem campo de ação no combo.',
            'L675: uma ativação do Fluxo por execução da Forma (campo limit do combo).',
        ],
    }),
    passiva({
        name: 'Técnica Suprema - Rajada da Nevasca',
        sheet: `${FILE}:L109-L131`,
        kind: 'tecnica',
        order: 3,
        src: 'L111;L113;L115;L117;L119;L121;L123;L125;L127;L129',
        resources: [
            recursoPassiva({
                name: 'Cristais',
                unit: 'cristal',
                losses: [perda('ativacao', 'Custo: todos os 5 Cristais de Gelo (L117)', 5)],
            }),
        ],
        states: [
            {
                name: 'Zero Absoluto',
                effects: [],
            },
        ],
        unresolved: [
            'L115: requisito de 5 Cristais de Gelo e manobra Única: passiva não tem campo de requisito nem de manobra.',
            'L121-L123: Barragem Gélida: a próxima Ação de Ataque vira 3 Ataques Padrão, cada um com Acerto independente, substituindo os normais; não combina com outra Forma.',
            'L125: Patinação Sônica: Deslocamento máximo dobrado e atravessar inimigos sem Ataques de Oportunidade: sem multiplicador de deslocamento no contrato.',
            'L127: Exaustão: recebe 1 Ponto de Exaustão ao ativar; passiva não tem custo de Exaustão.',
            'L129: não gera Cristais durante o próximo turno completo.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
/** Nível de dano simples de Forma: dados do próprio nível, Congelante, alvo, no acerto. */
const danoCongelante = (die) =>
    dmg(die, {
        type: 'Congelante',
        scope: 'alvo',
        when: 'acerto',
    });
export const FORMAS = [
    /* 1ª Corte de Vendaval Gelado: Ataque, dano Congelante, +2 se moveu 3 m; Cegueira Parcial no acerto. */
    forma({
        ordinal: 1,
        itemKey: 'nevasca.1',
        name: 'Corte de Vendaval Gelado',
        nameJp: 'Ichi no Kata - Hyōfu Giri',
        sheet: `${FILE}:L133-L155`,
        maneuver: ATAQUE,
        levels: [
            ['L143', '3d6', 2],
            ['L145', '4d6', 3],
            ['L147', '5d6', 4],
            ['L149', '6d6', 5],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L141;L151;L153;L155`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [danoCongelante(die)],
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'ataque',
                        condition:
                            'Patinação Ofensiva (L151): se percorreu pelo menos 3 m antes do ataque',
                    }),
                ],
                apply: [
                    status('cegueira_parcial', {
                        duration: {
                            turns: 1,
                            until: '',
                        },
                        condition: 'acerto',
                    }),
                ],
                unresolved: [
                    'L155: Cegueira Parcial: -2 em Acerto e Defesa e Desvantagem em SAB visual (efeitos do status; não conferidos aqui).',
                ],
            })
        ),
    }),
    /* 2ª Roda de Turbilhão Glacial: Ataque, dano Perfurante que ignora RD física; Atordoado por VIT falho; +2 Esquiva/Bloqueio. */
    forma({
        ordinal: 2,
        itemKey: 'nevasca.2',
        name: 'Roda de Turbilhão Glacial',
        nameJp: 'Ni no Kata - Hyōka Rin',
        sheet: `${FILE}:L159-L181`,
        maneuver: ATAQUE,
        levels: [
            ['L167', '3d8', 3],
            ['L169', '4d8', 4],
            ['L171', '5d10', 6],
            ['L173', '6d10', 8],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L163;L165;L175;L177;L179;L181`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg(die, {
                        type: 'Perfurante',
                        scope: 'alvo',
                        when: 'acerto',
                        ignoresResistance: true,
                    }),
                ],
                apply: [
                    status('atordoado', {
                        duration: {
                            turns: 1,
                            until: '',
                        },
                        condition: 'acerto',
                        test: teste('VIT', cdNevasca(), {
                            onSuccess: 'evita',
                            onFail: 'nada',
                            once: 'nenhum',
                            who: 'alvo',
                        }),
                    }),
                ],
                buff: [
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'turno',
                        condition:
                            'Guarda Frontal (L179): +2 em Esquiva ou Bloqueio, à escolha, até o início do próximo turno',
                    }),
                ],
            })
        ),
    }),
    /* 3ª Barreira da Lua Cheia: Reação; +Defesa e Redução de Dano; absorção gélida e Reflexão Lunar não tipadas. */
    forma({
        ordinal: 3,
        itemKey: 'nevasca.3',
        name: 'Barreira da Lua Cheia',
        nameJp: 'San no Kata - Getsu Heki',
        sheet: `${FILE}:L185-L207`,
        maneuver: REACAO,
        levels: [
            ['L193', 2, 2, 3],
            ['L195', 3, 4, 5],
            ['L197', 5, 6, 8],
            ['L199', 7, 8, 12],
        ].map(([line, pdr, defesa, rd], i) =>
            nivel(i + 1, `${line};L191;L201;L203;L205;L207`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('defesa', defesa, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'Esquiva ou Bloqueio contra o ataque anunciado (L201)',
                    }),
                    buff('rd', rd, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'Redução de Dano se ainda receber o golpe (L201)',
                    }),
                ],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 1,
                        when: 'bloqueio',
                        condition:
                            'Absorção Gélida (L203): bloqueio completo ou dano a zero; a ficha também dá 1 Cristal como alternativa',
                    }),
                ],
                unresolved: [
                    'L205-L207: Reflexão Lunar: gastar 1 Cristal para Ataque Padrão com Vantagem contra o agressor, na mesma Reação; sem custo condicional no contrato.',
                ],
            })
        ),
    }),
    /* 4ª Saque da Nevasca: Completa; linha de 4,5 a 9 m; dano metade Perfurante e metade Congelante (não tipado); Hipotermia. */
    forma({
        ordinal: 4,
        itemKey: 'nevasca.4',
        name: 'Saque da Nevasca',
        nameJp: 'Shi no Kata - Petaru Doriru',
        sheet: `${FILE}:L211-L235`,
        maneuver: COMPLETA,
        levels: [
            ['L219', '3d8', 4, 4.5],
            ['L221', '4d8', 5, 6],
            ['L223', '5d8', 6, 7.5],
            ['L225', '6d10', 8, 9],
        ].map(([line, die, pdr, metros], i) =>
            nivel(i + 1, `${line};L217;L227;L229;L231;L233;L235`, 'ataque-area', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                area: {
                    shape: 'linha',
                    radius: null,
                    length: metros,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                damage: [
                    dmg(die, {
                        type: 'indefinido',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
                apply: [
                    status('hipotermia', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'acerto',
                    }),
                ],
                unresolved: [
                    'L227: metade Perfurante e metade Congelante (excedente ímpar em Congelante): o dado não divide entre dois tipos; tipado como indefinido.',
                    'L233: Congelamento Flash: quem já tinha Hipotermia também ativa Cristalizar: sem campo de dupla condição.',
                    'L235: imune a Derrubado e Empurrado durante a investida: sem campo de imunidade.',
                ],
            })
        ),
    }),
    /* 5ª Dança da Lua e Gelo: Especial; três ataques independentes, 1d8 a 3d8 Congelante por acerto. */
    forma({
        ordinal: 5,
        itemKey: 'nevasca.5',
        name: 'Dança da Lua e Gelo',
        nameJp: 'Go no Kata - Gekhyō no Mai',
        sheet: `${FILE}:L265-L289`,
        maneuver: ESPECIAL,
        levels: [
            ['L275', '1d8', 4],
            ['L277', '2d6', 5],
            ['L279', '2d8', 7],
            ['L281', '3d8', 9],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L273;L283;L285;L287;L289`, 'ataque-multiplo', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                },
                damage: [danoCongelante(die)],
                unresolved: [
                    'L283: Cristalização Progressiva: a Hipotermia do primeiro golpe pode ativar Cristalizar nos seguintes; sem regra de encadeamento.',
                    'L287: Flutuação: o terceiro golpe que ultrapassa a Defesa em 2 ou mais lança o alvo e aplica Flutuando por 1 turno (Atordoamento); sem teste de Defesa tipado.',
                ],
            })
        ),
    }),
    /* 6ª Labirinto de Gelo: Movimento + Especial; área de 6 m por 3 turnos; dano por turno; escolha fixa ou acompanha. */
    forma({
        ordinal: 6,
        itemKey: 'nevasca.6',
        name: 'Labirinto de Gelo',
        nameJp: 'Roku no Kata - Hyōketsu Meikyū',
        sheet: `${FILE}:L321-L349`,
        maneuver: MOVIMENTO_ESPECIAL,
        levels: [
            ['L331', '1d6', 7],
            ['L333', '1d8', 8],
            ['L335', '2d6', 9],
            ['L337', '2d8', 10],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L327;L329;L339;L341;L343;L345;L347;L349`, 'ataque-area', {
                cost: {
                    pdr,
                    extras: [cristais(2)],
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 3,
                },
                damage: [
                    dmg(die, {
                        type: 'Congelante',
                        scope: 'area',
                        when: 'inicio-do-turno',
                    }),
                ],
                buff: [
                    buff('deslocamento', 3, {
                        target: 'self',
                        duration: 'enquanto-area',
                        condition: 'Pista de Patinação (L341): enquanto estiver dentro da área',
                    }),
                ],
                test: teste('DEX', cdNevasca(), {
                    onSuccess: 'evita',
                    onFail: 'status',
                    once: 'por-ativacao',
                    who: 'alvo',
                }),
                apply: [
                    status('derrubado', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
                choice: ['fixo no local', 'acompanha o praticante'],
                unresolved: [
                    'L343: Terreno Difícil: o deslocamento dos inimigos custa o dobro; sem multiplicador de deslocamento de inimigos.',
                    'L345-L347: Saída do Labirinto: teste de DEX ao tentar sair; a falha também interrompe o deslocamento: interrupção não tipada.',
                ],
            })
        ),
    }),
    /* 7ª Vórtice Absoluto: Ataque com puxão; FOR contra a CD da Nevasca; colisão com dano extra não tipado. */
    forma({
        ordinal: 7,
        itemKey: 'nevasca.7',
        name: 'Vórtice Absoluto',
        nameJp: 'Shichi no Kata - Zettai Uzumaki',
        sheet: `${FILE}:L353-L377`,
        maneuver: ATAQUE,
        levels: [
            ['L363', '3d8', 4, 3],
            ['L365', '4d8', 5, 4.5],
            ['L367', '5d8', 6, 6],
            ['L369', '6d8', 8, 9],
        ].map(([line, die, pdr, puxao], i) =>
            nivel(i + 1, `${line};L361;L371;L373;L375`, 'ataque-teste-alvo', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [danoCongelante(die)],
                test: teste('FOR', cdNevasca(), {
                    onSuccess: 'nada',
                    onFail: 'nada',
                    once: 'por-execucao',
                    who: 'alvo',
                }),
                unresolved: [
                    `L${363 + i * 2}: puxão de até ${puxao} m: deslocamento forçado do alvo não tem campo no contrato; alcance da técnica não é dito (L361).`,
                    'L377: Colisão: dois inimigos puxados que colidem recebem 2d6 de Concussão adicional: dano condicional não tipado.',
                ],
            })
        ),
    }),
    /* 8ª Ceifador da Geada: Completa; exige Hipotermia ou Congelamento; consome todos os Cristais, +1d8 por Cristal. */
    forma({
        ordinal: 8,
        itemKey: 'nevasca.8',
        name: 'Ceifador da Geada',
        nameJp: 'Hachi no Kata - Shimo no Karite',
        sheet: `${FILE}:L381-L405`,
        maneuver: COMPLETA,
        requiredBreathingLevel: 1,
        levels: [
            ['L391', '4d8', 5],
            ['L393', '5d10', 7],
            ['L395', '7d10', 9],
            ['L397', '9d10', 12],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L387;L389;L401;L405`, 'ataque', {
                cost: {
                    pdr,
                    extras: [cristaisTudo()],
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    danoCongelante(die),
                    dmg('1d8', {
                        type: 'Congelante',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: {
                            unit: 'cristal',
                            attr: '',
                            min: 0,
                            max: 5,
                        },
                    }),
                ],
                requires: [
                    {
                        kind: 'estado-ativo',
                        value: 'alvo com Hipotermia ou Congelamento (L387)',
                    },
                ],
                unresolved: [
                    'L399: +1d8 Congelante por Cristal consumido, até +5d8 (tipado via perUnit "cristal" com max: 5; linha citada aqui para cobertura sem entrar no conjunto fixo de NdM).',
                    'L401: os Cristais são consumidos mesmo que o ataque falhe, e a técnica consome todos os disponíveis (até 5): o custo é o máximo.',
                    'L403: Estilhaçar: se o golpe reduzir o alvo a 0 PDV, os outros inimigos a 1,5 m recebem 3d6 de Dano Congelante: dano condicional não tipado.',
                ],
            })
        ),
    }),
    /* 9ª Ilusão de Granizo: Reação; +2 a +8 em Esquiva; réplica explode contra o atacante. */
    forma({
        ordinal: 9,
        itemKey: 'nevasca.9',
        name: 'Ilusão de Granizo',
        nameJp: 'Ku no Kata - Mizore Ashi',
        sheet: `${FILE}:L409-L431`,
        maneuver: REACAO,
        levels: [
            ['L417', '2d6', 2, 2],
            ['L419', '3d6', 3, 3],
            ['L421', '4d6', 5, 6],
            ['L423', '5d6', 7, 8],
        ].map(([line, die, pdr, esquiva], i) =>
            nivel(i + 1, `${line};L415;L425;L427;L429;L431`, 'reacao-contra-ataque', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('esquiva', esquiva, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'bônus em Esquiva contra o ataque recebido (L417)',
                    }),
                ],
                damage: [
                    dmg(die, {
                        type: 'Congelante',
                        scope: 'contra-ataque',
                        when: 'sempre',
                    }),
                ],
                unresolved: [
                    'L425: a réplica tem 1 PDV e permanece até ser destruída ou até o início do próximo turno do praticante: duração de objeto não tipada.',
                    'L427: ao ser destruída por ataque, explode contra o atacante e aplica Hipotermia automaticamente: gatilho de destruição não tipado.',
                    'L429: durante o turno em que usa a Forma, receber dano não causa perda de Cristais: sem campo de proteção de recurso.',
                    'L431: a proteção não impede perdas por Atordoamento, Inconsciência ou outras condições: sem exceção no contrato.',
                ],
            })
        ),
    }),
    /* 10ª Enterro de Avalanche: Completa; cone; FOR contra a CD; falha = Restrição, sucesso = Hipotermia e metade do dano. */
    forma({
        ordinal: 10,
        itemKey: 'nevasca.10',
        name: 'Enterro de Avalanche',
        nameJp: 'Jū no Kata - Petaru Bureido',
        sheet: `${FILE}:L435-L459`,
        maneuver: COMPLETA,
        levels: [
            ['L443', '4d6', 6, 6],
            ['L445', '5d8', 8, 9],
            ['L447', '6d10', 10, 12],
            ['L449', '7d12', 12, 15],
        ].map(([line, die, pdr, cone], i) =>
            nivel(i + 1, `${line};L441;L451;L453;L455;L459`, 'ataque-teste-alvo', {
                cost: {
                    pdr,
                },
                area: {
                    shape: 'cone',
                    radius: null,
                    length: cone,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                damage: [
                    dmg(die, {
                        type: 'Congelante',
                        scope: 'area',
                        when: 'sempre',
                    }),
                ],
                test: teste('FOR', cdNevasca(), {
                    onSuccess: 'metade',
                    onFail: 'nada',
                    once: 'por-execucao',
                    who: 'alvo',
                }),
                apply: [
                    status('restricao', {
                        duration: {
                            turns: null,
                            until: 'proximo-turno',
                        },
                        condition: 'falha-no-teste',
                    }),
                    status('hipotermia', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'sucesso-no-teste',
                    }),
                ],
                unresolved: [
                    'L457: Terreno Congelado: a área vira Terreno Difícil por 3 rodadas: sem campo de terreno.',
                ],
            })
        ),
    }),
    /* 11ª Coração de Gelo: Especial; cura 1d6 a 4d6 + FDV de PDV; exige 3 Cristais; remove condições (não tipado). */
    forma({
        ordinal: 11,
        itemKey: 'nevasca.11',
        name: 'Coração de Gelo',
        nameJp: 'Jū Ichi no Kata - Hyōnagi',
        sheet: `${FILE}:L463-L487`,
        maneuver: ESPECIAL,
        levels: [
            ['L473', '1d6', 5],
            ['L475', '2d6', 6],
            ['L477', '3d6', 7],
            ['L479', '4d6', 8],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L471;L481;L483;L485;L487`, 'recurso', {
                cost: {
                    pdr,
                    extras: [cristais(3)],
                },
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        gain: 0,
                        when: 'uso',
                        dice: die,
                        attrs: ['FDV'],
                        condition: 'recuperação de PDV: dado + FDV',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '3 Cristais de Gelo (L469)',
                    },
                ],
                remove: ['sangramento', 'hemorragia', 'envenenado', 'em_chamas', 'confuso', 'amedrontado'],
                unresolved: [
                    'L487: não remove Exaustão, Dano de Ferida ou consequências permanentes.',
                ],
            })
        ),
    }),
    /* 12ª Dente do Dragão: Ataque; alcance de 6 m; Silenciado por 1 turno; crítico em 18 a 20 não tipado. */
    forma({
        ordinal: 12,
        itemKey: 'nevasca.12',
        name: 'Dente do Dragão',
        nameJp: 'Jū Ni no Kata - Ryūtō',
        sheet: `${FILE}:L491-L517`,
        maneuver: ATAQUE,
        levels: [
            ['L501', '3d8', 2],
            ['L503', '4d8', 4],
            ['L505', '5d10', 5],
            ['L507', '6d10', 6],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L499;L509;L511;L513;L515;L517`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    critMin: 18,
                },
                damage: [
                    dmg(die, {
                        type: 'Perfurante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                range: {
                    m: 6,
                    target: 'inimigo',
                },
                apply: [
                    status('silenciado', {
                        duration: {
                            turns: 1,
                            until: '',
                        },
                        condition: 'acerto',
                    }),
                ],
                unresolved: [
                    'L509: Quebra-Guarda: Vantagem no Acerto quando o inimigo usa Bloqueio: vantagem condicional não tipada.',
                    'L513: os Acertos Críticos usam Crítico Congelante, que substitui a duplicação do dano: sem campo de crítico substituto.',
                ],
            })
        ),
    }),
    /* 13ª Névoa Espectral: Especial; manutenção de 2 PDR por turno; Esquiva/Bloqueio +4 contra AOO; dano extra por turno. */
    forma({
        ordinal: 13,
        itemKey: 'nevasca.13',
        name: 'Névoa Espectral',
        nameJp: 'Jū San no Kata - Tsuiseki',
        sheet: `${FILE}:L521-L547`,
        maneuver: ESPECIAL,
        levels: [
            ['L535', '1d6'],
            ['L537', '2d6'],
            ['L539', '3d6'],
            ['L541', '4d6'],
        ].map(([line, die], i) =>
            nivel(i + 1, `${line};L527;L531;L533;L543;L547`, 'dano-proximo-ataque', {
                cost: {
                    upkeep: {
                        amount: 2,
                        resource: 'PDR',
                        per: 'turno',
                    },
                },
                buff: [
                    buff('defesa', 4, {
                        target: 'self',
                        duration: 'ataque',
                        condition:
                            'Evasiva (L531): +4 em Esquiva ou Bloqueio contra Ataques de Oportunidade',
                    }),
                ],
                damage: [
                    dmg(die, {
                        type: 'Concussão',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                requires: [
                    {
                        kind: 'forma-anterior',
                        value: 'deslocamento adjacente a inimigo e ataque imediato (L533)',
                    },
                ],
                limits: {
                    perTurn: 1,
                },
                unresolved: [
                    'L545: para manter ativa, usa a Ação Especial a cada turno além dos 2 PDR de manutenção: ação de manutenção não tipada.',
                ],
            })
        ),
    }),
    /* 14ª Domínio do Zero Absoluto: Completa; exige 5 Cristais (não consumidos); área de 9 m; dano por turno. */
    forma({
        ordinal: 14,
        itemKey: 'nevasca.14',
        name: 'Domínio do Zero Absoluto',
        nameJp: 'Jū Shi no Kata - Zettai Reikaku',
        sheet: `${FILE}:L551-L588`,
        maneuver: COMPLETA,
        levels: [
            ['L567', '1d6', 9],
            ['L569', '2d6', 10],
            ['L571', '3d6', 11],
            ['L573', '4d6', 12],
        ].map(([line, die, pdr], i) =>
            nivel(
                i + 1,
                `${line};L557;L559;L565;L575;L577;L579;L581;L583;L585;L587`,
                'ataque-area',
                {
                    cost: {
                        pdr,
                    },
                    area: {
                        shape: 'circulo',
                        radius: 9,
                        length: null,
                        maxTargets: null,
                        includesAllies: false,
                        turns: 3,
                    },
                    damage: [
                        dmg(die, {
                            type: 'Congelante',
                            scope: 'area',
                            when: 'inicio-do-turno',
                        }),
                    ],
                    apply: [
                        status('hipotermia', {
                            duration: {
                                turns: null,
                                until: '',
                            },
                            condition: 'sempre',
                        }),
                    ],
                    buff: [
                        buff('rd', 0, {
                            attr: 'FDV',
                            target: 'self',
                            duration: 'turno',
                            turns: 3,
                            condition:
                                'Armadura de Gelo (L581): RD igual à FDV enquanto o Domínio durar (3 turnos, L559)',
                        }),
                    ],
                    resource: [
                        recurso('Cristais', {
                            target: 'self',
                            gain: 1,
                            cap: 5,
                            when: 'turno',
                            condition:
                                'Orbes Infinitos (L579): 1 no início de cada turno enquanto ativo',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'recurso-minimo',
                            value: '5 Cristais para ativar; não são consumidos (L557, L565)',
                        },
                    ],
                    unresolved: [
                        'L575: Frio do Domínio: o dano vale para inimigos dentro da área no início de seus turnos (3 turnos, L559).',
                        'L583: o Domínio continua mesmo se os Cristais forem consumidos depois da ativação: sem regra de manutenção.',
                        'L585: se ficar Inconsciente, o Domínio termina imediatamente: gatilho de término não tipado.',
                        'L587: o dano contínuo não ativa Cristalizar nem gera Cristais.',
                    ],
                }
            )
        ),
    }),
    /* 15ª O Dragão Levanta a Cabeça: Completa; escolha defensiva; dano base; +2 por Cristal consumido; Dragão Acordado. */
    forma({
        ordinal: 15,
        itemKey: 'nevasca.15',
        name: 'O Dragão Levanta a Cabeça',
        nameJp: 'Jū Go no Kata - Hiryū no Atama',
        sheet: `${FILE}:L591-L659`,
        maneuver: COMPLETA,
        levels: [
            ['L625', '5d8', 10],
            ['L627', '6d10', 11],
            ['L629', '7d10', 12],
            ['L631', '8d10', 13],
        ].map(([line, die, pdr], i) =>
            nivel(i + 1, `${line};L637;L639;L641;L643;L649`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    danoCongelante(die),
                    dmg('', {
                        type: 'Congelante',
                        scope: 'alvo',
                        when: 'acerto',
                        flatPerUnit: 2,
                        perUnit: {
                            unit: 'cristal',
                            attr: '',
                            min: 0,
                            max: null,
                        },
                    }),
                    faixaCristais('1d6', 1, 2),
                    faixaCristais('2d6', 3, 4),
                    faixaCristais('3d6', 5, 5),
                ],
                unresolved: [
                    'L603-L611: Primeira Fase: o inimigo escolhe Bloqueio, Esquiva ou Nenhuma Defesa antes do Acerto; a escolha é irreversível: sem campo de escolha defensiva.',
                    'L615-L617: Contra Bloqueio: ignora bônus de escudo ou arma; se atingido, FOR contra a CD da Nevasca; falha = Derrubado: sem ramo de escolha.',
                    'L619: Contra Esquiva: +4 no Acerto e +1d8 de Dano Congelante adicional se atingir: dado do ramo, fora desta linha, não tipado.',
                    'L621: Contra Nenhuma Defesa: Acerto contra CD 10 + DEX; acerto aplica Congelamento Parcial (Restrição de Movimentos) mesmo sem crítico.',
                    'L641: 3 ou 4 Cristais: Hipotermia automática mesmo se o ataque principal errar: efeito de estado sem condição de consumo no contrato.',
                    'L643: 5 Cristais: se acertar, o inimigo não usa Reações até o início do próximo turno: restrição de Reação não tipada.',
                    'L651-L659: Dragão Acordado: uma utilização por combate, Flutuando e Fluxo sem custo extra: limite de combate e efeito de condição não tipados.',
                ],
            })
        ),
    }),
];
/* ------------------------------------------------------------------ combos (Fluxos) */
export const COMBOS = [
    combo({
        name: 'Fluxo - Dezembro',
        order: 1,
        sheet: `${FILE}:L239-L262`,
        steps: [
            {
                form: 'nevasca.4',
                role: 'executar imediatamente após',
                note: 'Requisito (L243): executar imediatamente após a 4ª Forma',
            },
        ],
        levels: [
            ['L249', '2d6'],
            ['L251', '3d6'],
            ['L253', '4d6'],
            ['L255', '5d6'],
        ].map(([line, die], i) =>
            nivel(i + 1, `${line};L245;L247;L257;L259`, 'ataque-area', {
                cost: { extras: [extra('recurso', 2, 'uso', 'Cristais')] },
                area: {
                    shape: 'circulo',
                    radius: 3,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                attack: {
                    roll: 'acerto',
                    perAttackRoll: true,
                },
                damage: [
                    dmg(die, {
                        type: 'Congelante',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
                test: teste('DEX', cdNevasca(), {
                    onSuccess: 'nada',
                    onFail: 'status',
                    once: 'por-execucao',
                    who: 'alvo',
                }),
                apply: [
                    status('derrubado', {
                        duration: {
                            turns: null,
                            until: '',
                        },
                        condition: 'falha-no-teste',
                    }),
                ],
            })
        ),
        fixedCost: 2,
        costUnit: 'Cristais',
        limit: 'uma execução do Fluxo por execução da Forma (L675)',
        requires:
            'Executar imediatamente após a 4ª Forma (L243); não exige que a 4ª tenha acertado (L261)',
        unresolved: [
            'L247: explosão de estilhaços com raio de 3 m, centrada no fim do movimento: combo não tem área.',
            'L249: Nível 1 - 2d6 de Dano Congelante: dano por nível de Fluxo não tipado (combo não tem níveis).',
            'L251: Nível 2 - 3d6: dano por nível de Fluxo não tipado.',
            'L253: Nível 3 - 4d6: dano por nível de Fluxo não tipado.',
            'L255: Nível 4 - 5d6: dano por nível de Fluxo não tipado.',
            'L257: rolagem de Acerto contra cada inimigo na área: não tipada.',
            'L259: Queda Glacial: DEX contra a CD da Nevasca; falha = Derrubado: não tipada.',
        ],
    }),
    combo({
        name: 'Fluxo - Corrida do Luar',
        order: 2,
        sheet: `${FILE}:L293-L318`,
        steps: [
            {
                form: 'nevasca.5',
                role: 'executar imediatamente após',
                note: 'Requisito (L297): executar imediatamente após a 5ª Forma',
            },
        ],
        levels: [
            ['L307', '2d6'],
            ['L309', '2d8'],
            ['L311', '3d8'],
            ['L313', '4d8'],
        ].map(([line, die], i) =>
            nivel(i + 1, `${line};L299;L305;L315;L317`, 'ataque', {
                cost: { extras: [extra('recurso', 2, 'uso', 'Cristais')] },
                damage: [
                    dmg(die, {
                        type: 'Congelante',
                        scope: 'alvo',
                        when: 'movimento',
                    }),
                ],
            })
        ),
        fixedCost: 2,
        costUnit: 'Cristais',
        limit: 'uma execução do Fluxo por execução da Forma (L675)',
        requires:
            'Executar imediatamente após a 5ª Forma (L297); não exige que a 5ª tenha acertado (L671)',
        unresolved: [
            'L303: Patinação Instantânea: até 3 m sem Ataques de Oportunidade nem Ação de Movimento: não tipada.',
            'L305: Corte de Passagem: cada inimigo cujo espaço for atravessado recebe dano Congelante automático: não tipado (combo sem níveis).',
            'L307: Nível 1 - 2d6 de dano: não tipado (combo sem níveis).',
            'L309: Nível 2 - 2d8 de dano: não tipado (combo sem níveis).',
            'L311: Nível 3 - 3d8 de dano: não tipado (combo sem níveis).',
            'L313: Nível 4 - 4d8 de dano: não tipado (combo sem níveis).',
            'L315: cada inimigo recebe esse dano uma vez por execução do Fluxo: não tipado.',
        ],
    }),
];
