/**
 * Respiração do Corvo, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Corvo.md.
 * O Kasugai de Batalha e as ações do corvo ficam na passiva (efeitos com EFFECT). O status Motivado não está em
 * statuses.mjs: fica em unresolved com a linha, sem entrar em `apply`. A "Regras Gerais" e a "Identidade" são LORE.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, teste } from './base.mjs';
export const KEY = 'corvo';
export const FILE = 'Respiração do Corvo.md';
/** Linhas que não viram Item: frontmatter/introdução, regras gerais da respiração e a identidade. */
export const LORE = Object.freeze([
    { from: 1, to: 26, kind: 'frontmatter', title: 'Frontmatter e introdução da Respiração do Corvo' },
    { from: 346, to: 374, kind: 'regras-gerais', title: 'Regras Gerais da Respiração do Corvo' },
    { from: 376, to: 384, kind: 'notas', title: 'Identidade da Respiração do Corvo' },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA_REACAO = manobra('Única + Reação', 'and', ['única', 'reação']);
const REACAO = manobra('Reação', 'one', ['reação']);
const MOTIVADO = 'Motivado (L121-L131): status próprio, fora de statuses.mjs; não aplicado como status.';
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Kasugai de Batalha',
        sheet: `${FILE}:L28-L70`,
        kind: 'passiva',
        order: 1,
        src: 'L30;L32;L36;L38;L46;L54;L62;L68',
        effects: [
            { name: 'Chamar Atenção', note: 'teste de 1d20 + SAB contra CD 10 + SAB do inimigo a até 9 m; sucesso: −1 na próxima rolagem de Acerto contra o praticante ou um aliado a até 9 m (L36-L42)' },
            { name: 'Vigília', note: 'o praticante ou um aliado a até 9 m recebe +1 na primeira Defesa contra um ataque de inimigo Furtivo, até o início do próximo turno do praticante (L46-L50)' },
            { name: 'Levar Mensagem', note: 'uma frase a uma equipe, Exterminador, Kakushi ou integrante conhecido do Esquadrão, a até 10 km; o corvo fica ausente do combate (L54-L58)' },
        ],
        unresolved: [
            'L62: uma ação do corvo por turno, sem ataques ou turnos extras ao praticante: limite sem campo.',
            'L68: efeitos repetidos de Chamar Atenção ou Vigília não se acumulam: limite sem campo.',
        ],
    }),
    passiva({
        name: 'Imitação',
        sheet: `${FILE}:L75-L89`,
        kind: 'passiva',
        order: 2,
        src: 'L77;L79;L83;L85;L87;L89',
        effects: [
            { name: 'Imitação de voz', note: 'com o traço Audição Aguçada, reproduz vozes ouvidas claramente (L77)' },
            { name: 'Desvantagem na percepção', note: 'o observador tem Desvantagem quando não vê quem fala (L85)' },
        ],
        unresolved: [
            'L79: a voz precisa ter sido ouvida por 1 minuto fora de combate ou 3 rodadas em combate: condição de tempo sem campo.',
            'L83: suspeita resolvida por teste de CAR contra Percepção baseada em SAB do observador: teste sem campo.',
            'L89: a imitação não revela idiomas ou informações desconhecidas: limite sem campo.',
        ],
    }),
    passiva({
        name: 'Dom Natural',
        sheet: `${FILE}:L93-L99`,
        kind: 'passiva',
        order: 3,
        src: 'L95;L97;L99',
        effects: [
            { name: 'Maestria por origem', note: 'com a origem Mestre de Uma Coisa Só, pode escolher qualquer das seis Formas como Maestria, não só a 1ª (L95-L97)' },
        ],
        unresolved: ['L99: a Forma escolhida precisa estar desbloqueada e cumprir os requisitos normais de Maestria da origem: requisito sem campo.'],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Bater das Asas: Especial; até 2 a 4 aliados recebem Motivado e +1 a +2 em Defesa ou Resistência contra Kekkijutsus. */
    forma({
        ordinal: 1,
        itemKey: 'corvo.1',
        name: 'Bater das Asas',
        nameJp: 'Ichi no Kata - Habataki',
        sheet: `${FILE}:L103-L131`,
        maneuver: ESPECIAL,
        unresolved: [MOTIVADO, 'L125: Motivado ignora penalidades de terreno difícil e aceita uma Respiração adicional da mesma linhagem como Sinergia, uma vez: sem campo.'],
        levels: [
            [1, 'L111', 2, 1, 2],
            [2, 'L113', 3, 2, 2],
            [3, 'L115', 3, 2, 3],
            [4, 'L117', 4, 2, 3],
        ].map(([n, line, pdr, val, alvos]) =>
            nivel(n, `${line};L107;L119;L121`, 'utilidade', {
                cost: { pdr },
                buff: [buff('defesa', val, { target: 'aliado', duration: 'rodada', turns: 2, stacking: 'nao-acumula', condition: `Defesa ou Resistência contra Kekkijutsus; até ${alvos} aliados (${line}); 2 rodadas com a ativação (L119)` })],
                unresolved: [
                    `${line}: até ${alvos} aliados escolhidos: a quantidade de alvos não tem campo.`,
                    ...(n === 4 ? ['L117: +1 na primeira Defesa contra ataque comum enquanto Motivado: bônus condicional sem campo.'] : []),
                ],
            })
        ),
    }),
    /* 2ª Localizar e Reportar: Ataque; dentro de combate, +1 a +2 na primeira Defesa de até 1 a 4 aliados contra Furtivo. */
    forma({
        ordinal: 2,
        itemKey: 'corvo.2',
        name: 'Localizar e Reportar',
        nameJp: 'Ni no Kata - Mitsukete Hōkoku Suru',
        sheet: `${FILE}:L135-L169`,
        maneuver: ATAQUE,
        unresolved: [
            'L145-L147: fora de combate, sobrevoo de 500 m de raio com teste de 1d20 + SAB contra CD do Mestre (10 para investigação simples): ação fora de combate sem campo.',
            'L165: Coordenação de Iniciativa (a partir do Nível 3, uma vez por combate, troca 2 aliados voluntários na Iniciativa): sem campo.',
        ],
        levels: [
            [1, 'L157', 2, 1, 1],
            [2, 'L159', 2, 1, 2],
            [3, 'L161', 3, 2, 3],
            [4, 'L163', 4, 2, 4],
        ].map(([n, line, pdr, val, alvos]) =>
            nivel(n, `${line};L139;L169`, 'utilidade', {
                cost: { pdr },
                buff: [buff('defesa', val, { target: 'aliado', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: `primeira Defesa contra ataque de inimigo Furtivo; até ${alvos} aliado(s) a até 9 m (${line})` })],
                unresolved: [`${line}: até ${alvos} aliado(s) escolhidos: a quantidade de alvos não tem campo.`],
            })
        ),
    }),
    /* 3ª Impor Limites: Completa; área de 5 m ao redor do praticante; +1 a +2 em Defesa e +1 a +2 em FDV para aliados. */
    forma({
        ordinal: 3,
        itemKey: 'corvo.3',
        name: 'Impor Limites',
        nameJp: 'San no Kata - Seigen o Kasu',
        sheet: `${FILE}:L173-L199`,
        maneuver: COMPLETA,
        unresolved: ['L191: a revoada não é barreira e vira terreno difícil para inimigos; CAR não é atributo de buff no contrato (apenas FDV tipado).'],
        levels: [
            [1, 'L183', 3, 'Esquiva', 1],
            [2, 'L185', 3, 'FDV', 1],
            [3, 'L187', 4, 'Esquiva', 2],
            [4, 'L189', 5, 'FDV', 2],
        ].map(([n, line, pdr, stat, val]) =>
            nivel(n, `${line};L179;L191;L197;L199`, 'utilidade', {
                cost: { pdr },
                area: { shape: 'circulo', radius: 5, length: null, maxTargets: null, includesAllies: true, turns: 1 },
                buff: [buff(stat === 'FDV' ? 'FDV' : 'esquiva', val, { target: 'aliado', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: `dentro da área de 5 m; ${stat === 'FDV' ? 'testes de FDV' : 'Esquiva ou Bloqueio contra ataques à distância e Kekkijutsus à distância'} (${line})` })],
                remove: n === 4 ? ['amedrontado'] : [],
                unresolved: [
                    n % 2 === 1
                        ? `${line}: Esquiva ou Bloqueio à escolha do praticante: a escolha não tem campo.`
                        : `${line}: CAR +${val} dentro da área também: CAR não é atributo de buff no contrato.`,
                    ...(n === 4 ? ['L189: remover Amedrontado de 1 aliado dentro da área: alvo do efeito sem campo.'] : []),
                ],
            })
        ),
    }),
    /* 4ª Isso É Meu!: Reação; teste de Desarme (1d20 + CAR contra FOR ou DEX do inimigo) com +0 a +3. */
    forma({
        ordinal: 4,
        itemKey: 'corvo.4',
        name: 'Isso É Meu!',
        nameJp: 'Shi no Kata - Kore wa Watashi no Mono Desu!',
        sheet: `${FILE}:L203-L235`,
        maneuver: REACAO,
        unresolved: ['L221: a arma cai em espaço a até 1,5 m e o inimigo a recupera com Ação de Movimento; restrições de L225-L233: sem campo.'],
        levels: [
            [1, 'L213', 2, 0],
            [2, 'L215', 2, 1],
            [3, 'L217', 3, 2],
            [4, 'L219', 4, 3],
        ].map(([n, line, pdr, bonus]) =>
            nivel(n, `${line};L209;L221;L225`, 'ataque-teste-alvo', {
                cost: { pdr },
                attack: { roll: 'teste-alvo', bonus },
                test: teste('CAR', { base: null, attrs: [] }, { who: 'alvo', once: 'por-ativacao' }),
                unresolved: [`${line}: teste oposto ao FOR ou DEX do inimigo (o maior): oposição sem campo; Desarme sem campo de efeito.`],
            })
        ),
    }),
    /* 5ª Centro das Atenções: Única + Reação; postura defensiva (2 a 3 aliados) e Interceptação. */
    forma({
        ordinal: 5,
        itemKey: 'corvo.5',
        name: 'Centro das Atenções',
        nameJp: 'Go no Kata - Chūmoku no Mato',
        sheet: `${FILE}:L240-L286`,
        maneuver: UNICA_REACAO,
        unresolved: ['L262: Interceptação: redireciona o ataque de um aliado a até 3 m para o praticante (Reação); sem campo de redirecionamento.'],
        levels: [
            gap(1, 'L250'),
            [2, 'L252', 3, 1, 2],
            [3, 'L254', 4, 2, 3],
            [4, 'L256', 5, 2, 3],
        ].map((l) => {
            if (!Array.isArray(l)) return l;
            const [n, line, pdr, val, alvos] = l;
            return nivel(n, `${line};L246;L258;L270`, 'utilidade', {
                cost: { pdr },
                buff: [buff('esquiva', val, { target: 'aliado', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: `postura defensiva: até ${alvos} aliados, primeira Esquiva ou Bloqueio (${line})` })],
                unresolved: [
                    `${line}: até ${alvos} aliados a até 6 m: a quantidade de alvos não tem campo.`,
                    ...(n === 4 ? ['L256: +1 em FDV para os aliados e Interceptação com ataque de +1 em Acerto (L270): sem campo.'] : []),
                ],
            });
        }),
    }),
    /* 6ª Vitória Prometida de Yatagarasu: Ataque; requer Corvo Kasugai presente e Nichirin; +2d8 a +4d8 Cortante e RD ignorada. */
    forma({
        ordinal: 6,
        itemKey: 'corvo.6',
        name: 'Vitória Prometida de Yatagarasu',
        nameJp: 'Roku no Kata - Yatagarasu no Shōri',
        sheet: `${FILE}:L289-L341`,
        maneuver: ATAQUE,
        unresolved: ['L297: requisito "Corvo Kasugai presente e Nichirin compatível": sem campo de requisito; não bloqueado.'],
        levels: [
            gap(1, 'L303'),
            [2, 'L305', 4, '2d8', 2, 1, 'L317'],
            [3, 'L307', 5, '3d8', 3, 2, 'L319'],
            [4, 'L309', 6, '4d8', 4, 2, 'L321'],
        ].map((l) => {
            if (!Array.isArray(l)) return l;
            const [n, line, pdr, die, rd, manut, manutLine] = l;
            return nivel(n, `${line};L299;L323;L329`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [dmg(die, { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
                unresolved: [
                    `${line}: ignora até ${rd} pontos de RD Física: ignorar parte da RD não tem campo.`,
                    `${manutLine}: duração de 2 turnos; manutenção de ${manut} PDR no início do 2º turno: sem campo de custo por turno.`,
                ],
            });
        }),
    }),
];
/* ------------------------------------------------------------------ combinações */
export const COMBOS = [];
