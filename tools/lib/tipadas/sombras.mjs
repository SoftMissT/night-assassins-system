/**
 * Respiração das Sombras, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração das Sombras.md (Lote 1
 * do Patch 2). Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram
 * nas linhas do próprio nível. Pergaminhos não estão na ficha: a regra da Lua vale por decisão do operador e fica em
 * plans/lotes/recursos-sombras.md, fora deste builder.
 */
import {
    buff,
    dmg,
    forma,
    gap,
    manobra,
    nivel,
    passiva,
    patamar,
    perda,
    recursoPassiva,
    ganho,
    status,
    teste,
} from './base.mjs';

export const KEY = 'sombras';
export const FILE = 'Respiração das Sombras.md';

/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração das Sombras',
    },
    {
        from: 12,
        to: 27,
        kind: 'introducao',
        title: 'Introdução da Respiração das Sombras',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);

/* ------------------------------------------------------------------ passivas */

/** Almas: patamares cumulativos (1 a 5 almas). Limite CAR + Nível de Respiração não tem campo numérico (cap null). */
const ALMAS_TIERS = [
    patamar(1, {
        buff: [
            buff('acerto', 1, {
                target: 'self',
                duration: 'enquanto-acumulo',
                stacking: 'soma',
                condition: 'ataques e técnicas da Respiração das Sombras (L240)',
            }),
        ],
        note: '1 Inimigo: +1 em Acerto com ataques e técnicas da Respiração das Sombras (L240).',
    }),
    patamar(2, {
        note: '2 Inimigos: +1 de CAR permanente, respeitando o limite de características (L242). CAR não é stat de buff no contrato: pendência.',
    }),
    patamar(3, {
        damage: [
            dmg('', {
                flat: 2,
                type: 'indefinido',
                scope: 'proximo-ataque',
                when: 'acerto',
            }),
        ],
        note: '3 Inimigos: +2 de dano no primeiro ataque bem-sucedido de cada turno (L244).',
    }),
    patamar(4, {
        note: '4 Inimigos: a 5ª Forma passa a acrescentar CAR ao dano adicional, até +2, substituindo o +2 do 3º patamar quando utilizado (L246). Substituição não tipada.',
    }),
    patamar(5, {
        note: '5 Inimigos ou mais: o Buraco Negro recebe +1d4 de Concussão por Alma acumulada, incluindo as quatro primeiras (L248). Dado por unidade sem campo.',
    }),
];

