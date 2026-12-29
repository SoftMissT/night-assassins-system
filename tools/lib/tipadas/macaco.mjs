/**
 * Respiração do Macaco, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Macaco.md.
 * Impulsos (recurso de 0 a 5, limite de 2 por rodada) ficam na passiva. Condições que a ficha põe em frase
 * ("se possuir 2 Impulsos", "com 3 ou mais Impulsos") viram unresolved com a linha, sem entrar como efeito.
 * Gastos de Impulsos como requisito de uso usam requires (recurso-minimo); o gasto em si é extra('recurso').
 */
import { buff, combo, dmg, extra, forma, ganho, gap, manobra, nivel, passiva, patamar, perda, recursoPassiva, status, teste } from './base.mjs';
export const KEY = 'macaco';
export const FILE = 'Respiração do Macaco.md';
/** Linhas que não viram Item: introdução, regras complementares e a citação final. */
export const LORE = Object.freeze([
    { from: 1, to: 5, kind: 'introducao', title: 'Introdução da Respiração do Macaco' },
    { from: 268, to: 286, kind: 'regras-complementares', title: 'Regras Complementares da Respiração do Macaco' },
    { from: 288, to: 292, kind: 'notas', title: 'Citação e identificação da Respiração do Macaco' },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const REACAO = manobra('Reação', 'one', ['reação']);
const DA_ARMA = () => dmg('', { type: 'da-arma', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });
const IMPULSOS_MIN = (n, linha) => [{ kind: 'recurso-minimo', value: `${n} Impulsos (${linha})` }];
const tVit = () => teste('VIT', { base: 10, attrs: ['FDV'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' });
const tSab = () => teste('SAB', { base: 10, attrs: ['FDV'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' });
const tFdv = () => teste('FDV', { base: 10, attrs: ['FDV'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Impulsos',
        sheet: `${FILE}:L7-L25`,
        kind: 'passiva',
        order: 1,
        src: 'L9;L11;L13;L15;L19;L21;L23;L25',
        resources: [
            recursoPassiva({
                name: 'Impulsos',
                unit: 'Impulso',
                cap: 5,
                gains: [
                    ganho('movimento', 1, { condition: 'deslocar-se pelo menos 3 m e atacar no mesmo turno (L11)' }),
                    ganho('esquiva', 1, { condition: 'Reação com esquiva bem-sucedida (L12)' }),
                    ganho('acerto', 1, { condition: 'acertar inimigo já atacado por um aliado na mesma rodada (L13)' }),
                ],
                losses: [perda('', 'fim do combate ou praticante inconsciente (L25)')],
                tiers: [
                    patamar(1, { buff: [buff('deslocamento', 1.5, { target: 'self', duration: 'enquanto-acumulo' })] }),
                    patamar(2, { buff: [buff('deslocamento', 3, { target: 'self', duration: 'enquanto-acumulo', stacking: 'substitui' })] }),
                    patamar(3, { note: 'após acertar um Ataque Padrão, pode gastar 2 PDR para outro Ataque Padrão, uma vez por turno (L21)' }),
                    patamar(4, { buff: [buff('esquiva', 1, { target: 'self', duration: 'rodada', turns: 1, condition: 'primeira Esquiva de cada rodada (L22)' })] }),
                    patamar(5, { note: 'permite ativar o Rei dos Macacos (L23)' }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L15: limite de 2 Impulsos por rodada, incluindo os concedidos por Formas: limite por rodada sem campo.',
            'L25: o ataque adicional não gera Impulsos nem ativa outro ataque adicional: restrição sem campo.',
        ],
    }),
    passiva({
        name: 'Rei dos Macacos',
        sheet: `${FILE}:L27-L46`,
        kind: 'estado',
        order: 2,
        src: 'L31;L33;L34;L38;L40;L42;L44;L46',
        effects: [
            { name: 'Encadeamento Instintivo', note: 'ao usar Forma diferente da anterior, escolhe um benefício: +1 em Acerto, +1d4 no primeiro dano direto ou 1,5 m de reposicionamento sem Ataque de Oportunidade; um por turno (L40)' },
            { name: 'Sequência', note: 'a primeira Forma estabelece a sequência e não recebe bônus; não repete a mesma Forma consecutivamente (L42)' },
        ],
        states: [
            {
                name: 'Rei dos Macacos',
                effects: [
                    buff('deslocamento', 3, { target: 'self', duration: 'turno', turns: 3, condition: 'durante o estado, 3 turnos incluindo a ativação (L33-L34, L38)' }),
                    buff('esquiva', 2, { target: 'self', duration: 'rodada', turns: 1, condition: 'primeira Esquiva de cada rodada (L38)' }),
                ],
            },
        ],
        unresolved: [
            'L31: requisito de 5 Impulsos e custo de 4 PDR mais todos os Impulsos (L32-L33): gasto de recurso sem campo na passiva.',
            'L42: continua acumulando Impulsos, mas não recebe o ataque adicional da passiva no estado: restrição sem campo.',
            'L44: ao terminar, recebe 1 nível de Exaustão: custo pós-uso sem campo na passiva.',
            'L46: uma ativação por combate, sem renovar a duração: limite sem campo.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Salto da Nuvem Voadora: Ataque; 2d6 a 4d8 Cortante, +1 a +2 em Acerto; 1,5 m sem Ataque de Oportunidade. */
    forma({
        ordinal: 1,
        itemKey: 'macaco.1',
        name: 'Salto da Nuvem Voadora',
        nameJp: 'Ichi no Kata - Tobikumo no Kiri',
        sheet: `${FILE}:L50-L64`,
        maneuver: ATAQUE,
        unresolved: ['L64: o deslocamento de 1,5 m não representa voo verdadeiro: observação sem campo.'],
        levels: [
            [1, 'L58', 2, '2d6', 1],
            [2, 'L59', 3, '3d6', 1],
            [3, 'L60', 4, '3d8', 2],
            [4, 'L61', 5, '4d8', 2],
        ].map(([n, line, pdr, die, bonus]) =>
            nivel(n, `${line};L56;L64`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto', bonus },
                damage: [dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                move: { distance: 1.5, noOA: true },
            })
        ),
    }),
    /* 2ª Mãos Ágeis do Trapaceiro: Especial; 1d6 a 3d6 Cortante; SAB contra CD 10 + FDV aplica Desequilibrado ou Desorientado. */
    forma({
        ordinal: 2,
        itemKey: 'macaco.2',
        name: 'Mãos Ágeis do Trapaceiro',
        nameJp: 'Ni no Kata - Warashi no Hayate',
        sheet: `${FILE}:L66-L82`,
        maneuver: ESPECIAL,
        unresolved: ['L82: com 2 Impulsos antes da ativação, um acerto concede 1 Impulso no limite por rodada: condição de recurso sem campo.'],
        levels: [
            [1, 'L74', 2, '1d6', 'desequilibrado'],
            [2, 'L75', 3, '2d4', 'desequilibrado'],
            [3, 'L76', 4, '2d6', 'desorientado'],
            [4, 'L77', 5, '3d6', 'desorientado'],
        ].map(([n, line, pdr, die, st]) =>
            nivel(n, `${line};L72;L80`, 'ataque-teste-alvo', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status(st, { test: tSab(), condition: 'acerto', duration: n >= 3 ? { turns: 1, until: '' } : { turns: null, until: '' } })],
                test: tSab(),
                unresolved: [`${line}: "possibilidade de aplicar": o status depende do teste de SAB do alvo; o estado fica no teste.`],
            })
        ),
    }),
    /* 3ª Rasteira que Veio do Céu: Ataque; 2d6 a 3d8 Concussão; VIT contra CD 10 + FDV derruba; deslocamento sem OA. */
    forma({
        ordinal: 3,
        itemKey: 'macaco.3',
        name: 'Rasteira que Veio do Céu',
        nameJp: 'San no Kata - Tengoku Kara no Ashi Barai',
        sheet: `${FILE}:L84-L100`,
        maneuver: ATAQUE,
        levels: [
            [1, 'L92', 2, '2d6', null],
            [2, 'L93', 3, '2d8', { distance: 1.5, noOA: true }],
            [3, 'L94', 4, '3d6', { distance: 1.5, noOA: true }],
            [4, 'L96', 5, '3d8', { distance: 1.5, noOA: true }],
        ].map(([n, line, pdr, die, move]) =>
            nivel(n, `${line};L88;L98;L100`, 'ataque-teste-alvo', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(die, { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                apply: [status('derrubado', { test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' }), condition: 'acerto', duration: { turns: null, until: '' } })],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' }),
                move,
            })
        ),
    }),
    /* 4ª Dança das Quatro Patas no Trovão: Completa; 3d6 a 5d8 Cortante; deslocamento de 6 a 9 m sem OA; Vantagem com 3 m. */
    forma({
        ordinal: 4,
        itemKey: 'macaco.4',
        name: 'Dança das Quatro Patas no Trovão',
        nameJp: 'Shi no Kata - Raijin Shihō Mai',
        sheet: `${FILE}:L102-L119`,
        maneuver: COMPLETA,
        unresolved: ['L119: Sinergia com 3 ou mais Impulsos (+1d4 Cortante se acertar): condição de recurso sem campo; não aplicada.'],
        levels: [
            [1, 'L110', 3, '3d6', 6],
            [2, 'L111', 4, '4d6', 6],
            [3, 'L112', 5, '4d8', 9],
            [4, 'L113', 6, '5d8', 9],
        ].map(([n, line, pdr, die, dist]) =>
            nivel(n, `${line};L108;L115;L117`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'percorrer pelo menos 3 m antes do golpe (L115)' })],
                move: { distance: dist, noOA: true },
            })
        ),
    }),
    /* 5ª Fúria do Rei Macaco: Ataque; dois golpes (Cortante e Concussão) com uma rolagem de Acerto; Nível 1 indisponível. */
    forma({
        ordinal: 5,
        itemKey: 'macaco.5',
        name: 'Fúria do Rei Macaco',
        nameJp: 'Go no Kata - Saruwang no Ikari',
        sheet: `${FILE}:L121-L140`,
        maneuver: ATAQUE,
        unresolved: ['L140: a sequência inteira concede no máximo 1 Impulso pelos gatilhos normais: limite sem campo.'],
        levels: [
            gap(1, 'L129'),
            nivel(2, 'L131;L138', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', count: 1 },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' }), dmg('2d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' }), dmg('1d4', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L133;L138', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', count: 1 },
                damage: [dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }), dmg('2d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' }), dmg('1d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L135;L138', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', count: 1 },
                damage: [dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }), dmg('3d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' }), dmg('1d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
        ],
    }),
    /* 6ª Enganação dos 72 Espíritos: Reação; +2 a +4 em Esquiva e reposicionamento de 1,5 m a 3 m sem OA. */
    forma({
        ordinal: 6,
        itemKey: 'macaco.6',
        name: 'Enganação dos 72 Espíritos',
        nameJp: 'Roku no Kata - Nanajūni Tamashii no Izanai',
        sheet: `${FILE}:L142-L161`,
        maneuver: REACAO,
        unresolved: ['L161: uma esquiva bem-sucedida pode conceder 1 Impulso; o bônus não se acumula com o Rei dos Macacos: sem campo.'],
        levels: [
            [1, 'L150', 2, 2, null],
            [2, 'L152', 3, 2, 1.5],
            [3, 'L154', 4, 3, 3],
            [4, 'L156', 5, 4, 3],
        ].map(([n, line, pdr, esq, dist]) =>
            nivel(n, `${line};L148;L159`, 'utilidade', {
                cost: { pdr },
                buff: [buff('esquiva', esq, { target: 'self', duration: 'reacao', condition: `+${esq} em Esquiva (${line})` })],
                move: dist ? { distance: dist, noOA: true } : null,
            })
        ),
    }),
    /* 7ª Bastão Dourado da Montanha: Especial; 3d8 e 4d8 Concussão ignorando RD; VIT contra CD 10 + FDV; Nível 1 e 2 indisponíveis. */
    forma({
        ordinal: 7,
        itemKey: 'macaco.7',
        name: 'Bastão Dourado da Montanha',
        nameJp: 'Shichi no Kata - Kongōzan no Kinbō',
        sheet: `${FILE}:L163-L182`,
        maneuver: ESPECIAL,
        unresolved: ['L182: com 3 ou mais Impulsos, +1 em Acerto: condição de recurso sem campo; não aplicada.'],
        levels: [
            gap(1, 'L171'),
            gap(2, 'L171'),
            nivel(3, 'L173;L178;L180', 'ataque-teste-alvo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [dmg('3d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                apply: [status('desequilibrado', { test: tVit(), condition: 'acerto', duration: { turns: null, until: '' } })],
                test: tVit(),
                unresolved: ['L173: ignora até 2 pontos de RD Física: ignorar parte da RD não tem campo no dano.'],
            }),
            nivel(4, 'L175;L178;L180', 'ataque-teste-alvo', {
                cost: { pdr: 8 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                apply: [status('derrubado', { test: tVit(), condition: 'acerto', duration: { turns: null, until: '' } })],
                test: tVit(),
                unresolved: ['L175: ignora até 3 pontos de RD Física: ignorar parte da RD não tem campo no dano.'],
            }),
        ],
    }),
    /* 8ª Grito do Grande Sábio Igual ao Céu: Ataque em área; sem dano; FDV contra CD 10 + FDV; Nível 1 e 2 indisponíveis. */
    forma({
        ordinal: 8,
        itemKey: 'macaco.8',
        name: 'Grito do Grande Sábio Igual ao Céu',
        nameJp: 'Hachi no Kata - Seiten Taisei no Sakebi',
        sheet: `${FILE}:L184-L205`,
        maneuver: ATAQUE,
        unresolved: [
            'L203: a Forma não causa dano; um inimigo que falhar concede 1 Impulso no limite por rodada: sem campo.',
            'L205: recarga de 3 turnos completos do praticante antes de reutilizar: limite sem campo.',
        ],
        levels: [
            gap(1, 'L192'),
            gap(2, 'L192'),
            nivel(3, 'L194;L199;L201', 'status-no-alvo', {
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: null, includesAllies: false, turns: null },
                apply: [status('desequilibrado', { test: tFdv(), condition: 'sempre', duration: { turns: null, until: '' } })],
                unresolved: ['L201: em falha, Desequilibrado no Nível 3; um sucesso evita o efeito: o teste está no status.'],
            }),
            nivel(4, 'L196;L199;L201', 'status-no-alvo', {
                cost: { pdr: 9 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: null },
                apply: [status('desorientado', { test: tFdv(), condition: 'sempre', duration: { turns: 1, until: '' } })],
                unresolved: ['L201: em falha, Desorientado por 1 turno no Nível 4; um sucesso evita o efeito: o teste está no status.'],
            }),
        ],
    }),
    /* 9ª Dança do Espírito Primordial: Completa; requer Nível 4 e 3 Impulsos; três ataques (3d8, 3d8, 4d8) com rolagens separadas. */
    forma({
        ordinal: 9,
        itemKey: 'macaco.9',
        name: 'Dança do Espírito Primordial',
        nameJp: 'Ku no Kata - Genshin no Mai',
        sheet: `${FILE}:L207-L236`,
        maneuver: COMPLETA,
        unresolved: [
            'L228: os três ataques podem atingir o mesmo inimigo ou alvos diferentes a até 3 m: escolha de alvos sem campo.',
            'L230: se os três atingirem o mesmo inimigo, ele faz VIT contra CD 10 + FDV (falha: Desequilibrado): condição de três acertos sem campo; não aplicada.',
            'L236: uma utilização por combate: limite sem campo.',
        ],
        levels: [
            gap(1, 'L217'),
            gap(2, 'L217'),
            gap(3, 'L217'),
            nivel(4, 'L219;L222;L224;L226;L232;L234', 'ataque-multiplo', {
                cost: { pdr: 11, extras: [extra('recurso', 3, 'uso', 'Impulsos')] },
                attack: { roll: 'acerto', count: 3, perAttackRoll: true },
                damage: [
                    dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('4d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' }),
                ],
                buff: [buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 1, condition: 'primeira Esquiva ou Bloqueio até o início do próximo turno (L232)' })],
                requires: IMPULSOS_MIN(3, 'L213'),
            }),
        ],
    }),
];
/* ------------------------------------------------------------------ combinações */
/* Forma do Conselho: sem número na ficha, então não há rótulo para nomeDaForma. Transcrita como combo com 4 níveis
 * próprios e sem passos (mesmo formato dos Fluxos da Nevasca), com dano por nível. */
export const COMBOS = [
    combo({
        name: 'Forma do Conselho: O Macaco que Roubou o Raio de Deus',
        order: 1,
        src: 'L240',
        sheet: `${FILE}:L240-L264`,
        steps: [],
        requires: '2 Impulsos acumulados (L245); não são consumidos (L264)',
        levels: [
            [1, 'L249', 3, '1d4'],
            [2, 'L251', 4, '1d6'],
            [3, 'L253', 5, '1d8'],
            [4, 'L255', 6, '2d6'],
        ].map(([n, line, pdr, die]) =>
            nivel(n, `${line};L245;L258;L260`, 'ataque-multiplo', {
                cost: { pdr },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true },
                damage: [DA_ARMA(), dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'ataque', condition: 'primeiro ataque, se percorreu pelo menos 3 m antes (L260)' })],
                requires: IMPULSOS_MIN(2, 'L245'),
            })
        ),
        unresolved: [
            'L262: o segundo ataque aumenta o dado-base da arma em um estágio (d6→d8→d10→d12→2d6): escalonamento do dado da arma sem campo; o dado do nível é somado como dano extra.',
            'L264: os 2 Impulsos são só requisito, não são consumidos; a técnica não ativa o Golpe Oportunista: sem campo para a regra.',
        ],
    }),
];
