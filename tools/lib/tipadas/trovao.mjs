/**
 * Respiração do Trovão, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Trovão.md.
 * Cada nível traz `src` (linhas da ficha de onde saiu; "L142;L165" = mais de uma linha). Valores que a ficha não
 * diz não são inventados: ficam em `unresolved` com a linha. Energia em degraus usa unidades `energia-N` (floor de
 * N pontos) ou limiares em `conditionalBonus` (Acerto por 5 pontos, teto da Respiração).
 *
 * Variações do 1º Estilo, 4º e 6º são Itens próprios com o mesmo `groupKey` (a Variação Padrão é a de referência).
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
    recursoPassiva,
    ganho,
    perda,
    patamar,
    status,
    teste,
} from './base.mjs';
export const KEY = 'trovao';
export const FILE = 'Respiração do Trovão.md';
/** Linhas que não viram Item: frontmatter, introdução, exemplo numérico do 7º Estilo e rodapé de revisão. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da ficha',
    },
    {
        from: 12,
        to: 24,
        kind: 'introducao',
        title: 'Introdução da Respiração do Trovão',
    },
    {
        from: 504,
        to: 504,
        kind: 'exemplo',
        title: 'Exemplo do 7º Estilo (15d6): exemplo, não regra',
    },
    {
        from: 546,
        to: 546,
        kind: 'rodape',
        title: 'Rodapé de revisão da Respiração do Trovão',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const TODAS_EXCETO_REACAO = manobra('Todas as Ações do Turno, exceto Reação', 'or', [
    'única',
    'ataque',
    'especial',
    'movimento',
    'completa',
]);
/** Dano normal da arma só no primeiro golpe (Rokuren, Hachiren e 7º Estilo usam o dano da arma). */
const ARMA_PRIMEIRO_GOLPE = dmg('', {
    type: 'da-arma',
    weapon: {
        mode: 'soma',
        multiplier: 1,
        attrsBefore: [],
    },
    when: 'primeiro-golpe',
});
/** Energia ganha por golpe acertado, com teto por execução (cap = máximo da execução, não o teto de 50 da passiva). */
const energiaPorGolpe = (max, condition) =>
    recurso('Energia', {
        gain: 1,
        when: 'acerto',
        cap: max,
        condition,
    });
/** Acerto +1 a cada 5 pontos de Energia no início da execução: limiares 5, 10, 15 e 20 (teto `n` de degraus). */
const acertoPorEnergia = (degraus) =>
    [5, 10, 15, 20].slice(0, degraus).map((min) => ({
        resource: 'energia',
        min,
        bonus: 1,
    }));
/** Dano por unidade de Energia em degraus de N pontos (`energia-N`), com teto de unidades. */
const porEnergia = (n, max) => ({
    unit: `energia-${n}`,
    attr: '',
    min: 0,
    max,
});
/**
 * Eletrocutado (condição do Trovão): teste de VIT no início de cada turno do alvo (CD 12 + CAR); falha causa `dano`
 * de Dano Trovejante fixo; até 3 inícios de turno (L508-L520). `condition` = quando a Forma aplica.
 */
const eletrocutado = (dano, condition) =>
    status('eletrocutado', {
        flat: dano,
        perTurn: true,
        duration: {
            turns: 3,
            until: '',
        },
        condition,
        test: teste(
            'VIT',
            {
                base: 12,
                attrs: ['CAR'],
            },
            {
                onSuccess: 'nada',
                onFail: 'dano',
                once: 'nenhum',
                who: 'alvo',
            }
        ),
    });
/* ------------------------------------------------------------------ 1º Estilo: três variações (Itens próprios) */
/** Variação Padrão (Hekireki Issen): 1 ataque, dano de 1d6 a 4d6 por DEX e Energia, Vantagem com Energia. */
const ENERGIA_PADRAO = () =>
    recurso('Energia', {
        gain: 3,
        when: 'acerto',
        condition:
            'uma vez por execução, independentemente do Nível; não se acumula com o +1 dos Ataques Padrão (L62-L64)',
    });
