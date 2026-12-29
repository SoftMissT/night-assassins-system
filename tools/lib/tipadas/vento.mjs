/**
 * Respiração do Vento, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Vento.md.
 * Cada nível traz `src` (linhas da ficha de onde saiu; "L142;L165" = mais de uma linha). Valores que a ficha não
 * diz não são inventados: ficam em `unresolved` com a linha. Conflitos de fonte ficam em `uncertain`.
 *
 * Fonte: arquivo `Respiração do Vento.md`, linhas citadas. Custos por nível = a última menção de PDR do nível.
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
    recurso,
    status,
    teste,
    combo,
} from './base.mjs';
export const KEY = 'vento';
/** Linhas que não viram Item: frontmatter, introdução (lore) e rodapé de revisão. Declaradas, não silenciadas. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da ficha',
    },
    {
        from: 12,
        to: 26,
        kind: 'introducao',
        title: 'Introdução da Respiração do Vento',
    },
    {
        from: 602,
        to: 604,
        kind: 'notas',
        title: 'Rodapé de revisão da Respiração do Vento',
    },
]);
export const FILE = 'Respiração do Vento.md';
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const UNICA = manobra('Única', 'one', ['única']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA_ATAQUE = manobra('Única + Ataque', 'and', ['única', 'ataque']);
const COMPLETA_ESPECIAL = manobra('Completa, com preparação por Ação Especial', 'and', [
    'completa',
    'especial',
]);
const ATAQUE_OU_REACAO = manobra('Ataque ou Reação', 'or', ['ataque', 'reação']);
const UNICA_OU_REACAO = manobra('Única ou Reação', 'or', ['única', 'reação']);
/** Sangramento de Forma do Vento: dado por turno por nível, 2 turnos, soma por Forma (Regras Gerais L548-L552). */
const sangramento = (dice, src, o = {}) =>
    status('sangramento', {
        dice,
        perTurn: true,
        duration: {
            turns: 2,
            until: '',
        },
        stacking: 'soma-por-forma',
        condition: 'acerto',
        ...o,
    });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Sangue Especial',
        sheet: 'L28-L46;L580-L586',
        nameJp: 'Tokubetsuna Chi',
        kind: 'passiva',
        order: 1,
        src: 'L28;L36;L40',
        resources: [
            {
                name: 'Cicatriz',
                unit: 'cicatriz',
                cap: null,
                gains: [
                    {
                        when: 'descanso-longo',
                        amount: 1,
                        per: 30,
                        damageTypes: ['Cortante', 'Perfurante'],
                        condition:
                            'a cada 30 de dano Cortante ou Perfurante efetivamente sofrido na última batalha; sem limite',
                        bonusIfSwitch: 0,
                        faixa: null,
                    },
                ],
                losses: [],
                spends: [],
                tiers: [],
                recover: null,
                clearsAt: '',
            },
            {
                name: 'VIT (Resistência Vital)',
                unit: 'VIT',
                cap: 4,
                gains: [
                    {
                        when: 'descanso-longo',
                        amount: 1,
                        per: 25,
                        damageTypes: [],
                        condition:
                            'a cada 25 de dano por Sangramento ou Infecção; bônus em testes de VIT, limite +4; persiste entre combates',
                        bonusIfSwitch: 0,
                        faixa: null,
                    },
                ],
                losses: [],
                spends: [],
                tiers: [],
                recover: null,
                clearsAt: '',
            },
        ],
    }),
    passiva({
        name: 'Corrente do Vendaval',
        sheet: 'L48-L94;L556-L570',
        nameJp: 'Kaze no Rensa',
        kind: 'passiva',
        order: 2,
        src: 'L48;L58;L66;L68;L76;L78;L82;L86;L88;L94',
        uncertain: [
            'L92 vs L570: alternar de estado (Furacão) é "exige uma ação especial" em L92 e "sem custo de ação ou PDR" em L570. Fonte em conflito; custo da alternância não tipado. L92 também termina cortado (frase incompleta).',
        ],
        resources: [
            {
                name: 'Pontos de Corrente',
                unit: 'ponto-corrente',
                cap: null,
                gains: [
                    {
                        when: 'acerto',
                        amount: 1,
                        per: null,
                        damageTypes: [],
                        condition:
                            'acerta pelo menos um inimigo com Forma ofensiva; bônus de troca de Forma +1 se a nova execução também for bem-sucedida',
                        bonusIfSwitch: 1,
                        faixa: null,
                    },
                    {
                        when: 'bloqueio',
                        amount: 1,
                        per: null,
                        damageTypes: [],
                        condition: 'Bloqueio bem-sucedido com Forma defensiva',
                        bonusIfSwitch: 1,
                        faixa: null,
                    },
                    {
                        when: 'contra-ataque',
                        amount: 1,
                        per: null,
                        damageTypes: [],
                        condition: 'acerta um contra-ataque de uma Forma',
                        bonusIfSwitch: 1,
                        faixa: null,
                    },
                ],
                losses: [
                    {
                        when: 'rodada',
                        amount: null,
                        condition:
                            'rodada inteira sem acertar, bloquear ou contra-atacar com Forma do Vento; some ao fim do combate',
                    },
                ],
                spends: [
                    {
                        stat: 'acerto',
                        value: 2,
                        dice: '',
                        rate: 1,
                        condition:
                            'Furacão Controlado: por Ponto consumido, declarado antes da rolagem',
                    },
                    {
                        stat: 'bloqueio',
                        value: 2,
                        dice: '',
                        rate: 1,
                        condition:
                            'Furacão Controlado: por Ponto consumido, declarado antes da rolagem',
                    },
                    {
                        stat: 'esquiva',
                        value: 2,
                        dice: '',
                        rate: 1,
                        condition:
                            'Furacão Controlado: por Ponto consumido, declarado antes da rolagem',
                    },
                    {
                        stat: 'dano-arma',
                        value: 0,
                        dice: '2d6',
                        rate: 1,
                        condition:
                            'Furacão Descontrolado: por Ponto consumido, dano Cortante na execução ofensiva',
                    },
                ],
                tiers: [
                    {
                        at: 0,
                        buff: [],
                        damage: [
                            dmg('1d6', {
                                scope: 'contra-ataque',
                                when: 'bloqueio-sucesso',
                                perUnit: {
                                    unit: 'ponto-corrente',
                                    attr: '',
                                    min: 0,
                                    max: null,
                                },
                            }),
                        ],
                        apply: [],
                        note: 'Furacão Controlado: +1d6 Cortante por Ponto consumido no Bloqueio da 3ª Forma, se o Bloqueio for bem-sucedido.',
                    },
                    {
                        at: 0,
                        buff: [],
                        damage: [
                            dmg('2d6', {
                                scope: 'alvo',
                                perUnit: {
                                    unit: 'ponto-corrente',
                                    attr: '',
                                    min: 0,
                                    max: null,
                                },
                            }),
                        ],
                        apply: [],
                        note: 'Furacão Descontrolado: +2d6 Cortante por Ponto consumido na execução ofensiva; distribuído entre golpes bem-sucedidos.',
                    },
                ],
                recover: null,
                clearsAt: 'combate',
            },
        ],
        states: [
            {
                name: 'Furacão Controlado',
                effects: [
                    buff('acerto', 2, {
                        duration: 'execucao',
                        condition: 'por Ponto consumido (declarado antes da rolagem)',
                    }),
                    buff('bloqueio', 2, {
                        duration: 'execucao',
                        condition: 'por Ponto consumido (declarado antes da rolagem)',
                    }),
                    buff('esquiva', 2, {
                        duration: 'execucao',
                        condition: 'por Ponto consumido (declarado antes da rolagem)',
                    }),
                ],
            },
            {
                name: 'Furacão Descontrolado',
                effects: [
                    buff('bloqueio', -2, {
                        duration: 'turno',
                        condition: 'enquanto estiver no estado',
                    }),
                    buff('esquiva', -2, {
                        duration: 'turno',
                        condition: 'enquanto estiver no estado',
                    }),
                ],
            },
        ],
    }),
    passiva({
        name: 'Fôlego da Tempestade',
        sheet: 'L96-L120;L572-L578',
        nameJp: '',
        kind: 'passiva',
        order: 3,
        src: 'L96;L100;L106;L110;L112;L114;L116;L118;L120',
        resources: [
            {
                name: 'Dano Suportado',
                unit: 'PDV',
                cap: null,
                gains: [
                    {
                        when: 'dano-sofrido',
                        amount: 1,
                        per: null,
                        damageTypes: [],
                        condition:
                            'PDV perdido por inimigo ou efeito hostil; não conta Sangramento no turno do inimigo, custo voluntário, autolesão nem dano de aliado',
                        bonusIfSwitch: 0,
                        faixa: null,
                    },
                ],
                losses: [
                    {
                        when: 'combate',
                        amount: null,
                        condition: 'reserva desaparece ao término do combate',
                    },
                ],
                spends: [],
                tiers: [],
                recover: {
                    fraction: 0.5,
                    of: 'menor-entre-reserva-e-dano-direto',
                    perRound: 1,
                    rounding: 'baixo',
                },
                clearsAt: 'combate',
            },
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Estilo: duas variações, cada uma um Item. */
    forma({
        ordinal: 1,
        itemKey: 'vento.1.1',
        groupKey: 'vento.1',
        variantLabel: '1ª Variação - Redemoinho Escalável',
        name: 'Redemoinho de Poeira',
        nameJp: 'Jin Senpū Sogi',
        sheet: `${FILE}:L122-L149;L161-L172;L542-L554`,
        maneuver: ATAQUE,
        levels: [1, 2, 3, 4].map((n) => {
            const die = n === 4 ? '2d6' : n === 1 ? '1d6' : n === 2 || n === 3 ? '1d6' : '1d6';
            const src = `L${141 + n};L134;L136;L140;L147;L${165 + n - 1}`;
            return nivel(n, src, 'ataque', {
                cost: {
                    pdrVariable: {
                        min: 1,
                        maxAttr: 'DEX',
                        maxMult: 2,
                        max: null,
                    },
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                damage: [
                    dmg(die, {
                        perUnit: {
                            unit: 'pdr-investido',
                            attr: '',
                            min: 0,
                            max: null,
                        },
                        weapon: {
                            mode: 'soma',
                            multiplier: 1,
                            attrsBefore: [],
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                requires: [
                    {
                        kind: 'distancia-minima',
                        value: '5 m',
                    },
                ],
                apply: [
                    sangramento(['1d4', '1d6', '2d6', '3d6'][n - 1], `L${165 + n - 1}`, {
                        condition: 'dano-ao-pdv',
                        stacking: 'renova',
                    }),
                ],
                unresolved:
                    n === 1
                        ? [
                              'L147: custo variável (mínimo 1, máximo 2 × DEX): PDR nulo de propósito.',
                          ]
                        : [],
            });
        }),
    }),
    forma({
        ordinal: 1,
        itemKey: 'vento.1.2',
        groupKey: 'vento.1',
        variantLabel: '2ª Variação - Ciclone Penetrante',
        name: 'Redemoinho de Poeira',
        nameJp: 'Jin Senpū Sogi',
        sheet: `${FILE}:L151-L172`,
        maneuver: ATAQUE,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, `L151;L153;L155;L158;L159;L${165 + n - 1}`, 'ataque-area', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'esquiva',
                },
                damage: [
                    dmg('5d6', {
                        scope: 'area',
                        when: 'falha-no-teste',
                        perTarget: true,
                    }),
                ],
                test: teste(
                    'ESQUIVA',
                    {
                        fromRoll: 'acerto',
                    },
                    {
                        onSuccess: 'metade',
                        onFail: 'dano',
                        once: 'por-execucao',
                        who: 'alvo',
                    }
                ),
                area: {
                    shape: 'circulo',
                    radius: 1,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                apply: [
                    sangramento(['1d4', '1d6', '2d6', '3d6'][n - 1], `L${165 + n - 1}`, {
                        condition: 'dano-ao-pdv',
                        stacking: 'renova',
                    }),
                ],
                unresolved: [
                    'L153: a área de 2 m de diâmetro percorre a trajetória do ciclone; tipado como círculo de raio 1 m (incerto).',
                ],
            })
        ),
    }),
    /* 2º Estilo: Única, um Item. */
    forma({
        ordinal: 2,
        itemKey: 'vento.2',
        name: 'Garras do Vento Puro',
        nameJp: 'Ni no Kata - Sōsō Shinato Kaze',
        sheet: `${FILE}:L176-L202`,
        maneuver: UNICA,
        levels: [
            gap(1, 'L188'),
            nivel(2, 'L184;L186;L190;L196', 'ataque-multiplicador', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        weapon: {
                            mode: 'multiplica',
                            multiplier: 3,
                            attrsBefore: [],
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'nao-acumula',
                        minBreathingLevel: 3,
                        condition:
                            'Ataque Padrão ou ataque fortalecido; não elimina a rolagem de Acerto',
                    }),
                ],
            }),
            nivel(3, 'L184;L186;L192;L196', 'ataque-multiplicador', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        weapon: {
                            mode: 'multiplica',
                            multiplier: 4,
                            attrsBefore: [],
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'nao-acumula',
                        minBreathingLevel: 3,
                        condition:
                            'Ataque Padrão ou ataque fortalecido; não elimina a rolagem de Acerto (L198-L202)',
                    }),
                ],
            }),
            nivel(4, 'L184;L186;L194;L196', 'ataque-multiplicador', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        weapon: {
                            mode: 'multiplica',
                            multiplier: 4,
                            attrsBefore: ['DEX'],
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'nao-acumula',
                        minBreathingLevel: 3,
                        condition:
                            'Ataque Padrão ou ataque fortalecido; não elimina a rolagem de Acerto (L198-L202)',
                    }),
                ],
                unresolved: [
                    'L196: "Dados extras de Corrente e outros efeitos independentes" são somados após a multiplicação; ficam no passivo Corrente do Vendaval, não neste Item.',
                ],
            }),
        ],
    }),
    /* 3º Estilo: três usos, um Item cada. */
    forma({
        ordinal: 3,
        itemKey: 'vento.3.1',
        groupKey: 'vento.3',
        variantLabel: '1º Uso - Ataque Circular',
        name: 'Árvore da Tempestade Serena',
        nameJp: 'San no Kata - Seiran Fūju',
        sheet: `${FILE}:L206-L222`,
        maneuver: ATAQUE,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L216;L218;L222', 'ataque', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('3d10', {
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
            })
        ),
    }),
    forma({
        ordinal: 3,
        itemKey: 'vento.3.2',
        groupKey: 'vento.3',
        variantLabel: '2º Uso - Contra-ataque Selvagem',
        name: 'Árvore da Tempestade Serena',
        nameJp: 'San no Kata - Seiran Fūju',
        sheet: `${FILE}:L224-L238;L260-L282;L588-L592`,
        maneuver: REACAO,
        levels: [1, 2, 3, 4].map((n) => {
            const die = n <= 2 ? '2d8' : '2d12';
            const bleed = ['1d4', '1d6', '2d6', '3d6'][n - 1];
            return nivel(
                n,
                `L224;L230;L232;L${n <= 2 ? 234 : 236};L${264 + (n - 1) * 2};L272;L274;L276;L278`,
                'reacao-contra-ataque',
                {
                    cost: {
                        pdr: 2,
                    },
                    attack: {
                        roll: 'acerto',
                    },
                    damage: [
                        dmg(die, {
                            scope: 'contra-ataque',
                            when: 'sempre',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'ataque-recebido',
                            value: 'contra-ataque sem Bloqueio prévio; resolvido mesmo sem impedir o ataque',
                        },
                    ],
                    apply: [
                        sangramento(bleed, `L${264 + (n - 1) * 2}`, {
                            condition: 'acerto',
                        }),
                    ],
                    resource: [
                        recurso('PDV', {
                            target: 'aliados-compativeis',
                            gain: 1,
                            when: 'acerto-critico',
                            per: 1,
                            condition:
                                'por aliado com Respiração compatível (Insetos, Névoa, Grama e Areia); não consome Dano Suportado (L274-L282)',
                        }),
                    ],
                    unresolved: [
                        'L272: Sangramento causado por Forma de outra Respiração pode intensificar a condição; a regra geral de Sangramento não está nesta ficha (L548-L552 cobre só Formas do Vento).',
                    ],
                }
            );
        }),
    }),
    forma({
        ordinal: 3,
        itemKey: 'vento.3.3',
        groupKey: 'vento.3',
        variantLabel: '3º Uso - Contra-ataque Controlado',
        name: 'Árvore da Tempestade Serena',
        nameJp: 'San no Kata - Seiran Fūju',
        sheet: `${FILE}:L240-L258;L260-L282;L588-L592`,
        maneuver: REACAO,
        levels: [1, 2, 3, 4].map((n) => {
            const die = n <= 2 ? '2d8' : '2d12';
            const bleed = ['1d4', '1d6', '2d6', '3d6'][n - 1];
            return nivel(
                n,
                `L240;L244;L246;L${248 + (n - 1) * 2};L256;L258;L${264 + (n - 1) * 2};L272;L274;L276;L278`,
                'reacao-bloqueio-contra-ataque',
                {
                    cost: {
                        pdr: 2,
                    },
                    attack: {
                        roll: 'acerto',
                    },
                    damage: [
                        dmg(die, {
                            scope: 'contra-ataque',
                            when: 'bloqueio-sucesso',
                        }),
                    ],
                    buff: [
                        buff('bloqueio', n, {
                            target: 'self',
                            duration: 'reacao',
                            condition: 'Bloqueio contra o ataque recebido',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'bloqueio-sucedido',
                            value: 'Bloqueio prévio; se falhar, não contra-ataca',
                        },
                    ],
                    apply: [
                        sangramento(bleed, `L${264 + (n - 1) * 2}`, {
                            condition: 'acerto',
                        }),
                    ],
                    resource: [
                        recurso('PDV', {
                            target: 'aliados-compativeis',
                            gain: 1,
                            when: 'acerto-critico',
                            per: 1,
                            condition:
                                'por aliado com Respiração compatível (Insetos, Névoa, Grama e Areia); não consome Dano Suportado (L274-L282)',
                        }),
                    ],
                    unresolved: [
                        'L272: Sangramento causado por Forma de outra Respiração pode intensificar a condição; a regra geral de Sangramento não está nesta ficha (L548-L552 cobre só Formas do Vento).',
                    ],
                }
            );
        }),
    }),
    /* 4º Estilo: dois usos. */
    forma({
        ordinal: 4,
        itemKey: 'vento.4.1',
        groupKey: 'vento.4',
        variantLabel: '1º Uso - Ofensiva Crescente',
        name: 'Tempestade Crescente de Poeira',
        nameJp: 'Shi no Kata - Shōjō Sajinran',
        sheet: `${FILE}:L284-L312`,
        maneuver: UNICA,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, `L294;L296;L298;L300;L${302 + (n - 1) * 2};L310;L312`, 'ataque-extra', {
                cost: {
                    pdr: n <= 2 ? 4 : 5,
                },
                attack: {
                    roll: 'acerto',
                    extraAttacks: 1,
                },
                apply: [
                    status('supressao_cura', {
                        duration: {
                            turns: null,
                            until: 'proximo-turno',
                        },
                        condition: 'acerto',
                        stacking: 'nenhum',
                    }),
                ],
                unresolved:
                    n === 1
                        ? [
                              'L300: "interrupção de cura" mapeada para supressao_cura (statuses.mjs). Equivalência a confirmar; a restrição só impede ações de recuperação de PDV (L310).',
                          ]
                        : n >= 3
                          ? [
                                'L300: "interrupção de cura" mapeada para supressao_cura (statuses.mjs). Equivalência a confirmar.',
                                n === 3
                                    ? 'L306: +2 PDK por Kekkijutsu enquanto a interrupção estiver ativa; o contrato ainda não tem campo de custo de Kekkijutsu.'
                                    : 'L308: aumento do custo de Kekkijutsus (+2 PDK) mantido; o contrato ainda não tem campo de custo de Kekkijutsu.',
                            ]
                          : [
                                'L300: "interrupção de cura" mapeada para supressao_cura (statuses.mjs). Equivalência a confirmar.',
                            ],
            })
        ),
    }),
    forma({
        ordinal: 4,
        itemKey: 'vento.4.2',
        groupKey: 'vento.4',
        variantLabel: '2º Uso - Tempestade Protetora',
        name: 'Tempestade Crescente de Poeira',
        nameJp: 'Shi no Kata - Shōjō Sajinran',
        sheet: `${FILE}:L314-L330`,
        maneuver: REACAO,
        levels: [
            nivel(1, 'L316;L318;L320;L328;L330', 'reacao-protecao', {
                cost: {
                    pdr: 3,
                },
                buff: [
                    buff('bloqueio', 1, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'protege aliado a até 1,5 m; se o Bloqueio for bem-sucedido, o ataque não atinge o aliado',
                    }),
                ],
                range: {
                    m: 1.5,
                    target: 'aliado',
                },
                requires: [
                    {
                        kind: 'aliado-proximo',
                        value: 'aliado alvo de ataque que permita Bloqueio',
                    },
                ],
                unresolved: [
                    'L330: "poderá gerar Corrente do Vendaval" é efeito passivo; não tipado aqui.',
                ],
            }),
            nivel(2, 'L316;L318;L322;L328;L330', 'reacao-protecao', {
                cost: {
                    pdr: 3,
                },
                buff: [
                    buff('bloqueio', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'protege aliado a até 1,5 m; se o Bloqueio for bem-sucedido, o ataque não atinge o aliado',
                    }),
                ],
                range: {
                    m: 1.5,
                    target: 'aliado',
                },
                requires: [
                    {
                        kind: 'aliado-proximo',
                        value: 'aliado alvo de ataque que permita Bloqueio',
                    },
                ],
                unresolved: [
                    'L330: "poderá gerar Corrente do Vendaval" é efeito passivo; não tipado aqui.',
                ],
            }),
            nivel(3, 'L316;L318;L324;L328;L330', 'reacao-protecao', {
                cost: {
                    pdr: 4,
                },
                buff: [
                    buff('bloqueio', 3, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'protege aliado a até 3 m; se o Bloqueio for bem-sucedido, o ataque não atinge o aliado',
                    }),
                ],
                range: {
                    m: 3,
                    target: 'aliado',
                },
                requires: [
                    {
                        kind: 'aliado-proximo',
                        value: 'aliado alvo de ataque que permita Bloqueio',
                    },
                ],
                unresolved: [
                    'L330: "poderá gerar Corrente do Vendaval" é efeito passivo; não tipado aqui.',
                ],
            }),
            nivel(4, 'L316;L318;L326;L328;L330', 'reacao-protecao', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('bloqueio', 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition:
                            'protege aliado a até 4,5 m; se o Bloqueio for bem-sucedido, o ataque não atinge o aliado',
                    }),
                ],
                range: {
                    m: 4.5,
                    target: 'aliado',
                },
                requires: [
                    {
                        kind: 'aliado-proximo',
                        value: 'aliado alvo de ataque que permita Bloqueio',
                    },
                ],
                unresolved: [
                    'L330: "poderá gerar Corrente do Vendaval" é efeito passivo; não tipado aqui.',
                ],
            }),
        ],
    }),
    /* 5º Estilo: Única + Ataque, três ataques. */
    forma({
        ordinal: 5,
        itemKey: 'vento.5',
        name: 'Vendaval de Inverno',
        nameJp: 'Go no Kata - Kogarashi Oroshi',
        sheet: `${FILE}:L334-L372`,
        maneuver: UNICA_ATAQUE,
        levels: [
            nivel(1, 'L340;L344;L348;L356;L358;L362;L364', 'ataque-multiplo', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('2d4', {
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                requires: [
                    {
                        kind: 'posicao-acima',
                        value: 'Estar acima do inimigo',
                    },
                ],
                apply: [
                    sangramento('1d4', 'L364', {
                        condition: 'dois-acertos-no-alvo',
                        once: true,
                        stacking: 'soma-por-forma',
                    }),
                ],
            }),
            nivel(2, 'L340;L344;L350;L356;L358;L362;L366', 'ataque-multiplo', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('2d6', {
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                requires: [
                    {
                        kind: 'posicao-acima',
                        value: 'Estar acima do inimigo',
                    },
                ],
                apply: [
                    sangramento('1d6', 'L366', {
                        condition: 'dois-acertos-no-alvo',
                        once: true,
                        stacking: 'soma-por-forma',
                    }),
                ],
            }),
            nivel(3, 'L340;L344;L352;L356;L358;L362;L368', 'ataque-multiplo', {
                cost: {
                    pdr: 4,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                    vs: 'defesa',
                    bonus: 1,
                },
                damage: [
                    dmg('2d8', {
                        attrs: ['FDV'],
                        scope: 'alvo',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                requires: [
                    {
                        kind: 'posicao-acima',
                        value: 'Estar acima do inimigo',
                    },
                ],
                apply: [
                    sangramento('1d8', 'L368', {
                        condition: 'dois-acertos-no-alvo',
                        once: true,
                        stacking: 'soma-por-forma',
                    }),
                ],
            }),
            nivel(4, 'L340;L344;L354;L356;L358;L362;L370', 'ataque-multiplo', {
                cost: {
                    pdr: 4,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                    vs: 'defesa',
                    bonus: 2,
                },
                damage: [
                    dmg('2d8', {
                        attrs: ['FDV', 'DEX'],
                        scope: 'alvo',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                requires: [
                    {
                        kind: 'posicao-acima',
                        value: 'Estar acima do inimigo',
                    },
                ],
                apply: [
                    sangramento('2d8', 'L370', {
                        condition: 'dois-acertos-no-alvo',
                        once: true,
                        stacking: 'soma-por-forma',
                    }),
                ],
            }),
        ],
    }),
    /* 6º Estilo: Nível 1 é lacuna. */
    forma({
        ordinal: 6,
        itemKey: 'vento.6',
        name: 'Névoa da Montanha do Vento Negro',
        nameJp: 'Roku no Kata - Kokufū Enran',
        sheet: `${FILE}:L376-L408`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L388'),
            nivel(2, 'L382;L384;L386;L390', 'ataque', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('8d6', {
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'ataque',
                        condition: 'o alvo usa Bloqueio contra este ataque; não afeta Esquiva',
                    }),
                ],
                unresolved: [
                    'L402-L406: Interrupção de Regeneração (1 turno, Acerto Crítico) é mais severa que regeneracao_suprimida e não tem status próprio em statuses.mjs; não tipada.',
                ],
            }),
            nivel(3, 'L382;L384;L386;L392;L396;L398;L400', 'ataque', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('8d6', {
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                    dmg('2d6', {
                        type: 'Perfurante',
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'ataque',
                        condition: 'o alvo usa Bloqueio contra este ataque; não afeta Esquiva',
                    }),
                    buff('defesa', -2, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'Ruptura da Guarda: contra o próximo ataque recebido',
                    }),
                ],
                apply: [
                    status('desequilibrado', {
                        condition: 'alvo-bloqueia-e-e-atingido',
                        duration: {
                            turns: null,
                            until: '',
                        },
                    }),
                ],
                unresolved: [
                    'L400: a duração de Desequilibrado é a normal do status ("respeitando a duração normal desse status"); não especificada nesta ficha.',
                    'L402-L406: Interrupção de Regeneração (1 turno, Acerto Crítico) é mais severa que regeneracao_suprimida e não tem status próprio em statuses.mjs; não tipada.',
                ],
            }),
            nivel(4, 'L382;L384;L386;L394;L396;L398;L400', 'ataque', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('8d6', {
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                    dmg('4d6', {
                        type: 'Perfurante',
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'ataque',
                        condition: 'o alvo usa Bloqueio contra este ataque; não afeta Esquiva',
                    }),
                    buff('defesa', -2, {
                        target: 'alvo',
                        duration: 'proximo-ataque',
                        condition: 'Ruptura da Guarda: contra o próximo ataque recebido',
                    }),
                ],
                apply: [
                    status('desequilibrado', {
                        condition: 'alvo-bloqueia-e-e-atingido',
                        duration: {
                            turns: null,
                            until: '',
                        },
                    }),
                ],
                unresolved: [
                    'L400: a duração de Desequilibrado é a normal do status ("respeitando a duração normal desse status"); não especificada nesta ficha.',
                    'L402-L406: Interrupção de Regeneração (1 turno, Acerto Crítico) é mais severa que regeneracao_suprimida e não tem status próprio em statuses.mjs; não tipada.',
                ],
            }),
        ],
    }),
    /* 7º Estilo: teste de VIT por alvo, uma vez por ativação. */
    forma({
        ordinal: 7,
        itemKey: 'vento.7',
        name: 'Ventania: Rajadas Repentinas',
        nameJp: 'Shichi no Kata - Keifū Tengu Kaze',
        sheet: `${FILE}:L410-L446`,
        maneuver: ESPECIAL,
        levels: [
            nivel(1, 'L414;L420;L422;L434;L436;L438', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                test: teste(
                    'VIT',
                    {
                        base: 9,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'dano-e-status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('2d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                apply: [
                    status('derrubado', {
                        condition: 'falha-no-teste',
                        once: true,
                        recover: 'acao-especial-proximo-turno',
                    }),
                ],
            }),
            nivel(2, 'L414;L420;L424;L434;L436;L438', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                test: teste(
                    'VIT',
                    {
                        base: 10,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'dano-e-status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('2d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                apply: [
                    status('derrubado', {
                        condition: 'falha-no-teste',
                        once: true,
                        recover: 'acao-especial-proximo-turno',
                    }),
                ],
            }),
            nivel(3, 'L414;L420;L426;L430;L434;L436;L438', 'ataque-teste-alvo', {
                cost: {
                    pdr: 5,
                },
                test: teste(
                    'VIT',
                    {
                        base: 10,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'dano-e-status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('3d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                apply: [
                    status('derrubado', {
                        condition: 'falha-no-teste',
                        once: true,
                        recover: 'acao-especial-proximo-turno',
                    }),
                ],
            }),
            nivel(4, 'L414;L420;L428;L430;L434;L436;L438', 'ataque-teste-alvo', {
                cost: {
                    pdr: 5,
                },
                test: teste(
                    'VIT',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'nada',
                        onFail: 'dano-e-status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('3d6', {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                apply: [
                    status('derrubado', {
                        condition: 'falha-no-teste',
                        once: true,
                        recover: 'acao-especial-proximo-turno',
                    }),
                ],
            }),
        ],
    }),
    /* 8º Estilo: duas variações, ambas Completa; Nível 1 e 2 são lacunas. */
    forma({
        ordinal: 8,
        itemKey: 'vento.8.1',
        groupKey: 'vento.8',
        variantLabel: '1ª Variação - Corte da Primeira Ventania',
        name: 'Corte da Primeira Ventania',
        nameJp: 'Hachi no Kata - Sho Rekkaza Kiri',
        sheet: `${FILE}:L450-L471`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L466'),
            gap(2, 'L467'),
            nivel(3, 'L460;L462;L468;L471', 'ataque', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('4d12', {
                        perUnit: {
                            unit: 'cicatriz',
                            attr: '',
                            min: 1,
                            max: null,
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                range: {
                    m: 18,
                    target: 'inimigo',
                },
            }),
            nivel(4, 'L460;L462;L469;L471', 'ataque', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg('6d12', {
                        perUnit: {
                            unit: 'cicatriz',
                            attr: '',
                            min: 1,
                            max: null,
                        },
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                ],
                range: {
                    m: 18,
                    target: 'inimigo',
                },
            }),
        ],
    }),
    forma({
        ordinal: 8,
        itemKey: 'vento.8.2',
        groupKey: 'vento.8',
        variantLabel: '2ª Variação - Cortes Circulares',
        name: 'Corte da Primeira Ventania',
        nameJp: 'Hachi no Kata - Sho Rekkaza Kiri',
        sheet: `${FILE}:L450-L489`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L477'),
            gap(2, 'L479'),
            nivel(3, 'L473;L475;L481;L485;L487', 'ataque-area', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('6d8', {
                        scope: 'area',
                        when: 'sempre',
                        perTarget: true,
                    }),
                ],
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
            }),
            nivel(4, 'L473;L475;L483;L485;L487', 'ataque-area', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    perAttackRoll: true,
                    vs: 'defesa',
                },
                damage: [
                    dmg('8d8', {
                        scope: 'area',
                        when: 'sempre',
                        perTarget: true,
                    }),
                ],
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                unresolved: [
                    'L483: o limite de três inimigos é escrito no Nível 3; o Nível 4 só aumenta o alcance. Mantido 3 (incerto).',
                ],
            }),
        ],
    }),
    /* 9º Estilo: preparação com DEX CD 17; só Nível 4 executa. */
    forma({
        ordinal: 9,
        itemKey: 'vento.9',
        name: 'Tufão Idaten',
        nameJp: 'Ku no Kata - Idaten Taifū',
        sheet: `${FILE}:L493-L538;L594-L602`,
        maneuver: COMPLETA_ESPECIAL,
        requiredBreathingLevel: 4,
        levels: [
            gap(1, 'L509'),
            gap(2, 'L510'),
            gap(3, 'L511'),
            nivel(
                4,
                'L499;L503;L505;L507;L512;L514;L516;L518;L520;L522;L526;L528;L530;L532;L536;L538',
                'ataque-preparado',
                {
                    cost: {
                        pdr: 8,
                        pdrCondition: 'sucesso-preparacao',
                        extras: [extra('exaustao', 1, 'apos-execucao')],
                    },
                    attack: {
                        roll: 'acerto',
                    },
                    test: teste(
                        'DEX',
                        {
                            base: 17,
                        },
                        {
                            onSuccess: 'nada',
                            onFail: 'nada',
                            once: 'por-execucao',
                            who: 'self',
                        }
                    ),
                    damage: [
                        dmg('10d10', {
                            scope: 'alvo',
                            when: 'sempre',
                        }),
                        dmg('2d10', {
                            scope: 'alvo',
                            when: 'sempre',
                            perUnit: {
                                unit: 'cicatriz',
                                attr: '',
                                min: 0,
                                max: null,
                            },
                        }),
                        dmg('2d10', {
                            scope: 'alvo',
                            when: 'sempre',
                            perUnit: {
                                unit: 'attr',
                                attr: 'DEX',
                                min: 0,
                                max: null,
                            },
                        }),
                    ],
                    apply: [
                        status('sangramento', {
                            amountAttrs: ['FOR'],
                            perTurn: true,
                            duration: {
                                turns: 3,
                                until: '',
                            },
                            condition: 'acerto',
                            stacking: 'soma-por-forma',
                            test: teste(
                                'VIT',
                                {
                                    base: 12,
                                    attrs: ['FOR'],
                                },
                                {
                                    onSuccess: 'nada',
                                    onFail: 'status',
                                    once: 'nenhum',
                                    who: 'alvo',
                                }
                            ),
                        }),
                    ],
                    requires: [
                        {
                            kind: 'dex-minima',
                            value: '4',
                        },
                        {
                            kind: 'nivel-respiracao',
                            value: '4',
                        },
                        {
                            kind: 'acao-especial',
                            value: 'preparação; se falhar, não executa e o PDR não é pago',
                        },
                    ],
                    resource: [
                        recurso('PDV', {
                            target: 'self',
                            gain: 5,
                            when: 'acerto',
                            condition:
                                'dano causado >= 10% do PDV máximo do inimigo; não soma com Fôlego',
                            mode: 'maior-com-folego',
                        }),
                    ],
                    limits: {},
                    unresolved: [
                        'L522: Sangramento Profundo "pode intensificar outros ferimentos" de Formas diferentes do Vento; a regra de intensificação não está nesta ficha.',
                    ],
                }
            ),
        ],
    }),
];
/* ------------------------------------------------------------------ combos */
export const COMBOS = [
    combo({
        name: 'Impulso Aéreo',
        order: 1,
        sheet: `${FILE}:L440-L446`,
        steps: [
            {
                form: 'vento.7',
                role: 'ativar Rajadas Repentinas',
                note: '',
            },
            {
                form: 'vento.5',
                role: 'Vendaval de Inverno no mesmo turno, sem posição elevada',
                note: '',
            },
        ],
        requires:
            'Ações correspondentes às duas técnicas; pagamento normal de PDR de cada Forma; sem ações adicionais (L440-L446)',
    }),
];
