/**
 * Respiração dos Sonhos, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Sonhos.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível; custo e dados saem das linhas citadas. Sem recurso próprio (ver
 * plans/lotes/recursos-sonhos.md). Cadeia Onírica é condição de alvo (Desorientado, Confuso ou Sonhando), não recurso.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, recurso, status, teste } from './base.mjs';

export const KEY = 'sonhos';
export const FILE = 'Respiração do Sonhos.md';

/** Linhas que não viram Item: frontmatter, introdução e rodapé (títulos e textos exatos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração dos Sonhos',
    },
    {
        from: 12,
        to: 22,
        kind: 'introducao',
        title: 'Introdução da Respiração dos Sonhos',
    },
    {
        from: 343,
        to: 345,
        kind: 'rodape',
        title: 'Rodapé da Respiração dos Sonhos (versão de adaptação)',
    },
]);

const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ATAQUE_SURPRESA = manobra('Ataque Surpresa ou Furtivo', 'or', ['ataque']);

/** Teste do alvo contra a CD 10 + SAB do praticante; a falha aplica o status do nível. */
const testeSab10 = () => teste('SAB', { base: 10, attrs: ['SAB'] }, { who: 'alvo', onFail: 'status' });

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Cadeia Onírica',
        sheet: `${FILE}:L24-L29`,
        kind: 'regra',
        order: 1,
        src: 'L26;L27;L28;L29',
        unresolved: [
            'L28: Cadeia Onírica não é recurso acumulável e não concede acerto automático: é condição de alvo verificada na execução de cada Forma (ver as Formas 8 e 2), sem efeito próprio no contrato.',
        ],
    }),
    passiva({
        name: 'Troca Equivalente',
        sheet: `${FILE}:L33-L48`,
        kind: 'passiva',
        order: 2,
        src: 'L35;L37;L38;L42;L43;L44;L46;L48',
        unresolved: [
            'L42: ao receber dano letal, sobrevive com 1 PDV: gatilho de dano letal e PDV resultante sem campo.',
            'L43: recebe 2 níveis de Exaustão ao usar a passiva: Exaustão de 2 níveis sem campo de gatilho por dano letal.',
            'L44: perde permanentemente uma memória importante, definida em conjunto com o Mestre: perda permanente sem campo.',
            'L46: a memória sacrificada não pode ser recuperada por descanso ou cura convencional: sem campo.',
            'L48: a passiva não pode ser usada se a Exaustão recebida causar a morte do praticante: sem campo.',
        ],
    }),
    passiva({
        name: 'Sonho Profundo',
        sheet: `${FILE}:L52-L74`,
        kind: 'estado',
        order: 3,
        src: 'L58;L63;L64;L68;L69;L70;L72;L74',
        states: [
            {
                name: 'Sonho Profundo',
                effects: [
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: 'nao-acumula',
                        minBreathingLevel: 3,
                        condition: '+2 em Esquiva: 2 turnos no Nível 3 (L63), 3 turnos no Nível 4 (L64)',
                    }),
                    buff('esquiva', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 3,
                        stacking: 'nao-acumula',
                        minBreathingLevel: 4,
                        condition: '+2 em Esquiva no Nível 4 (L64), duração de 3 turnos',
                    }),
                ],
            },
        ],
        limits: { perCombat: 1 },
        unresolved: [
            'L58: custo de 7 PDR por ativação e requisito de Nível 3 de Respiração: a passiva não tem campo de custo nem de requisito por ativação; a ativação deve ser um Item de Forma.',
            'L69: +2 em testes para resistir a efeitos mentais: estatística sem campo em BUFF_STATS.',
            'L70: uma vez por ativação, pode gastar a Reação para repetir uma Esquiva malsucedida: repetição de rolagem sem campo.',
            'L72: ao terminar, realiza SAB contra CD 12 e, se falhar, recebe Desorientado por 1 turno: efeito sobre o próprio praticante sem campo (apply atinge alvo).',
            'L74: não concede imunidade mental, ações extras nem anulação de ataques: limite de escopo sem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais',
        sheet: `${FILE}:L321-L341`,
        kind: 'regra',
        order: 4,
        src: 'L325;L329;L331;L335',
        unresolved: [
            'L329: Confuso segue a tabela de comportamento do material complementar de status, quando adotada pela mesa: tabela fora da ficha.',
            'L331: Sonhando é condição severa do material complementar e não é aplicada automaticamente pelas Formas desta versão: sem campo de condição.',
            'L335: efeitos visuais de sonho, luz e ilusão não convertem automaticamente o ataque em Dano Mental (regra narrativa sem campo).',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Nível da 1ª Forma: redução de dano com dado (sinal negativo) e Exaustão no teste de VIT. */
function horaDeDormir(level, src, pdr, valor, dado) {
    return nivel(level, src, 'utilidade', {
        cost: { pdr },
        buff: [
            buff('rd', valor, {
                target: 'alvo',
                dice: dado,
                duration: 'proximo-ataque',
                condition: `redução do dano do próximo ataque bem-sucedido, no alvo (${src.split(';')[0]}); não torna o dano negativo (L95)`,
            }),
        ],
        test: teste('VIT', { base: 10, attrs: ['SAB'] }, { who: 'alvo', onFail: 'status' }),
        apply: [status('exaustao', { condition: 'falha-no-teste' })],
    });
}

/** Nível da 3ª Forma (Estrela Cadente): dano Cortante com DEX, acerto normal. */
function estrelaCadente(level, src, dados, pdr) {
    return nivel(level, src, 'ataque', {
        cost: { pdr },
        requires: [{ kind: 'posicao-acima', value: 'no ar; no chão, Ação Especial e salto DEX CD 12 (L132)' }],
        attack: { roll: 'acerto' },
        damage: [
            dmg(dados, {
                type: 'Cortante',
                attrs: ['DEX'],
                scope: 'alvo',
                when: 'acerto',
            }),
        ],
    });
}

/** Nível da 8ª Forma (Raio de Luz da Morte) com a Cadeia Onírica: 1d8 extra enquanto o alvo está sob influência. */
function raioDeLuz(level, src, dados, pdr) {
    return nivel(level, src, 'ataque', {
        cost: { pdr },
        attack: { roll: 'acerto' },
        damage: [
            dmg(dados, {
                type: 'Concussão',
                attrs: ['CAR'],
                scope: 'alvo',
                when: 'acerto',
            }),
            dmg('1d8', {
                type: 'Concussão',
                scope: 'alvo',
                when: 'acerto',
                trigger: { quem: 'alvo', resource: '', status: 'desorientado', min: null, max: null },
            }),
        ],
    });
}

/** Nível da 6ª Forma (Domínio dos Pesadelos): área fixa de 10 m de diâmetro, dano por turno. */
function dominioDosPesadelos(level, src, dados, pdr, desorientado) {
    return nivel(level, src, 'ataque-area', {
        cost: { pdr },
        area: {
            shape: 'circulo',
            radius: 5,
            length: null,
            maxTargets: null,
            includesAllies: false,
            turns: 3,
        },
        test: teste('SAB', { base: 10, attrs: ['SAB'] }, { who: 'alvo', onSuccess: 'metade', onFail: desorientado ? 'dano-e-status' : 'dano' }),
        damage: [
            dmg(dados, {
                type: 'Concussão',
                scope: 'area',
                when: 'inicio-do-turno',
            }),
        ],
        apply: desorientado
            ? [status('desorientado', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste', once: true })]
            : [],
    });
}

/** Nível da 7ª Forma (Teoria do Caos): recuperação de PDV por turno, com teto por nível. */
function teoriaDoCaos(level, src, teto, pdr) {
    return nivel(level, src, 'recurso', {
        cost: { pdr },
        requires: [{ kind: 'nivel-respiracao', value: '2' }],
        resource: [
            recurso('PDV', {
                target: 'self',
                gain: 0,
                cap: teto,
                when: 'turno',
                condition: `25% do dano direto com a Nichirin, arredondado para cima, até ${teto} PDV por turno (L256)`,
            }),
        ],
    });
}

/** Nível da 5ª Forma (Radar Noturno): detecção de Oni, sem efeito mecânico além do teste de SAB contra CD 12. */
function radarNoturno(level, src, alcance, pdr) {
    return nivel(level, src, 'texto', {
        cost: { pdr },
        range: { m: alcance, target: '' },
        test: teste('SAB', { base: 12, attrs: [] }, { who: 'self' }),
        unresolved: [
            `${src.split(';')[0]}: detecção de presença de Oni a até ${alcance} m: o contrato não tem efeito de localização; o bônus de SAB para rastreamento não está em BUFF_STATS.`,
        ],
    });
}

export const FORMAS = [
    /* 1ª Forma, Única: reduz o dano do próximo ataque (sinal negativo do dado); Exaustão por teste de VIT (L86-L97). */
    forma({
        ordinal: 1,
        itemKey: 'sonhos.1',
        name: 'Hora de Dormir',
        nameJp: 'Ichi no Kata - Shushin Jikan',
        sheet: `${FILE}:L78-L97`,
        maneuver: UNICA,
        unresolved: [
            'L88: redução tipada como RD do alvo com dado e valor (1d6 + 1 no Nível 1; 1d6 no 2; 1d4 + 1 no 3; 1d4 no 4), no próximo ataque bem-sucedido: o rótulo fica "Redução de Dano" e não há campo para o dano bruto.',
            'L95: a redução não pode tornar o dano negativo: piso de dano sem campo.',
            'L97: cada inimigo recebe no máximo 1 nível de Exaustão por combate por esta Forma: limite por alvo não existe em LIMITS.',
        ],
        levels: [
            horaDeDormir(1, 'L88;L93', 2, 1, '1d6'),
            horaDeDormir(2, 'L89;L93', 2, 0, '1d6'),
            horaDeDormir(3, 'L90;L93', 3, 1, '1d4'),
            horaDeDormir(4, 'L91;L93', 4, 0, '1d4'),
        ],
    }),
    /* 2ª Forma, Ataque Surpresa ou Furtivo: exige Furtividade; +1 Acerto no 2º e dano extra no 3º e 4º; teste de SAB do alvo (L99-L122). */
    forma({
        ordinal: 2,
        itemKey: 'sonhos.2',
        name: 'Ilusão de Ótica',
        nameJp: 'Ni no Kata - Sakushi',
        sheet: `${FILE}:L99-L122`,
        maneuver: ATAQUE_SURPRESA,
        unresolved: [
            'L103: a manobra "Ataque Surpresa ou Furtivo" não está no enum de manobras: tipada como Ataque, com o rótulo da ficha.',
            'L113: o texto diz "mesmo efeito" nos Níveis 3 e 4 sem repetir o +1 em Acerto do Nível 2: o bônus de Acerto fica só no Nível 2 (0 nos Níveis 3 e 4); se o operador entender que o +1 acumula, muda aqui.',
        ],
        levels: [
            ['L109;L107;L118;L120', 2, 0, null],
            ['L111;L107;L118;L120', 3, 1, null],
            ['L113;L107;L118;L120', 4, 0, dmg('1d4', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            ['L115;L107;L118;L120', 5, 0, dmg('2d4', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
        ].map(([src, pdr, bonus, extra], i) =>
            nivel(i + 1, src, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto', bonus },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } }), ...(extra ? [extra] : [])],
                requires: [{ kind: 'estado-ativo', value: 'Furtividade ou condição de Ataque Surpresa (L107)' }],
                test: testeSab10(),
                apply: [status('desorientado', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' })],
            })
        ),
    }),
    /* 3ª Forma, Única: salto com DEX CD 12 se estiver no chão; dano por DEX; sinergia com Sombras, Luz ou Lua (L124-L160). */
    forma({
        ordinal: 3,
        itemKey: 'sonhos.3',
        name: 'Estrela Cadente',
        nameJp: 'San no Kata - Shūtingusutā',
        sheet: `${FILE}:L124-L160`,
        maneuver: UNICA,
        unresolved: [
            'L151: sinergia: o aliado de Sombras, Luz ou Lua aceita 1 nível de Exaustão (custo pago pelo aliado) para recuperar PDR: efeito em outro personagem sem campo.',
            'L153: Níveis 1 e 2 da sinergia recuperam 2 PDR do aliado: recuperação sem campo de origem em Exaustão.',
            'L155: Nível 3 da sinergia recupera 3 PDR do aliado: recuperação sem campo de origem em Exaustão.',
            'L157: Nível 4 da sinergia recupera 4 PDR do aliado: recuperação sem campo de origem em Exaustão.',
            'L160: uma ativação da sinergia por combate; não eleva o PDR do aliado acima do máximo: limite fora de LIMITS.',
            'L132: salto com DEX CD 12 e Ação Especial quando no chão; falha no salto não ativa a Forma nem gasta PDR: custo de ativação sem campo.',
        ],
        levels: [
            estrelaCadente(1, 'L136', '2d6', 3),
            estrelaCadente(2, 'L138', '3d6', 4),
            estrelaCadente(3, 'L140', '4d6', 5),
            estrelaCadente(4, 'L142', '5d6', 6),
        ],
    }),
    /* 4ª Forma, Especial: +Acerto e +Esquiva por 2 turnos, +Deslocamento no 3º e 4º; não reativa enquanto ativa (L162-L181). */
    forma({
        ordinal: 4,
        itemKey: 'sonhos.4',
        name: 'Mar de Memórias',
        nameJp: 'Shi no Kata - Omoide no Umi',
        sheet: `${FILE}:L162-L181`,
        maneuver: ESPECIAL,
        unresolved: [
            'L181: a técnica não pode ser ativada de novo enquanto seus benefícios estiverem ativos: limite de reativação sem campo.',
        ],
        levels: [
            nivel(1, 'L170;L179', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('acerto', 1, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos, incluindo a ativação (L179)' }),
                    buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                ],
            }),
            nivel(2, 'L172;L179', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                ],
            }),
            nivel(3, 'L174;L179', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                    buff('deslocamento', 1.5, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: '+1,5 m de deslocamento (L174)' }),
                ],
            }),
            nivel(4, 'L176;L179', 'utilidade', {
                cost: { pdr: 5 },
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                    buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: 'Duração de 2 turnos (L179)' }),
                    buff('deslocamento', 3, { target: 'self', duration: 'turno', turns: 2, stacking: 'nao-acumula', condition: '+3 m de deslocamento (L176)' }),
                ],
            }),
        ],
    }),
    /* 5ª Forma, Única: detecta Onis a 60, 150, 300 e 500 m com SAB contra CD 12 (L183-L204). */
    forma({
        ordinal: 5,
        itemKey: 'sonhos.5',
        name: 'Radar Noturno',
        nameJp: 'Go no Kata - Naitorēdā',
        sheet: `${FILE}:L183-L204`,
        maneuver: UNICA,
        unresolved: [
            'L202: a técnica não revela identidade, distância exata nem posição precisa; barreiras que impedem a percepção sobrenatural também impedem a detecção: limite de informação sem campo.',
            'L204: os bônus de SAB valem só na tentativa de localização feita durante a ativação: escopo sem campo.',
        ],
        levels: [
            radarNoturno(1, 'L191', 60, 2),
            radarNoturno(2, 'L193', 150, 2),
            radarNoturno(3, 'L195', 300, 3),
            radarNoturno(4, 'L197', 500, 4),
        ],
    }),
    /* 6ª Forma, Ataque: área de 10 m de diâmetro, 3 turnos, dano por turno com SAB do alvo; Nível 1 é lacuna (L206-L235). */
    forma({
        ordinal: 6,
        itemKey: 'sonhos.6',
        name: 'Domínio dos Pesadelos',
        nameJp: 'Roku no Kata - Akumu no Ryōiki',
        sheet: `${FILE}:L206-L235`,
        maneuver: ATAQUE,
        unresolved: [
            'L235: uma nova utilização encerra o Domínio anterior: encerramento de área sem campo.',
        ],
        levels: [
            gap(1, 'L218'),
            dominioDosPesadelos(2, 'L220', '2d6', 5, false),
            dominioDosPesadelos(3, 'L222', '3d6', 6, true),
            dominioDosPesadelos(4, 'L224', '4d6', 7, true),
        ],
    }),
    /* 7ª Forma, Especial: recupera PDV por turno (25% do dano direto, com teto por nível); Nível 2 exige Respiração 2 (L237-L262). */
    forma({
        ordinal: 7,
        itemKey: 'sonhos.7',
        name: 'Teoria do Caos',
        nameJp: 'Shichi no Kata - Kaosu Riron',
        sheet: `${FILE}:L237-L262`,
        maneuver: ESPECIAL,
        unresolved: [
            'L249: duração de 2 turnos (Níveis 2 e 3) e de 3 turnos (Nível 4): o recurso não tem campo de duração.',
            'L256: a recuperação é 25% do dano direto com a Nichirin, arredondado para cima, até o teto do nível: fração do dano sem campo (gain é fixo e cap é o teto).',
            'L258: não considera danos contínuos, dano causado por aliados nem ataques sem a Nichirin: escopo de dano sem campo.',
            'L262: não acumula efeitos com outra ativação: limite de sobreposição sem campo.',
        ],
        levels: [
            gap(1, 'L247'),
            teoriaDoCaos(2, 'L249', 4, 5),
            teoriaDoCaos(3, 'L251', 6, 6),
            teoriaDoCaos(4, 'L253', 8, 7),
        ],
    }),
    /* 8ª Forma, Ataque: 3d8 a 6d8 + CAR Concussivo; +1d8 com Cadeia Onírica (Desorientado); Sangramento não tipado (L264-L296). */
    forma({
        ordinal: 8,
        itemKey: 'sonhos.8',
        name: 'Raio de Luz da Morte',
        nameJp: 'Hachi no Kata - Kōsen no Shi',
        sheet: `${FILE}:L264-L296`,
        maneuver: ATAQUE,
        unresolved: [
            'L287: +1 em Acerto com a Cadeia Onírica: o bônus de Acerto condicionado só tem gatilho de recurso (conditionalBonus), não de status.',
            'L289: o gatilho do dano cobre só Desorientado; Confuso e Sonhando não têm campo de gatilho por status nesta Forma.',
            'L294: Sangramento de 1d4 por 2 turnos nos Níveis 3 e 4 quando o alvo tem 3 ou mais níveis de Exaustão: gatilho de Exaustão sem campo em apply.',
            'L296: o Sangramento desta Forma não acumula consigo mesmo: limite de reaplicação sem campo.',
        ],
        levels: [
            raioDeLuz(1, 'L272;L289', '3d8', 6),
            raioDeLuz(2, 'L274;L289', '4d8', 7),
            raioDeLuz(3, 'L276;L289', '5d8', 8),
            raioDeLuz(4, 'L278;L289', '6d8', 9),
        ],
    }),
    /* 9ª Forma, Completa: ataques até errar três vezes, dano por acerto; Nível 1 é lacuna; sem número de ataques (L298-L317). */
    forma({
        ordinal: 9,
        itemKey: 'sonhos.9',
        name: 'Fantasia Final',
        nameJp: 'Ku no Kata - Fainarufantaji',
        sheet: `${FILE}:L298-L317`,
        maneuver: COMPLETA,
        unresolved: [
            'L308: a execução é interrompida ao errar três vezes: contador de erros sem campo no contrato (ataque com perAttackRoll, sem número fixo).',
            'L306: o tipo de dano não é dito na ficha: tipo indefinido.',
        ],
        levels: [
            gap(1, 'L310'),
            ...[
                ['L311', '4d4', 7],
                ['L312', '6d4', 9],
                ['L313', '7d4', 10],
            ].map(([src, dados, pdr], i) =>
                nivel(i + 2, src, 'ataque', {
                    cost: { pdr },
                    attack: { roll: 'acerto', perAttackRoll: true },
                    damage: [
                        dmg(dados, {
                            type: 'indefinido',
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                    ],
                })
            ),
        ],
    }),
];

export const COMBOS = [];
