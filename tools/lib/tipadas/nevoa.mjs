/**
 * Respiração da Névoa, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Névoa.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. SAB (atributo nas regras, fora do ATTRS do contrato: FOR, DEX, VIT, FDV, CAR) não é tipado: o valor
 * fixo do bônus fica no plano e o atributo vai para pendência. Combinações são combos (passos), como na ficha.
 */
import {
    buff,
    combo,
    dmg,
    forma,
    gap,
    manobra,
    nivel,
    passiva,
    recurso,
    status,
    teste,
} from './base.mjs';
export const KEY = 'nevoa';
export const FILE = 'Respiração da Névoa.md';
/** Linhas que não viram Item: frontmatter, introdução e histórico de revisões (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 21,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Névoa',
    },
    {
        from: 22,
        to: 36,
        kind: 'introducao',
        title: 'Introdução da Respiração da Névoa',
    },
    {
        from: 273,
        to: 277,
        kind: 'notas',
        title: 'Histórico de Revisões',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Véu Nebuloso',
        sheet: `${FILE}:L39-L51`,
        kind: 'passiva',
        order: 1,
        src: 'L43;L45;L47;L49;L51',
        states: [
            {
                name: 'Véu Nebuloso',
                effects: [
                    buff('acerto', -2, {
                        target: 'alvo',
                        duration: 'enquanto-area',
                        stacking: 'nao-acumula',
                        condition:
                            'atacante ou alvo dentro da névoa, ou a linha de ataque atravessa a nuvem; o praticante não sofre a própria névoa (L47); só a maior penalidade (L49)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L45: a névoa surge ao ativar a Forma, sem ação, teste ou PDR; raio de 4,5 m centrado na execução e duração até o início do próximo turno: a nuvem não tem campo de área no contrato (pendência).',
            'L49: a névoa não causa dano, não concede Invisibilidade e não impede ataques; errar não a desfaz: limites não tipados.',
            'L51: vento, calor e água não anulam a névoa automaticamente: interação ambiental depende da cena.',
        ],
    }),
    passiva({
        name: 'Instinto Nebuloso',
        sheet: `${FILE}:L55-L69`,
        kind: 'passiva',
        order: 2,
        src: 'L61;L63;L65;L67;L69',
        states: [
            {
                name: 'Instinto Nebuloso',
                effects: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'substitui',
                        minBreathingLevel: 1,
                        condition:
                            'Forma ofensiva: +2 em Acerto no Nível 1 e 2 (L61, L63); maior bônus fixo, sem somar (L69)',
                    }),
                    buff('acerto', 3, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'substitui',
                        minBreathingLevel: 3,
                        condition: 'Forma ofensiva: +3 em Acerto no Nível 3 (L65)',
                    }),
                    buff('acerto', 4, {
                        target: 'self',
                        duration: 'ataque',
                        stacking: 'substitui',
                        minBreathingLevel: 4,
                        condition: 'Forma ofensiva: +4 em Acerto no Nível 4 (L67)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L69: o bônus vale para cada rolagem de Forma ofensiva, inclusive contra vários alvos; Vantagem soma junto; Ataque Padrão isolado não recebe: a regra de escopo da passiva não tem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração da Névoa',
        sheet: `${FILE}:L255-L269`,
        kind: 'regra',
        order: 3,
        src: 'L257;L259;L261;L263;L265;L267;L269',
        unresolved: [
            'L263: Ciclone, Estigma, Reflexão e Colapso da Névoa não estão ativos nesta versão.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Céu Suspenso: Especial; próximo ataque +SAB + (0 a 3) de dano, uma vez; SAB não tipado. */
    forma({
        ordinal: 1,
        itemKey: 'nevoa.1',
        name: 'Céu Suspenso',
        nameJp: 'Ichi no Kata - Suiten Tōgasumi',
        sheet: `${FILE}:L73-L90`,
        maneuver: ESPECIAL,
        unresolved: [
            'L88: o bônus dura até o fim do próximo turno, é aplicado uma vez e não é consumido se o ataque errar: duração e consumo de bônus de dano não têm campo.',
        ],
        levels: [
            ['L80', 1, 0],
            ['L82', 1, 1],
            ['L84', 2, 2],
            ['L86', 2, 3],
        ].map(([line, pdr, bonus], i) =>
            nivel(i + 1, `${line};L78;L88;L90`, 'dano-proximo-ataque', {
                cost: {
                    pdr,
                },
                damage: [
                    dmg('', {
                        type: 'indefinido',
                        flat: bonus,
                        attrs: ['SAB'],
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                unresolved: [],
            })
        ),
    }),
    /* 2ª Névoa de Oito Camadas: Ataque; 3d6 a 6d6 Cortante + dano normal da arma uma vez; 3 PDR. */
    forma({
        ordinal: 2,
        itemKey: 'nevoa.2',
        name: 'Névoa de Oito Camadas',
        nameJp: 'Ni no Kata - Yaekasumi',
        sheet: `${FILE}:L94-L111`,
        maneuver: ATAQUE,
        uncertain: [
            'L109: os oito cortes são a execução narrativa de um único ataque mecânico: não são oito impactos para dano ou status.',
        ],
        levels: [
            ['L101', '3d6'],
            ['L103', '4d6'],
            ['L105', '5d6'],
            ['L107', '6d6'],
        ].map(([line, die], i) =>
            nivel(i + 1, `${line};L99;L109;L111`, 'ataque', {
                cost: {
                    pdr: 3,
                },
                attack: {
                    roll: 'acerto',
                },
                damage: [
                    dmg(die, {
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                    dmg('', {
                        type: 'da-arma',
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: {
                            mode: 'soma',
                            multiplier: 1,
                            attrsBefore: [],
                        },
                    }),
                ],
            })
        ),
    }),
    /* 3ª Expansão de Névoa: Reação; reduz um ataque recebido em 1d6 (+ Nível de Exterminador; + SAB nos níveis 3 e 4). */
    forma({
        ordinal: 3,
        itemKey: 'nevoa.3',
        name: 'Expansão de Névoa',
        nameJp: 'San no Kata - Kasan no Shibuki',
        sheet: `${FILE}:L115-L134`,
        maneuver: REACAO,
        uncertain: [
            'L130: a redução é aplicada antes de decidir a anulação total (redução igual ou maior que o dano anula o ataque): decisão de Defesa não tipada.',
        ],
        levels: [
            ['L122', 3, 'Nível de Exterminador (L122)'],
            ['L124', 3, 'Nível de Exterminador (L124)'],
            ['L126', 3, 'Nível de Exterminador e SAB (L126)'],
            ['L128', 3, 'Nível de Exterminador e SAB (L128)'],
        ].map(([line, pdr, somas], i) =>
            nivel(i + 1, `${line};L130;L132;L134`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('rd', 0, {
                        dice: '1d6',
                        target: 'self',
                        duration: 'reacao',
                        condition: `redução de um ataque recebido (dano passível de redução); + ${somas} (não tipado)`,
                    }),
                ],
                unresolved: [
                    `${line}: soma com ${somas}: o Nível de Exterminador e o SAB não têm campo de atributo no contrato.`,
                ],
            })
        ),
    }),
    /* 4ª Corte de Advecção: Especial; avança 3 m; Vantagem na primeira rolagem do turno; 1d6 a 4d6 Cortante. */
    forma({
        ordinal: 4,
        itemKey: 'nevoa.4',
        name: 'Corte de Advecção / Flecha Neblinada',
        nameJp: 'Shi no Kata - Iryūgiri',
        sheet: `${FILE}:L138-L155`,
        maneuver: ESPECIAL,
        levels: [
            ['L145', 2, '1d6'],
            ['L147', 2, '2d6'],
            ['L149', 3, '3d6'],
            ['L151', 3, '4d6'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L143;L153;L155`, 'utilidade', {
                cost: {
                    pdr,
                },
                buff: [
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'nao-acumula',
                        condition:
                            'primeira rolagem elegível do turno; não passa para outro ataque se falhar (L153)',
                    }),
                ],
                damage: [
                    dmg(die, {
                        type: 'Cortante',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                move: {
                    distance: 3,
                    noOA: false,
                },
            })
        ),
    }),
    /* 5ª Mar de Nuvens Neblinadas: Ataque; até 3 alvos; 3d6 a 6d6 Cortante cada; movimento de 3 m sem Ataques de Oportunidade. */
    forma({
        ordinal: 5,
        itemKey: 'nevoa.5',
        name: 'Mar de Nuvens Neblinadas',
        nameJp: 'Go no Kata - Kaun no Umi',
        sheet: `${FILE}:L159-L178`,
        maneuver: ATAQUE,
        levels: [
            ['L166', 3, '3d6'],
            ['L168', 3, '4d6'],
            ['L170', 4, '5d6'],
            ['L172', 5, '6d6'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L164;L174;L176;L178`, 'ataque-multiplo', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    count: 3,
                    perAttackRoll: true,
                },
                damage: [
                    dmg(die, {
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                move: {
                    distance: 3,
                    noOA: true,
                },
                unresolved: [
                    'L174: uma rolagem de Acerto para cada inimigo escolhido (até 3): o contrato tem count fixo; alvos escolhidos e nuvem de 6 m (L178) não são tipados.',
                ],
            })
        ),
    }),
    /* 6ª Névoa sob o Luar: Completa; cone de 6 m; 4d6 a 8d6 Cortante por alvo; rolagem contra cada alvo. */
    forma({
        ordinal: 6,
        itemKey: 'nevoa.6',
        name: 'Névoa sob o Luar',
        nameJp: 'Roku no Kata - Tsuki no Kashō',
        sheet: `${FILE}:L182-L201`,
        maneuver: COMPLETA,
        levels: [
            ['L189', 4, '4d6'],
            ['L191', 5, '5d6'],
            ['L193', 6, '6d6'],
            ['L195', 7, '8d6'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L187;L197;L199;L201`, 'ataque-area', {
                cost: {
                    pdr,
                },
                area: {
                    shape: 'cone',
                    radius: null,
                    length: 6,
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
                        type: 'Cortante',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
            })
        ),
    }),
    /* 7ª Neblina (Oboro): Especial; N1 não é possível; +2 a +4 em Esquiva; Vantagem no primeiro ataque do turno. */
    forma({
        ordinal: 7,
        itemKey: 'nevoa.7',
        name: 'Neblina (Oboro)',
        nameJp: 'Shichi no Kata - Oboro',
        sheet: `${FILE}:L205-L226`,
        maneuver: ESPECIAL,
        levels: [
            gap(1, 'L212'),
            nivel(2, 'L214;L210;L220;L222;L224;L226', 'utilidade', {
                cost: {
                    pdr: 4,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition: 'enquanto Oboro durar (L214, L220)',
                    }),
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque ofensivo de cada turno (L226)',
                    }),
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'substitui',
                        condition:
                            'inimigo que ataca o praticante dentro da nuvem: substitui o -2 do Véu (L222)',
                    }),
                ],
                move: {
                    distance: 3,
                    noOA: false,
                },
                unresolved: [
                    'L224: nova reposicionação de 3 m no turno seguinte, sem gastar ação: segunda movimentação não tipada.',
                ],
            }),
            nivel(3, 'L216;L210;L220;L222;L224;L226', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('esquiva', 3, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition: 'enquanto Oboro durar (L216, L220)',
                    }),
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque ofensivo de cada turno (L226)',
                    }),
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'substitui',
                        condition:
                            'inimigo que ataca o praticante dentro da nuvem: substitui o -2 do Véu (L222)',
                    }),
                ],
                move: {
                    distance: 3,
                    noOA: false,
                },
                unresolved: [
                    'L224: nova reposicionação de 3 m no turno seguinte, sem gastar ação: segunda movimentação não tipada.',
                ],
            }),
            nivel(4, 'L218;L210;L220;L222;L224;L226', 'utilidade', {
                cost: {
                    pdr: 6,
                },
                area: {
                    shape: 'circulo',
                    radius: 6,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('esquiva', 4, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        condition: 'enquanto Oboro durar (L218, L220)',
                    }),
                    buff('vantagem-acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'primeiro ataque ofensivo de cada turno (L226)',
                    }),
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'substitui',
                        condition:
                            'inimigo que ataca o praticante dentro da nuvem: substitui o -2 do Véu (L222)',
                    }),
                ],
                move: {
                    distance: 3,
                    noOA: false,
                },
                unresolved: [
                    'L224: nova reposicionação de 3 m no turno seguinte, sem gastar ação: segunda movimentação não tipada.',
                ],
            }),
        ],
    }),
    /* 8ª Ofuscamento: Única; N1 não é possível; -3 em Acerto do inimigo contra o praticante e um aliado, por 3 turnos. */
    forma({
        ordinal: 8,
        itemKey: 'nevoa.8',
        name: 'Ofuscamento',
        nameJp: 'Hachi no Kata - Nandoku-ka',
        sheet: `${FILE}:L230-L251`,
        maneuver: UNICA,
        levels: [
            gap(1, 'L237'),
            nivel(2, 'L239;L235;L245;L247;L251', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'substitui',
                        condition:
                            'inimigo escolhido contra o praticante e o aliado escolhido (L239); não soma com Véu nem Oboro (L247)',
                    }),
                ],
                unresolved: [
                    'L239: Exaustão: o praticante e o aliado não recebem novos níveis de Exaustão durante o efeito: imunidade não tipada.',
                ],
            }),
            nivel(3, 'L241;L235;L245;L247;L251', 'utilidade', {
                cost: {
                    pdr: 5,
                },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'substitui',
                        condition:
                            'inimigo escolhido contra o praticante e o aliado escolhido (L239)',
                    }),
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition:
                            '+2 em Acerto contra o inimigo afetado (L241); não soma com Instinto Nebuloso (L247)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition:
                            '+2 em Acerto contra o inimigo afetado, pelas regras de acúmulo da mesa (L247)',
                    }),
                ],
                unresolved: [
                    'L239: Exaustão: o praticante e o aliado não recebem novos níveis de Exaustão durante o efeito: imunidade não tipada.',
                ],
            }),
            nivel(4, 'L243;L235;L245;L247;L249;L251', 'utilidade', {
                cost: {
                    pdr: 6,
                },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'substitui',
                        condition:
                            'inimigo escolhido contra o praticante e o aliado escolhido (L239)',
                    }),
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: '+2 em Acerto contra o inimigo afetado (L241)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        condition: '+2 em Acerto contra o inimigo afetado (L241)',
                    }),
                ],
                unresolved: [
                    'L243: Acertos Críticos do inimigo escolhido contra o praticante ou aliado causam dano normal: regra de crítico por alvo não tem campo.',
                    'L249: a proteção de Nível 4 vale só contra o inimigo escolhido: escopo de proteção por alvo não tipado.',
                ],
            }),
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (combos) */
export const COMBOS = [
    combo({
        name: 'Combinação 1ª + 2ª',
        order: 1,
        sheet: `${FILE}:L257-L259`,
        steps: [
            {
                form: 'nevoa.1',
                role: 'primeira',
                note: '',
            },
            {
                form: 'nevoa.2',
                role: 'segunda',
                note: '',
            },
        ],
        unresolved: [
            'L259: combinação possível quando as ações e o PDR estão disponíveis; a Ação Completa consome Movimento e Ataque.',
        ],
    }),
    combo({
        name: 'Combinação 4ª + 2ª',
        order: 2,
        sheet: `${FILE}:L257-L259`,
        steps: [
            {
                form: 'nevoa.4',
                role: 'primeira',
                note: '',
            },
            {
                form: 'nevoa.2',
                role: 'segunda',
                note: '',
            },
        ],
        unresolved: ['L259: combinação possível quando as ações e o PDR estão disponíveis.'],
    }),
    combo({
        name: 'Combinação 7ª + 2ª',
        order: 3,
        sheet: `${FILE}:L257-L259`,
        steps: [
            {
                form: 'nevoa.7',
                role: 'primeira',
                note: '',
            },
            {
                form: 'nevoa.2',
                role: 'segunda',
                note: '',
            },
        ],
        unresolved: ['L259: combinação possível quando as ações e o PDR estão disponíveis.'],
    }),
    combo({
        name: 'Combinação 7ª + 5ª',
        order: 4,
        sheet: `${FILE}:L257-L259`,
        steps: [
            {
                form: 'nevoa.7',
                role: 'primeira',
                note: '',
            },
            {
                form: 'nevoa.5',
                role: 'segunda',
                note: '',
            },
        ],
        unresolved: ['L259: combinação possível quando as ações e o PDR estão disponíveis.'],
    }),
];