const VANTAGEM_PADRAO = () =>
    buff('vantagem-acerto', 1, {
        duration: 'ataque',
        condition: 'com pelo menos 1 ponto de Energia, ou Mestre de Uma Coisa Só (L52)',
    });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'God Speed',
        nameJp: 'Shinsoku',
        sheet: `${FILE}:L38-L46`,
        kind: 'passiva',
        order: 1,
        src: 'L40;L42;L44;L46',
        states: [
            {
                name: 'God Speed',
                effects: [],
            },
        ],
        unresolved: [
            'L42: deslocamento de até o dobro do Deslocamento normal em técnica ofensiva contra inimigo que veja ou ouça: o multiplicador não tem campo (buff de Deslocamento exige valor fixo).',
            'L44 e L46: não concede Ações de Movimento adicionais; o deslocamento distribuído entre golpes não é multiplicado: regra de limite sem campo próprio.',
        ],
    }),
    passiva({
        name: 'Acúmulo de Energia',
        nameJp: 'Enerugī no Chikuseki',
        sheet: `${FILE}:L154-L197;L524-L546`,
        kind: 'recurso',
        order: 2,
        src: 'L156;L158;L160;L166;L168;L170;L172;L174;L176;L179;L183;L185;L187;L189;L191;L193;L195;L197;L526',
        resources: [
            recursoPassiva({
                name: 'Energia',
                unit: 'ponto-energia',
                cap: 50,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'Ataque Padrão bem-sucedido; não gera Energia duas vezes por passivas genéricas (L166; L179). As demais fontes estão em cada Forma (L170-L176).',
                    }),
                ],
                losses: [
                    perda('combate', 'zera ao término do combate (L162; L526)'),
                    perda('turno', 'Overpower: ao final do turno, Energia volta a 5 (L222)'),
                ],
                spends: [],
                tiers: [
                    patamar(5, {
                        buff: [
                            buff('acerto', 1, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Power Source (L187)',
                            }),
                            buff('esquiva', 1, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Power Source (L187)',
                            }),
                        ],
                    }),
                    patamar(15, {
                        buff: [
                            buff('acerto', 1, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Storm Terror (L189)',
                            }),
                            buff('esquiva', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Storm Terror (L189)',
                            }),
                        ],
                    }),
                    patamar(25, {
                        buff: [
                            buff('acerto', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Thunder Burst (L191)',
                            }),
                            buff('esquiva', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Thunder Burst (L191)',
                            }),
                        ],
                    }),
                    patamar(35, {
                        buff: [
                            buff('acerto', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Shock Slayer (L193)',
                            }),
                            buff('esquiva', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Shock Slayer (L193)',
                            }),
                        ],
                        damage: [
                            dmg('', {
                                flat: 1,
                                type: 'Trovejante',
                                when: 'acerto',
                            }),
                        ],
                        note: 'Shock Slayer: +1 de Dano Trovejante por golpe acertado, inclusive em técnicas com vários golpes (L197).',
                    }),
                    patamar(45, {
                        buff: [
                            buff('acerto', 2, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Full Power (L195)',
                            }),
                            buff('esquiva', 3, {
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: 'Full Power (L195)',
                            }),
                        ],
                        damage: [
                            dmg('', {
                                flat: 1,
                                type: 'Trovejante',
                                when: 'acerto',
                            }),
                        ],
                        note: 'Full Power: +1 de Dano Trovejante por golpe acertado, inclusive em técnicas com vários golpes (L197).',
                    }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
    }),
    passiva({
        name: 'Reação em Cadeia',
        nameJp: "Rensa Han'nō",
        sheet: `${FILE}:L228-L250`,
        kind: 'passiva',
        order: 3,
        src: 'L230;L232;L234;L236;L238;L240;L242;L244;L246;L248;L250',
        resources: [
            recursoPassiva({
                name: 'Técnicas de Avanço consecutivas',
                unit: 'sequencia',
                cap: null,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'Técnica de Avanço com ao menos um acerto, na sequência de turnos seguidos (L234; L236)',
                    }),
                ],
                losses: [
                    perda(
                        'falha',
                        'falha completa de uma técnica ou interrupção reinicia a contagem (L238)'
                    ),
                ],
                spends: [],
                tiers: [
                    patamar(2, {
                        note: 'Estágio 15 de Energia: após duas Técnicas de Avanço consecutivas, um Ataque Padrão adicional no próximo turno (L240). Concessão de ação não tem campo.',
                    }),
                    patamar(3, {
                        damage: [
                            dmg('3d6', {
                                type: 'Trovejante',
                                when: 'acerto',
                                trigger: {
                                    quem: 'self',
                                    resource: 'energia',
                                    status: '',
                                    min: 25,
                                    max: 34,
                                },
                            }),
                            dmg('4d6', {
                                type: 'Trovejante',
                                when: 'acerto',
                                trigger: {
                                    quem: 'self',
                                    resource: 'energia',
                                    status: '',
                                    min: 35,
                                    max: null,
                                },
                            }),
                        ],
                        note: 'Após três Técnicas de Avanço consecutivas, um Ataque Padrão adicional no próximo turno. Estágio 25: +3d6 Trovejante se acertar (L242); 35 e 45: +4d6 (L244; L246). Eletrocutado só no Full Power (45, L246), fora do gatilho de dano.',
                    }),
                ],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L246: Full Power (45 Energia) aplica Eletrocutado no acerto do Ataque Padrão adicional: o patamar não tem gatilho por Energia para aplicação de status.',
            'L248 e L250: o Ataque Padrão adicional não é Ação de Ataque completa, não acumula com outras recompensas e não substitui técnica nem inicia outra Reação em Cadeia: regra de limite sem campo.',
        ],
    }),
    passiva({
        name: 'Cor dos Raios',
        nameJp: '',
        sheet: `${FILE}:L436-L450`,
        kind: 'passiva',
        order: 4,
        src: 'L438;L440;L442;L444;L446;L448;L450',
        states: [
            {
                name: 'Branco e Rosa',
                effects: [
                    buff('acerto', 1, {
                        duration: 'ataque',
                        condition: 'em ataques e técnicas ofensivas (L444)',
                    }),
                ],
            },
            {
                name: 'Dourado e Preto',
                effects: [
                    buff('dano-final', 1, {
                        duration: 'ataque',
                        condition: 'como efeito de contato (L446)',
                    }),
                ],
            },
            {
                name: 'Vermelho',
                effects: [],
            },
            {
                name: 'Azul',
                effects: [],
            },
        ],
        unresolved: [
            'L440-L442: apenas uma cor por praticante, autorizada pelo Mestre: a escolha única não tem campo; os estados listam as quatro opções.',
            'L448: Vermelho, +1 ponto de Energia no primeiro acerto bem-sucedido: ganho de Energia de estado não tipado.',
            'L450: Azul, +1 nas CDs de resistência das técnicas do Trovão: não há campo de bônus de CD.',
        ],
    }),
    passiva({
        name: 'Overpower - Sobrecarga Explosiva',
        nameJp: '',
        sheet: `${FILE}:L199-L226`,
        kind: 'estado',
        order: 5,
        src: 'L201;L203;L205;L207;L209;L213;L215;L217;L219;L222;L224;L226',
        limits: {
            perCombat: 1,
        },
        states: [
            {
                name: 'Overpower (Sobrecarga Explosiva)',
                effects: [
                    buff('acerto', 2, {
                        duration: 'turno',
                        condition: 'Ataques Padrão e técnicas do 1º Estilo (L213)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L203: ativação no início do turno com 45 ou mais pontos de Energia: requisito e ativação não têm campo em estado.',
            'L215 e L217: +2 de Dano Trovejante no primeiro golpe do 1º Estilo e +2d6 de Dano Trovejante no primeiro golpe dos demais Estilos ofensivos: dano de estado não tipado (estados só aceitam bônus).',
            'L222: ao final do turno, 1 ponto de Exaustão; a Energia volta a 5 (está em Acúmulo de Energia): Exaustão de estado não tem campo.',
            'L224 e L226: o 7º Estilo encerra a Sobrecarga e consome toda a Energia, sem somar Exaustões na mesma execução: interação não tipada.',
        ],
    }),
    passiva({
        name: 'Eletrocutado',
        nameJp: '',
        sheet: `${FILE}:L508-L520`,
        kind: 'estado',
        order: 6,
        src: 'L510;L512;L514;L516;L518;L520',
        states: [
            {
                name: 'Eletrocutado',
                effects: [],
            },
        ],
        unresolved: [
            'L510: teste de VIT no início de cada turno do alvo (CD 12 + CAR): teste de início de turno não tem campo em estado; a aplicação é tipada no apply das Formas que a causam.',
            'L512 e L516: dano de 5 Trovejante na falha, 7 no Enxame de Relâmpagos (Nível 4): dano fixo tipado no apply das Formas.',
            'L514: sucesso remove Eletrocutado e dá imunidade a novas aplicações por 3 turnos: imunidade de condição não tipada.',
            'L518 e L520: até três inícios de turno com dano (tipado como duration.turns no apply); novas aplicações não acumulam o dano contínuo.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Estilo: Padrão, Seis Dobras e Oito Dobras (três Itens com o mesmo groupKey). */
    forma({
        ordinal: 1,
        itemKey: 'trovao.1.1',
        groupKey: 'trovao.1',
        variantLabel: 'Hekireki Issen - Variação Padrão',
        name: 'Estrondo do Trovão',
        nameJp: 'Ichi no Kata - Hekireki Issen',
        sheet: `${FILE}:L26-L64`,
        maneuver: COMPLETA,
        levels: [
            nivel(1, 'L54;L52;L62;L64', 'ataque', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                damage: [
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: {
                            unit: 'attr',
                            attr: 'DEX',
                            min: 0,
                            max: 3,
                        },
                    }),
                ],
                buff: [VANTAGEM_PADRAO()],
                resource: [ENERGIA_PADRAO()],
            }),
            nivel(2, 'L56;L52;L62;L64', 'ataque', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                damage: [
                    dmg('2d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: {
                            unit: 'attr',
                            attr: 'DEX',
                            min: 0,
                            max: 4,
                        },
                    }),
                ],
                buff: [VANTAGEM_PADRAO()],
                resource: [ENERGIA_PADRAO()],
            }),
            nivel(3, 'L58;L52;L62;L64', 'ataque', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                damage: [
                    dmg('3d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: {
                            unit: 'attr',
                            attr: 'DEX',
                            min: 0,
                            max: 5,
                        },
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: porEnergia(5, 4),
                    }),
                ],
                buff: [VANTAGEM_PADRAO()],
                resource: [ENERGIA_PADRAO()],
            }),
            nivel(4, 'L60;L52;L62;L64', 'ataque', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                },
                damage: [
                    dmg('4d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: {
                            unit: 'attr',
                            attr: 'DEX',
                            min: 0,
                            max: 6,
                        },
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                        perUnit: porEnergia(5, 6),
                    }),
                ],
                buff: [VANTAGEM_PADRAO()],
                resource: [ENERGIA_PADRAO()],
                unresolved: [
                    'L60: Eletrocutado ao acertar com pelo menos 20 pontos de Energia: a condição de Energia não tem campo em apply; o status não é aplicado por esta linha.',
                ],
            }),
        ],
    }),
    forma({
        ordinal: 1,
        itemKey: 'trovao.1.2',
        groupKey: 'trovao.1',
        variantLabel: 'Hekireki Issen - Rokuren (Seis Dobras)',
        name: 'Estrondo do Trovão',
        nameJp: 'Ichi no Kata - Hekireki Issen',
        sheet: `${FILE}:L66-L90`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L78'),
            nivel(2, 'L70;L72;L74;L76;L80;L86;L88;L90', 'ataque-multiplo', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                    advantage: true,
                },
                damage: [
                    ARMA_PRIMEIRO_GOLPE,
                    dmg('1d4', {
                        type: 'Cortante',
                        when: 'demais-golpes',
                    }),
                    dmg('', {
                        flat: 1,
                        type: 'Trovejante',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    energiaPorGolpe(
                        2,
                        'até 2 pontos por execução, já considerando a Técnica de Avanço (L88; L90)'
                    ),
                ],
                requires: [
                    {
                        kind: 'nivel-respiracao',
                        value: '2 (L70)',
                    },
                    {
                        kind: 'recurso-minimo',
                        value: '5 pontos de Energia (L70)',
                    },
                ],
            }),
            nivel(3, 'L70;L72;L74;L76;L82;L86;L88;L90', 'ataque-multiplo', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                    advantage: true,
                },
                damage: [
                    ARMA_PRIMEIRO_GOLPE,
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'demais-golpes',
                    }),
                    dmg('', {
                        flat: 2,
                        type: 'Trovejante',
                        when: 'acerto',
                        perUnit: porEnergia(10, 2),
                        flatPerUnit: 1,
                    }),
                ],
                resource: [
                    energiaPorGolpe(
                        2,
                        'até 2 pontos por execução, já considerando a Técnica de Avanço (L88; L90)'
                    ),
                ],
                requires: [
                    {
                        kind: 'nivel-respiracao',
                        value: '2 (L70)',
                    },
                    {
                        kind: 'recurso-minimo',
                        value: '5 pontos de Energia (L70)',
                    },
                ],
            }),
            nivel(4, 'L70;L72;L74;L76;L84;L86;L88;L90', 'ataque-multiplo', {
                cost: {
                    pdr: 6,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 6,
                    perAttackRoll: true,
                    advantage: true,
                },
                damage: [
                    ARMA_PRIMEIRO_GOLPE,
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'demais-golpes',
                    }),
                    dmg('', {
                        flat: 3,
                        type: 'Trovejante',
                        when: 'acerto',
                        perUnit: porEnergia(7, 3),
                        flatPerUnit: 1,
                    }),
                ],
                resource: [
                    energiaPorGolpe(
                        2,
                        'até 2 pontos por execução, já considerando a Técnica de Avanço (L88; L90)'
                    ),
                ],
                requires: [
                    {
                        kind: 'nivel-respiracao',
                        value: '2 (L70)',
                    },
                    {
                        kind: 'recurso-minimo',
                        value: '5 pontos de Energia (L70)',
                    },
                ],
            }),
        ],
    }),
    forma({
        ordinal: 1,
        itemKey: 'trovao.1.3',
        groupKey: 'trovao.1',
        variantLabel: 'Hekireki Issen - Hachiren (Oito Dobras)',
        name: 'Estrondo do Trovão',
        nameJp: 'Ichi no Kata - Hekireki Issen',
        sheet: `${FILE}:L92-L120`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L104'),
            gap(2, 'L106'),
            nivel(3, 'L96;L100;L102;L108;L112;L116;L118;L120', 'ataque-multiplo', {
                cost: {
                    pdr: 8,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 8,
                    perAttackRoll: true,
                    advantage: true,
                    conditionalBonus: acertoPorEnergia(3),
                },
                damage: [
                    ARMA_PRIMEIRO_GOLPE,
                    dmg('1d4', {
                        type: 'Cortante',
                        when: 'demais-golpes',
                    }),
                    dmg('', {
                        flat: 2,
                        type: 'Trovejante',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    energiaPorGolpe(
                        3,
                        'até 3 pontos por execução (L116); máximo da execução, não o teto de 50'
                    ),
                ],
                requires: [
                    {
                        kind: 'nivel-respiracao',
                        value: '3 (L96)',
                    },
                    {
                        kind: 'recurso-minimo',
                        value: '10 pontos de Energia (L96)',
                    },
                ],
            }),
            nivel(4, 'L96;L100;L102;L110;L112;L114;L116;L118;L120', 'ataque-multiplo', {
                cost: {
                    pdr: 8,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 8,
                    perAttackRoll: true,
                    advantage: true,
                    conditionalBonus: acertoPorEnergia(4),
                },
                damage: [
                    ARMA_PRIMEIRO_GOLPE,
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'demais-golpes',
                    }),
                    dmg('', {
                        flat: 4,
                        type: 'Trovejante',
                        when: 'acerto',
                    }),
                    dmg('', {
                        flat: 1,
                        type: 'Sonoro',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    energiaPorGolpe(
                        3,
                        'até 3 pontos por execução (L116); máximo da execução, não o teto de 50'
                    ),
                ],
                requires: [
                    {
                        kind: 'nivel-respiracao',
                        value: '3 (L96)',
                    },
                    {
                        kind: 'recurso-minimo',
                        value: '10 pontos de Energia (L96)',
                    },
                ],
                unresolved: [
                    'L114: o Dano Sonoro dispensa o teste de VIT adicional (basta acertar): exceção de resistência não tipada; o dano Sonoro segue a regra normal.',
                ],
            }),
        ],
    }),
    /* 2º Estilo: Esfera de Raios. */
    forma({
        ordinal: 2,
        itemKey: 'trovao.2',
        name: 'Esfera de Raios',
        nameJp: 'Ni no Kata - Inadama',
        sheet: `${FILE}:L124-L152`,
        maneuver: ATAQUE,
        levels: [
            nivel(1, 'L140;L132;L134;L136;L148;L150;L152', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 5,
                    perAttackRoll: true,
                    bonus: 2,
                },
                damage: [
                    dmg('1d4', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                ],
                resource: [energiaPorGolpe(4, 'até 4 pontos por execução (L140; L148)')],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L132)',
                    },
                ],
            }),
            nivel(2, 'L142;L132;L134;L136;L138;L148;L150;L152', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 5,
                    perAttackRoll: true,
                    bonus: 2,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        duration: 'ataque',
                        condition: 'nos dois primeiros golpes (L138; L142)',
                    }),
                ],
                resource: [energiaPorGolpe(4, 'até 4 pontos por execução (L142; L148)')],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L132)',
                    },
                ],
            }),
            nivel(3, 'L144;L132;L134;L136;L138;L148;L150;L152', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 5,
                    perAttackRoll: true,
                    bonus: 2,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('', {
                        flat: 1,
                        type: 'Trovejante',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        duration: 'ataque',
                        condition: 'nos dois primeiros golpes (L138; L144)',
                    }),
                ],
                resource: [energiaPorGolpe(4, 'até 4 pontos por execução (L144; L148)')],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L132)',
                    },
                ],
            }),
            nivel(4, 'L146;L132;L134;L136;L138;L148;L150;L152', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    count: 5,
                    perAttackRoll: true,
                    bonus: 2,
                },
                damage: [
                    dmg('1d8', {
                        type: 'Cortante',
                        when: 'acerto',
                    }),
                    dmg('', {
                        flat: 2,
                        type: 'Trovejante',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('vantagem-acerto', 1, {
                        duration: 'ataque',
                        condition: 'nos dois primeiros golpes (L138; L146)',
                    }),
                ],
                resource: [energiaPorGolpe(4, 'até 4 pontos por execução (L146; L148)')],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L132)',
                    },
                ],
            }),
        ],
    }),
    /* 3º Estilo: Enxame de Relâmpagos (área, Esquiva CD 13 + DEX; N1 é lacuna). */
    forma({
        ordinal: 3,
        itemKey: 'trovao.3',
        name: 'Enxame de Relâmpagos',
        nameJp: 'San no Kata - Shūbun Seirai',
        sheet: `${FILE}:L254-L280`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L272'),
            nivel(2, 'L260;L262;L264;L266;L268;L270;L274;L280', 'ataque-area', {
                cost: {
                    pdr: 5,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 13,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'metade',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('4d6', {
                        type: 'Cortante',
                        scope: 'area',
                        when: 'sempre',
                        perTarget: true,
                    }),
                ],
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                apply: [eletrocutado(5, 'falha-no-teste')],
                resource: [
                    recurso('Energia', {
                        gain: 8,
                        when: 'uso',
                        condition:
                            'uma única vez por execução, independentemente de quantos inimigos forem atingidos (L280)',
                    }),
                ],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L260)',
                    },
                ],
            }),
            nivel(3, 'L260;L262;L264;L266;L268;L270;L276;L280', 'ataque-area', {
                cost: {
                    pdr: 5,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 13,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'metade',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('5d6', {
                        type: 'Cortante',
                        scope: 'area',
                        when: 'sempre',
                        perTarget: true,
                    }),
                ],
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                apply: [eletrocutado(5, 'falha-no-teste')],
                resource: [
                    recurso('Energia', {
                        gain: 8,
                        when: 'uso',
                        condition: 'uma única vez por execução (L280)',
                    }),
                ],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L260)',
                    },
                ],
            }),
            nivel(4, 'L260;L262;L264;L266;L268;L270;L278;L280', 'ataque-area', {
                cost: {
                    pdr: 5,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 13,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'metade',
                        onFail: 'status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('7d6', {
                        type: 'Cortante',
                        scope: 'area',
                        when: 'sempre',
                        perTarget: true,
                    }),
                ],
                area: {
                    shape: 'circulo',
                    radius: 9,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: null,
                },
                apply: [eletrocutado(7, 'falha-no-teste')],
                resource: [
                    recurso('Energia', {
                        gain: 10,
                        when: 'uso',
                        condition: 'uma única vez por execução (L280)',
                    }),
                ],
                requires: [
                    {
                        kind: 'dex-minima',
                        value: '3 (L260)',
                    },
                ],
            }),
        ],
    }),
    /* 4º Estilo: Raio Distante, dois usos (Itens próprios com o mesmo groupKey). */
    forma({
        ordinal: 4,
        itemKey: 'trovao.4.1',
        groupKey: 'trovao.4',
        variantLabel: '1º Uso - Preparação Veloz',
        name: 'Raio Distante',
        nameJp: 'Shi no Kata - Enrai',
        sheet: `${FILE}:L284-L308`,
        maneuver: ESPECIAL,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L290;L296;L298;L300;L302;L304;L306;L308', 'ataque-extra', {
                cost: {
                    pdr: 2,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    extraAttacks: 1,
                },
                buff: [
                    buff('acerto', 3, {
                        duration: 'turno',
                        condition:
                            'Preparação Veloz: +3 em Acerto até o final do próximo turno (L300)',
                    }),
                    buff('dano-arma', -2, {
                        duration: 'turno',
                        condition:
                            'Sofre −2 no dano dos Ataques Padrão feitos com esse benefício, até o final do próximo turno (L300)',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 2,
                        when: 'uso',
                        condition: 'Energia gerada: +2 pontos (L308)',
                    }),
                ],
                unresolved:
                    n === 1
                        ? [
                              'L292: apenas uma modalidade do 4º Estilo por turno: regra entre os dois usos, sem campo próprio.',
                          ]
                        : [],
            })
        ),
    }),
    forma({
        ordinal: 4,
        itemKey: 'trovao.4.2',
        groupKey: 'trovao.4',
        variantLabel: '2º Uso - Quatro Raios',
        name: 'Raio Distante',
        nameJp: 'Shi no Kata - Enrai',
        sheet: `${FILE}:L284-L326`,
        maneuver: ATAQUE,
        levelsShared: true,
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L310;L312;L314;L316;L318;L320;L322;L324;L326', 'ataque-multiplo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                    count: 4,
                    perAttackRoll: true,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('2d6', {
                        type: 'Trovejante',
                        scope: 'alvo',
                        when: 'falha-no-teste',
                    }),
                ],
                range: {
                    m: 10,
                    target: 'inimigo',
                },
                resource: [
                    energiaPorGolpe(
                        4,
                        '+1 para cada raio que atingir, máximo de 4 por execução (L320)'
                    ),
                ],
                unresolved: [
                    'L314: quatro raios distribuídos entre até dois inimigos: alvos múltiplos por Forma não têm campo.',
                    'L322: Eletrocutado atingido por pelo menos dois raios perde a resistência a Dano Cortante das técnicas do praticante por 2 turnos: resistência não tipada; não remove imunidades (L324).',
                ],
            })
        ),
    }),
    /* 5º Estilo: Relâmpago Caloroso (Única, sem rolagem de Acerto). */
    forma({
        ordinal: 5,
        itemKey: 'trovao.5',
        name: 'Relâmpago Caloroso',
        nameJp: 'Go no Kata - Netsu Kairai',
        sheet: `${FILE}:L330-L360`,
        maneuver: UNICA,
        levels: [
            nivel(1, 'L336;L338;L340;L348', 'ataque', {
                cost: {
                    pdr: 2,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('esquiva', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'Esquiva do alvo, por 2 turnos; não acumula (L340; L348)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'Bloqueio do alvo, por 2 turnos; não acumula (L340; L348)',
                    }),
                ],
            }),
            nivel(2, 'L336;L338;L340;L342;L348', 'ataque', {
                cost: {
                    pdr: 3,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('esquiva', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L342)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L342)',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 2,
                        when: 'uso',
                        condition: '+2 pontos (L342)',
                    }),
                ],
            }),
            nivel(3, 'L336;L338;L340;L344;L348', 'ataque', {
                cost: {
                    pdr: 4,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('esquiva', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L344)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L344)',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 4,
                        when: 'uso',
                        condition: '+4 pontos (L344)',
                    }),
                ],
            }),
            nivel(4, 'L336;L338;L340;L346;L348', 'ataque', {
                cost: {
                    pdr: 4,
                },
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'sempre',
                    }),
                ],
                buff: [
                    buff('esquiva', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L346)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'mantém o efeito do Nível 1 (L346)',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 4,
                        when: 'uso',
                        condition: '+4 pontos (L346)',
                    }),
                ],
                apply: [eletrocutado(5, 'acerto')],
            }),
        ],
        unresolved: [
            'L350-L360: Sinergia entre Respirações (+1 de dano por ponto de CAR do praticante, uma vez por aliado compatível e por ativação): o dano do aliado e a lista de Respirações compatíveis não têm campo de dano tipado.',
        ],
    }),
    /* 6º Estilo: Impacto Luminoso, dois usos (Itens próprios com o mesmo groupKey). */
    forma({
        ordinal: 6,
        itemKey: 'trovao.6.1',
        groupKey: 'trovao.6',
        variantLabel: '1º Uso - Turbilhão de Trovões',
        name: 'Impacto Luminoso',
        nameJp: 'Roku no Kata - Dengou Raigou',
        sheet: `${FILE}:L364-L414`,
        maneuver: ESPECIAL,
        levels: [
            nivel(1, 'L370;L374;L376;L378;L380;L382;L386;L394;L396', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 6,
                        when: 'uso',
                        condition: '+6 pela ativação, independentemente do Nível (L396)',
                    }),
                ],
                unresolved: [
                    'L394: Esquiva ou Bloqueio à escolha do alvo: o teste tipado é Esquiva; a escolha de Bloqueio não tem campo.',
                ],
            }),
            nivel(2, 'L370;L374;L376;L378;L380;L382;L388;L394;L396', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('2d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 6,
                        when: 'uso',
                        condition: '+6 pela ativação, independentemente do Nível (L396)',
                    }),
                ],
                unresolved: [
                    'L394: Esquiva ou Bloqueio à escolha do alvo: o teste tipado é Esquiva; a escolha de Bloqueio não tem campo.',
                ],
            }),
            nivel(3, 'L370;L374;L376;L378;L380;L382;L390;L394;L396', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('3d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 6,
                        when: 'uso',
                        condition: '+6 pela ativação, independentemente do Nível (L396)',
                    }),
                ],
                unresolved: [
                    'L394: Esquiva ou Bloqueio à escolha do alvo: o teste tipado é Esquiva; a escolha de Bloqueio não tem campo.',
                ],
            }),
            nivel(4, 'L370;L374;L376;L378;L380;L382;L392;L394;L396', 'ataque-teste-alvo', {
                cost: {
                    pdr: 4,
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 12,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('4d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 6,
                        when: 'uso',
                        condition: '+6 pela ativação, independentemente do Nível (L396)',
                    }),
                ],
                unresolved: [
                    'L394: Esquiva ou Bloqueio à escolha do alvo: o teste tipado é Esquiva; a escolha de Bloqueio não tem campo.',
                ],
            }),
        ],
        unresolved: [
            'L398-L400: esferas permanecem até serem disparadas ou até o fim do combate, e não se cria outro Turbilhão com esferas ativas: estoque de esferas não tem campo.',
            'L402-L414: Reação Especial Deflexão (após atingir inimigo com esfera; Acerto oposto neutraliza o ataque): reação de Forma secundária não tipada; Kekkijutsus só com autorização do Mestre.',
        ],
    }),
    forma({
        ordinal: 6,
        itemKey: 'trovao.6.2',
        groupKey: 'trovao.6',
        variantLabel: '2º Uso - Turbilhão Instantâneo',
        name: 'Impacto Luminoso',
        nameJp: 'Roku no Kata - Dengou Raigou',
        sheet: `${FILE}:L416-L434`,
        maneuver: ATAQUE,
        levels: [
            nivel(1, 'L382;L386;L418;L420;L422;L424;L426;L428;L430;L432;L434', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                    count: 5,
                    perAttackRoll: true,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 14,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('1d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 7,
                        when: 'uso',
                        condition: 'uma vez por execução (L430)',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '15 pontos de Energia (L420)',
                    },
                ],
            }),
            nivel(2, 'L382;L388;L418;L420;L422;L424;L426;L428;L430;L432;L434', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                    count: 5,
                    perAttackRoll: true,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 14,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('2d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 7,
                        when: 'uso',
                        condition: 'uma vez por execução (L430)',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '15 pontos de Energia (L420)',
                    },
                ],
            }),
            nivel(3, 'L382;L390;L418;L420;L422;L424;L426;L428;L430;L432;L434', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                    count: 5,
                    perAttackRoll: true,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 14,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('3d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 7,
                        when: 'uso',
                        condition: 'uma vez por execução (L430)',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '15 pontos de Energia (L420)',
                    },
                ],
            }),
            nivel(4, 'L382;L392;L418;L420;L422;L424;L426;L428;L430;L432;L434', 'ataque-multiplo', {
                cost: {
                    pdr: 5,
                    extras: [extra('exaustao', 1, 'apos-execucao')],
                },
                attack: {
                    roll: 'teste-alvo',
                    vs: 'esquiva',
                    count: 5,
                    perAttackRoll: true,
                },
                test: teste(
                    'ESQUIVA',
                    {
                        base: 14,
                        attrs: ['DEX'],
                    },
                    {
                        onSuccess: 'evita',
                        onFail: 'dano',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                damage: [
                    dmg('1d6', {
                        type: 'Trovejante',
                        when: 'falha-no-teste',
                    }),
                    dmg('4d6', {
                        type: 'Cortante',
                        when: 'falha-no-teste',
                    }),
                ],
                resource: [
                    recurso('Energia', {
                        gain: 7,
                        when: 'uso',
                        condition: 'uma vez por execução (L430)',
                    }),
                ],
                requires: [
                    {
                        kind: 'recurso-minimo',
                        value: '15 pontos de Energia (L420)',
                    },
                ],
            }),
        ],
        unresolved: [
            'L424: as esferas podem ser distribuídas entre até dois inimigos: alvos múltiplos por execução não têm campo.',
            'L420: não ter esferas ativas do 1º Uso: estado de esferas não tipado.',
            'L426: Esquiva ou Bloqueio contra CD 14 + DEX: o teste tipado é Esquiva; a escolha de Bloqueio não tem campo.',
        ],
    }),
    /* 7º Estilo: Deus do Trovão Flamejante (uma vez por combate; N1 e N2 são lacunas). */
    forma({
        ordinal: 7,
        itemKey: 'trovao.7',
        name: 'Deus do Trovão Flamejante',
        nameJp: 'Shichi no Kata - Honoikazuchi no Kami',
        sheet: `${FILE}:L454-L504`,
        maneuver: TODAS_EXCETO_REACAO,
        levels: [
            gap(1, 'L482'),
            gap(2, 'L484'),
            nivel(
                3,
                'L456;L460;L462;L464;L466;L468;L470;L472;L474;L476;L478;L480;L486;L490;L492;L494',
                'ataque',
                {
                    cost: {
                        pdr: 7,
                        extras: [extra('exaustao', 1, 'apos-execucao')],
                    },
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        advantage: true,
                    },
                    damage: [
                        ARMA_PRIMEIRO_GOLPE,
                        dmg('3d6', {
                            type: 'Cortante',
                            when: 'acerto',
                        }),
                        dmg('1d6', {
                            type: 'Trovejante',
                            when: 'acerto',
                            perUnit: porEnergia(3, 12),
                        }),
                        dmg('1d6', {
                            type: 'indefinido',
                            scope: 'self',
                            when: 'sempre',
                            ignoresResistance: true,
                        }),
                    ],
                    move: {
                        distance: 12,
                        noOA: true,
                    },
                    resource: [
                        recurso('Energia', {
                            spendAll: true,
                            when: 'uso',
                            condition: 'consome toda a Energia declarada antes da execução (L470)',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'nivel-respiracao',
                            value: '3 (L460)',
                        },
                        {
                            kind: 'recurso-minimo',
                            value: '15 pontos de Energia (L472)',
                        },
                    ],
                    limits: {
                        perCombat: 1,
                    },
                    unresolved: [
                        'L486: a perda de 1d6 PDV é dano a si mesmo sem tipo; a regra de não reduzir por Resistência a Dano é tipada, o tipo não.',
                    ],
                }
            ),
            nivel(
                4,
                'L456;L460;L462;L464;L466;L468;L470;L472;L474;L476;L478;L480;L488;L490;L492;L494',
                'ataque',
                {
                    cost: {
                        pdr: 7,
                        extras: [extra('exaustao', 1, 'apos-execucao')],
                    },
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        advantage: true,
                    },
                    damage: [
                        ARMA_PRIMEIRO_GOLPE,
                        dmg('4d6', {
                            type: 'Cortante',
                            when: 'acerto',
                        }),
                        dmg('1d6', {
                            type: 'Trovejante',
                            when: 'acerto',
                            perUnit: porEnergia(3, 16),
                        }),
                        dmg('1d4', {
                            type: 'indefinido',
                            scope: 'self',
                            when: 'sempre',
                            ignoresResistance: true,
                        }),
                    ],
                    move: {
                        distance: 12,
                        noOA: true,
                    },
                    resource: [
                        recurso('Energia', {
                            spendAll: true,
                            when: 'uso',
                            condition: 'consome toda a Energia declarada antes da execução (L470)',
                        }),
                    ],
                    requires: [
                        {
                            kind: 'nivel-respiracao',
                            value: '4 (L460)',
                        },
                        {
                            kind: 'recurso-minimo',
                            value: '15 pontos de Energia (L472)',
                        },
                    ],
                    limits: {
                        perCombat: 1,
                    },
                    unresolved: [
                        'L488: a perda de 1d4 PDV é dano a si mesmo sem tipo; a regra de não reduzir por Resistência a Dano é tipada, o tipo não.',
                    ],
                }
            ),
        ],
        unresolved: [
            'L496-L502: Interação com Overpower (executar o 7º Estilo durante a Sobrecarga consome a Energia, encerra a Sobrecarga e não soma Exaustão): interação com o estado não tipada.',
            'L460: o requisito de Nível 3 vale para o 7º Estilo; Mestre de Uma Coisa Só pode aprendê-lo ao Nível 3 (L462): regra de especialização, sem campo.',
        ],
    }),
];
/* Combos: a Respiração do Trovão não tem combinação de Formas na ficha. */
export const COMBOS = [];