export const PASSIVAS = [
    passiva({
        name: 'Ceifador das Trevas',
        nameJp: 'Dāku Rīpā',
        sheet: 'L228-L270',
        kind: 'passiva',
        order: 1,
        src: 'L232;L234;L236;L240;L242;L244;L246;L248;L252;L254;L260;L262;L264;L266;L268;L270',
        unresolved: [
            'L232: requisito de Nível 3 de Personagem: a passiva não tem campo de requisito de personagem.',
            'L236 e L252: limite de almas = CAR atual + Nível de Respiração atual: o teto depende de atributos; cap fica null e o cálculo é pendência.',
            'L242: +1 de CAR permanente: CAR não é stat de BUFF_STATS.',
            'L246: a 5ª Forma passa a somar CAR (máx. +2) ao dano adicional e substitui o +2 do 3º patamar: substituição de benefício não tipada.',
            'L248: +1d4 de Concussão por Alma no Buraco Negro: dado por unidade sem campo no contrato.',
            'L260: uma eliminação por combate concede alma: limite por combate não tem campo no ganho.',
            'L262: somente adversários relevantes, efetivamente enfrentados, concedem alma; criaturas invocadas para benefício não contam: seleção de alvo não tipada.',
        ],
        resources: [
            recursoPassiva({
                name: 'Almas Ceifadas',
                unit: 'alma',
                cap: null,
                gains: [
                    ganho('uso', 1, {
                        condition:
                            'ao finalizar um inimigo com o Buraco Negro (7ª Forma); no máximo uma por combate (L234, L260)',
                    }),
                ],
                losses: [],
                tiers: ALMAS_TIERS,
                clearsAt: '',
            }),
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração das Sombras',
        sheet: 'L275-L301',
        kind: 'regra',
        order: 2,
        src: 'L277;L279;L281;L283;L285;L287;L289;L291;L293;L295;L297;L299;L301',
        unresolved: [
            'L277: apenas uma entre a 3ª, 5ª e 6ª Formas fica ativa; ativar outra encerra a anterior: exclusão mútua não tipada.',
            'L279: teto dos dados de fortalecimento (+1d4, +1d6, +2d4, +2d6 por Nível). Os dados das Formas já respeitam esse teto; a regra em si não tem campo.',
            'L289: Desequilibrado aplica −2 na próxima Defesa: consumo da penalidade não tem campo.',
            'L295: Escuridão não concede Invisibilidade, Inalvejável nem Furtividade automaticamente: negação, sem efeito tipado.',
            'L301: reações limitadas a uma por rodada, salvo exceção das regras do sistema: limite genérico não tipado nesta Respiração.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */

export const FORMAS = [
    /* 1ª Escuridão Eterna: Única; área de 4,5 m por 2 turnos; +Acerto e +Esquiva por Nível. */
    forma({
        ordinal: 1,
        itemKey: 'sombras.1',
        name: 'Escuridão Eterna',
        nameJp: 'Ichi no Kata - Eien no Yami',
        sheet: `${FILE}:L28-L48`,
        maneuver: UNICA,
        levels: [
            nivel(1, 'L36;L34;L44;L46;L48', 'utilidade', {
                cost: { pdr: 2 },
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'contra inimigos dentro da área (L36)',
                    }),
                ],
                unresolved: [
                    'L46: a escuridão não concede Invisibilidade nem Furtividade automaticamente: negação, sem efeito tipado.',
                ],
            }),
            nivel(2, 'L38;L34;L44;L46;L48', 'utilidade', {
                cost: { pdr: 2 },
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'contra inimigos dentro da área (L38)',
                    }),
                    buff('esquiva', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
            nivel(3, 'L40;L34;L44;L46;L48', 'utilidade', {
                cost: { pdr: 3 },
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'contra inimigos dentro da área (L40)',
                    }),
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
            nivel(4, 'L42;L34;L44;L46;L48', 'utilidade', {
                cost: { pdr: 4 },
                area: {
                    shape: 'circulo',
                    radius: 4.5,
                    length: null,
                    maxTargets: null,
                    includesAllies: false,
                    turns: 2,
                },
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'contra inimigos dentro da área (L42)',
                    }),
                    buff('esquiva', 3, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                    }),
                ],
            }),
        ],
    }),
    /* 2ª Assassinato nas Sombras: Reação; ataque com 1d6 a 2d8 + DEX de Cortante; uma vez por rodada. */
    forma({
        ordinal: 2,
        itemKey: 'sombras.2',
        name: 'Assassinato nas Sombras',
        nameJp: 'Ni no Kata - Shadō Māda',
        sheet: `${FILE}:L52-L74`,
        maneuver: REACAO,
        unresolved: [
            'L60: gatilho da Reação (inimigo adjacente que se afasta sem Desengajar, ou que ataca outro adjacente): gatilho de Reação não tem campo.',
            'L74: a técnica não interrompe automaticamente a ação do inimigo: sem campo de interrupção.',
        ],
        levels: [
            nivel(1, 'L62;L58;L60;L70;L72;L74', 'ataque', {
                cost: { pdr: 1 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [
                    dmg('1d6', {
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                limits: { perRound: 1 },
            }),
            nivel(2, 'L64;L58;L60;L70;L72;L74', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [
                    dmg('1d8', {
                        attrs: ['DEX'],
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                limits: { perRound: 1 },
            }),
            nivel(3, 'L66;L58;L60;L70;L72;L74', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [
                    dmg('2d6', {
                        attrs: ['DEX'],
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                limits: { perRound: 1 },
            }),
            nivel(4, 'L68;L58;L60;L70;L72;L74', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [
                    dmg('2d8', {
                        attrs: ['DEX'],
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                limits: { perRound: 1 },
            }),
        ],
    }),
    /* 3ª Dança das Lâminas: Especial; duplicata com dado de Cortante no primeiro Ataque Padrão de cada turno. */
    forma({
        ordinal: 3,
        itemKey: 'sombras.3',
        name: 'Dança das Lâminas',
        nameJp: 'San no Kata - Burēdo Dansu',
        sheet: `${FILE}:L78-L102`,
        maneuver: ESPECIAL,
        unresolved: [
            'L94 e L96: duração de 2 turnos (incluindo a ativação) e "uma duplicata ativa": o estado da sombra não tem campo.',
            'L100: o dano adicional vale uma vez por turno, sem multiplicar por golpes: limite de dano por turno não tem campo.',
            'L102 e L277: não acumula com a 5ª ou a 6ª Forma (apenas uma fortalecimento ofensivo fica ativa): exclusão mútua não tipada.',
        ],
        levels: [
            nivel(1, 'L86;L84;L98;L100;L102', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [
                    dmg('1d4', {
                        type: 'Cortante',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
            }),
            nivel(2, 'L88;L84;L98;L100;L102', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [
                    dmg('1d6', {
                        type: 'Cortante',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
            }),
            nivel(3, 'L90;L84;L98;L100;L102', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [
                    dmg('2d4', {
                        type: 'Cortante',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
            }),
            nivel(4, 'L92;L84;L98;L100;L102', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [
                    dmg('2d6', {
                        type: 'Cortante',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                unresolved: [
                    'L92: o Nível 4 também acompanha Técnicas de Ataque contra um único alvo: escopo de técnica não tipado.',
                ],
            }),
        ],
    }),
    /* 4ª Medo do Escuro: Especial; teste de SAB contra CD 10 + CAR; Custo Fixo de 3 PDR; Amedrontado na falha. */
    forma({
        ordinal: 4,
        itemKey: 'sombras.4',
        name: 'Medo do Escuro',
        nameJp: 'Shi no Kata - Kyōfu no Yami',
        sheet: `${FILE}:L104-L126`,
        maneuver: ESPECIAL,
        unresolved: [
            'L124: Acerto Crítico do praticante contra um alvo Amedrontado causa Atordoamento por 1 turno: vínculo entre a fonte do medo e o alvo não tem campo.',
            'L126: uma tentativa por inimigo durante cada combate: contador por alvo não tem campo; limits.perCombat não é usado.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L116;L114;L118;L120;L122;L124;L126', 'status-no-alvo', {
                cost: { pdr: 3 },
                range: { m: 9, target: 'inimigo' },
                requires: [
                    {
                        kind: 'estado-ativo',
                        value: 'ambiente escuro ou 1ª Forma (Escuridão Eterna) ativa (L114)',
                    },
                ],
                test: teste(
                    'SAB',
                    { base: 10, attrs: ['CAR'] },
                    {
                        onSuccess: 'nada',
                        onFail: 'status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('amedrontado', {
                        condition: 'falha-no-teste',
                        duration: { turns: null, until: 'proximo-turno' },
                    }),
                ],
            })
        ),
    }),
    /* 5ª Troca Mortal: Especial; +dado de Cortante (tipo da arma) no primeiro Ataque Padrão de cada turno, com PDV ao praticante. */
    forma({
        ordinal: 5,
        itemKey: 'sombras.5',
        name: 'Troca Mortal',
        nameJp: 'Go no Kata - Chimeiteki Kōkan',
        sheet: `${FILE}:L130-L154`,
        maneuver: ESPECIAL,
        unresolved: [
            'L146: duração de 2 turnos (incluindo a ativação): o dano de próximo ataque não tem campo de duração.',
            'L150: a perda de PDV não sofre redução e não constitui Dano de Ferida: tipada como dano a si mesmo sem redução; a exclusão de Dano de Ferida não tem campo.',
            'L154 e L277: não acumula com a 3ª ou a 6ª Forma (apenas uma fortalecimento ofensivo fica ativa): exclusão mútua não tipada.',
        ],
        levels: [
            nivel(1, 'L138;L136;L146;L148;L150;L152;L154', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [
                    dmg('1d4', {
                        type: 'da-arma',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                    dmg('1d4', {
                        type: 'indefinido',
                        scope: 'self',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                limits: { perCombat: 1 },
            }),
            nivel(2, 'L140;L136;L146;L148;L150;L152;L154', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [
                    dmg('1d6', {
                        type: 'da-arma',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                    dmg('1d4', {
                        type: 'indefinido',
                        scope: 'self',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                limits: { perCombat: 1 },
            }),
            nivel(3, 'L142;L136;L146;L148;L150;L152;L154', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [
                    dmg('2d4', {
                        type: 'da-arma',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'indefinido',
                        scope: 'self',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                limits: { perCombat: 1 },
            }),
            nivel(4, 'L144;L136;L146;L148;L150;L152;L154', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [
                    dmg('2d6', {
                        type: 'da-arma',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                    dmg('1d6', {
                        type: 'indefinido',
                        scope: 'self',
                        when: 'sempre',
                        ignoresResistance: true,
                    }),
                ],
                limits: { perCombat: 1 },
            }),
        ],
    }),
    /* 6ª Demônio Interior: Especial; CAR no dano do primeiro ataque bem-sucedido, −2 em Esquiva e Bloqueio. Nível 1 não é possível. */
    forma({
        ordinal: 6,
        itemKey: 'sombras.6',
        name: 'Demônio Interior',
        nameJp: 'Roku no Kata - Uchinaru Akuma',
        sheet: `${FILE}:L158-L182`,
        maneuver: ESPECIAL,
        unresolved: [
            'L178: o bônus de dano vale uma vez por turno e não se multiplica pela quantidade de ataques: sem campo de limite por turno.',
            'L182 e L277: não acumula com a 3ª ou a 5ª Forma (apenas uma fortalecimento ofensivo fica ativa): exclusão mútua não tipada.',
        ],
        levels: [
            gap(1, 'L166'),
            nivel(2, 'L168;L164;L174;L176;L178;L180;L182', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [
                    dmg('', {
                        attrs: ['CAR'],
                        type: 'indefinido',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('esquiva', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                ],
                limits: { perCombat: 1 },
                unresolved: [
                    'L168: o bônus de CAR no dano tem teto de +3: DAMAGE não tem campo de teto.',
                ],
            }),
            nivel(3, 'L170;L164;L174;L176;L178;L180;L182', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [
                    dmg('', {
                        attrs: ['CAR'],
                        type: 'indefinido',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('acerto', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                    }),
                    buff('esquiva', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                ],
                limits: { perCombat: 1 },
                unresolved: [
                    'L170: o bônus de CAR no dano tem teto de +4: DAMAGE não tem campo de teto.',
                ],
            }),
            nivel(4, 'L172;L164;L174;L176;L178;L180;L182', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [
                    dmg('', {
                        attrs: ['CAR'],
                        type: 'indefinido',
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                buff: [
                    buff('acerto', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                    }),
                    buff('esquiva', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                    buff('bloqueio', -2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        condition: 'penalidade defensiva durante toda a duração (L176)',
                    }),
                ],
                limits: { perCombat: 1 },
                unresolved: [
                    'L172: o bônus de CAR no dano tem teto de +5: DAMAGE não tem campo de teto.',
                ],
            }),
        ],
    }),
    /* 7ª Buraco Negro: Completa; área de 3 m com até três alvos, alcance de 9 m; 2d8 a 4d8 + CAR de Concussão e teste de FOR. */
    forma({
        ordinal: 7,
        itemKey: 'sombras.7',
        name: 'Buraco Negro',
        nameJp: 'Shichi no Kata - Burakku Hōru',
        sheet: `${FILE}:L186-L224`,
        maneuver: COMPLETA,
        unresolved: [
            'L210: alvos secundários recebem metade do dano principal, arredondado para baixo: divisão de dano por alvo não tem campo.',
            'L222: o Buraco Negro não recebe os bônus de fortalecimento da 3ª, 5ª ou 6ª Forma: exclusão não tipada.',
            'L224: o dano adicional da passiva Ceifador das Trevas vale só para o alvo principal: escopo da passiva não tem campo.',
        ],
        levels: [
            gap(1, 'L198'),
            nivel(2, 'L200;L194;L196;L206;L208;L212;L214;L220;L222;L224', 'ataque-area', {
                cost: { pdr: 7 },
                range: { m: 9, target: 'area' },
                area: {
                    shape: 'circulo',
                    radius: 3,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                attack: { roll: 'acerto', vs: 'defesa', count: 1, perAttackRoll: false },
                damage: [
                    dmg('2d8', {
                        attrs: ['CAR'],
                        type: 'Concussão',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'FOR',
                    { base: 10, attrs: ['FDV'] },
                    {
                        onSuccess: 'nada',
                        onFail: 'status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('desequilibrado', {
                        condition: 'falha-no-teste',
                    }),
                ],
                limits: { perCombat: 1 },
            }),
            nivel(3, 'L202;L194;L196;L206;L208;L212;L216;L220;L222;L224', 'ataque-area', {
                cost: { pdr: 8 },
                range: { m: 9, target: 'area' },
                area: {
                    shape: 'circulo',
                    radius: 3,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                attack: { roll: 'acerto', vs: 'defesa', count: 1, perAttackRoll: false },
                damage: [
                    dmg('3d8', {
                        attrs: ['CAR'],
                        type: 'Concussão',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'FOR',
                    { base: 10, attrs: ['FDV'] },
                    {
                        onSuccess: 'nada',
                        onFail: 'status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('derrubado', {
                        condition: 'falha-no-teste',
                    }),
                ],
                limits: { perCombat: 1 },
            }),
            nivel(4, 'L204;L194;L196;L206;L208;L212;L218;L220;L222;L224', 'ataque-area', {
                cost: { pdr: 9 },
                range: { m: 9, target: 'area' },
                area: {
                    shape: 'circulo',
                    radius: 3,
                    length: null,
                    maxTargets: 3,
                    includesAllies: false,
                    turns: null,
                },
                attack: { roll: 'acerto', vs: 'defesa', count: 1, perAttackRoll: false },
                damage: [
                    dmg('4d8', {
                        attrs: ['CAR'],
                        type: 'Concussão',
                        scope: 'area',
                        when: 'acerto',
                    }),
                ],
                test: teste(
                    'FOR',
                    { base: 10, attrs: ['FDV'] },
                    {
                        onSuccess: 'nada',
                        onFail: 'status',
                        once: 'por-ativacao',
                        who: 'alvo',
                    }
                ),
                apply: [
                    status('restricao', {
                        condition: 'falha-no-teste',
                        duration: { turns: null, until: 'proximo-turno' },
                    }),
                ],
                limits: { perCombat: 1 },
            }),
        ],
    }),
];

/* ------------------------------------------------------------------ combinações (combos) */

/** A Respiração das Sombras não tem combinações de Formas na ficha. */
export const COMBOS = Object.freeze([]);
