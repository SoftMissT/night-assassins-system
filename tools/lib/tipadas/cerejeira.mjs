/**
 * Respiração da Cerejeira, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Cerejeira.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível.
 *
 * Decisões de transcrição:
 * - O 6º Estilo (Renovação Total!) tem Tipo de Manobra Passiva e cinco estágios de distância (20, 40, 60, 80 e 100 m),
 *   não quatro níveis: vira passiva, como o parser legado já fazia. Os patamares substituem os anteriores.
 * - O Enfeite de Cabelo é regra opcional de equipamento: passiva kind regra, com as pendências da fonte.
 * - A 3ª Forma paga `cost.pdr` de ativação e `upkeep` de 1 PDR por turno; a linha diz "2 PDR para ativar + 1 PDR por
 *   turno", então a última menção do custo é 1. Isso é exceção nominal no teste (ver tests/formas-cerejeira.test.mjs).
 * - Recurso: distância percorrida nas Ações de Movimento (passiva Renovação Total!), sem teto declarado (ver
 *   plans/lotes/recursos-cerejeira.md).
 */
import { buff, dmg, forma, gap, ganho, manobra, nivel, passiva, patamar, recurso, recursoPassiva, status, teste } from './base.mjs';

export const KEY = 'cerejeira';
export const FILE = 'Respiração da Cerejeira.md';

/** Linhas que não viram Item: frontmatter e introdução (títulos e textos exatos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Cerejeira',
    },
    {
        from: 12,
        to: 20,
        kind: 'introducao',
        title: 'Introdução da Respiração da Cerejeira',
    },
]);

const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const DA_ARMA_CONTRA = dmg('', { type: 'da-arma', scope: 'contra-ataque', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const UNICA = manobra('Única', 'one', ['única']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Enfeite de Cabelo (Regra Opcional)',
        sheet: `${FILE}:L22-L28`,
        kind: 'regra',
        order: 0,
        src: 'L24;L26;L28',
        unresolved: [
            'L26: enquanto equipado, aliados próximos recebem +1 nas rolagens feitas por meio de Reações: bônus de Reação de aliado sem campo.',
            'L28: o enfeite é destruído se o praticante receber um Acerto Crítico não defendido; reparo só após Descanso Completo na Casa de Glicínias ou no Quartel-General: destruição e reparo de item sem campo.',
        ],
    }),
    passiva({
        name: 'Renovação Total!',
        sheet: `${FILE}:L164-L202`,
        kind: 'passiva',
        order: 6,
        src: 'L170;L172;L174;L176;L178;L180;L182;L184;L186;L188;L190;L192;L194;L196;L198;L200;L202',
        resources: [
            recursoPassiva({
                name: 'Distância percorrida',
                unit: 'm',
                cap: null,
                gains: [
                    ganho('movimento', 1, {
                        per: 1,
                        condition: 'distância percorrida por Ações de Movimento, acumulada durante o combate (L172); a unidade de contagem por metro é interpretação',
                    }),
                ],
                tiers: [
                    patamar(20, {
                        buff: [
                            buff('esquiva', 1, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '20 m: Você Não Me Pega! (L176)' }),
                            buff('deslocamento', 2, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '20 m: +2 m de Deslocamento (L176)' }),
                        ],
                    }),
                    patamar(40, {
                        buff: [
                            buff('esquiva', 1, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '40 m: Melhor e Mais Rápido! (L180)' }),
                            buff('deslocamento', 3, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '40 m: +3 m de Deslocamento (L180)' }),
                        ],
                    }),
                    patamar(60, {
                        buff: [
                            buff('esquiva', 2, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '60 m: Inalcançável! (L184)' }),
                            buff('deslocamento', 3, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '60 m: +3 m de Deslocamento (L184)' }),
                        ],
                        note: '60 m: a cada Supressão em inimigo, o aliado mais próximo faz VIT CD 12 (L186); pendência abaixo',
                    }),
                    patamar(80, {
                        buff: [
                            buff('esquiva', 2, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '80 m: Vivendo e Vibrante! (L188)' }),
                            buff('deslocamento', 3, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '80 m: +3 m de Deslocamento (L188)' }),
                        ],
                        note: '80 m: CD do teste de VIT para recuperação cai para 10 (L192)',
                    }),
                    patamar(100, {
                        buff: [
                            buff('esquiva', 2, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '100 m: Muito Adiante! (L196)' }),
                            buff('deslocamento', 4, { target: 'self', duration: 'combate', stacking: 'substitui', condition: '100 m: +4 m de Deslocamento (L196)' }),
                        ],
                        note: '100 m: CD do teste de VIT para recuperação cai para 8 (L198)',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L172: a distância conta só quando percorrida por Ações de Movimento: escopo de ganho com condição de ação, tipado como movimento.',
            'L186: a 60 m, sempre que um inimigo receber Supressão, o aliado mais próximo pode fazer VIT CD 12 e, se passar, recupera 1d6 PDV: efeito em outro personagem sem campo.',
            'L200: os bônus de um novo estágio substituem os anteriores: tipado com stacking substitui em cada buff.',
            'L202: a distância permanece registrada durante o combate e o praticante avança pelos estágios sem reiniciar a contagem: clearsAt combate.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Nível da 3ª Forma (Paralelos e Inevitáveis): dano automático na linha; custo de ativação e manutenção por turno. */
function paralelos(level, src, alcance, danos, pdrAtivacao) {
    return nivel(level, src, 'ataque', {
        cost: {
            pdr: pdrAtivacao,
            upkeep: { amount: 1, resource: 'PDR', per: 'turno' },
        },
        range: { m: alcance, target: 'inimigo' },
        damage: danos,
        unresolved: [
            `${src.split(';')[0]}: dano automático sem rolagem de Acerto ao cruzar ou tocar a linha; o vínculo rompe se a distância passar do alcance (L96).`,
        ],
    });
}

/** 1ª Forma: uma variação por efeito, com PDR por turno de 1 a 3 e duração de 3 ou 4 turnos (L44-L50). */
function rosas(itemKey, variantLabel, alvo) {
    const niveis = [
        ['L44', 1, 1, 3],
        ['L46', 2, 2, 3],
        ['L48', 3, 2, 4],
        ['L50', 4, 3, 4],
    ];
    return forma({
        ordinal: 1,
        itemKey,
        groupKey: 'cerejeira.1',
        variantLabel,
        name: 'Círculo de Rosas / Prisão de Rosas',
        nameJp: 'Ichi no Kata - Bara no Wa',
        sheet: `${FILE}:L32-L52`,
        maneuver: ATAQUE,
        unresolved: [
            'L52: não pode ser usada em si mesmo; um mesmo alvo não recebe círculos múltiplos para acumular: restrição de alvo sem campo.',
        ],
        levels: niveis.map(([src, pdr, valor, turnos], i) =>
            nivel(i + 1, src, 'recurso', {
                cost: { pdr },
                resource: [
                    alvo === 'aliado'
                        ? recurso('PDR', { target: 'aliado', gain: valor, when: 'turno', condition: `Círculo de Rosas: aliado recupera ${valor} PDR no início de cada turno, por ${turnos} turnos (${src})` })
                        : recurso('PDR', { target: 'inimigo', spend: valor, when: 'turno', condition: `Prisão de Rosas: inimigo perde ${valor} PDR no início de cada turno, por ${turnos} turnos (${src})` }),
                ],
                unresolved: [`${src}: a duração de ${turnos} turnos não tem campo em recurso (RESOURCE não tem duração).`],
            })
        ),
    });
}

export const FORMAS = [
    /* 1ª Forma, Ataque, duas variações: Círculo de Rosas (aliado recupera PDR) e Prisão de Rosas (inimigo perde PDR); 3 ou 4 turnos (L32-L52). */
    rosas('cerejeira.1.1', 'Círculo de Rosas', 'aliado'),
    rosas('cerejeira.1.2', 'Prisão de Rosas', 'inimigo'),
    /* 2ª Forma, Especial: corredor de 5 m de comprimento; ataques inimigos recebem -2 ou -3; aliados +1 ou +2 (L62-L74). */
    forma({
        ordinal: 2,
        itemKey: 'cerejeira.2',
        name: 'Natureza Efêmera',
        nameJp: 'Ni no Kata - Hakanai Seishitsu',
        sheet: `${FILE}:L56-L74`,
        maneuver: ESPECIAL,
        unresolved: [
            'L62: o corredor tem 2 m de largura, e o contrato só tem comprimento (area.length); a largura fica sem campo.',
            'L74: os efeitos só valem para ataques que atendam às condições de posicionamento do corredor: condição de origem sem campo.',
        ],
        levels: [
            nivel(1, 'L66;L62', 'utilidade', {
                cost: { pdr: 2 },
                area: { shape: 'linha', radius: null, length: 5, maxTargets: null, includesAllies: true, turns: null },
                buff: [
                    buff('acerto', -2, {
                        target: 'alvo',
                        duration: 'enquanto-area',
                        condition: 'ataques inimigos que atravessam ou têm origem no corredor, até o início do próximo turno do praticante (L66)',
                    }),
                ],
            }),
            nivel(2, 'L68;L62', 'utilidade', {
                cost: { pdr: 2 },
                area: { shape: 'linha', radius: null, length: 5, maxTargets: null, includesAllies: true, turns: null },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'enquanto-area',
                        condition: 'penalidade de -3 nos ataques inimigos, mesma duração (L68)',
                    }),
                ],
            }),
            nivel(3, 'L70;L62', 'utilidade', {
                cost: { pdr: 3 },
                area: { shape: 'linha', radius: null, length: 5, maxTargets: null, includesAllies: true, turns: null },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'enquanto-area',
                        condition: 'mantém -3 nos ataques inimigos, até o final do próximo turno do praticante (L70)',
                    }),
                    buff('acerto', 1, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: '+1 no Acerto de aliados que atacam a partir do corredor, mesma duração (L70)',
                    }),
                ],
            }),
            nivel(4, 'L72;L62', 'utilidade', {
                cost: { pdr: 3 },
                area: { shape: 'linha', radius: null, length: 5, maxTargets: null, includesAllies: true, turns: null },
                buff: [
                    buff('acerto', -3, {
                        target: 'alvo',
                        duration: 'enquanto-area',
                        condition: 'mantém -3 nos ataques inimigos (L72)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: '+2 no Acerto de aliados que atacam a partir do corredor (L72)',
                    }),
                ],
            }),
        ],
    }),
    /* 3ª Forma, Única: fio de espinhos com dano automático na linha; custo de ativação e 1 PDR por turno (L84-L110). */
    forma({
        ordinal: 3,
        itemKey: 'cerejeira.3',
        name: 'Paralelos e Inevitáveis',
        nameJp: 'San no Kata - Rui-ji ni Tsuzuken-sei',
        sheet: `${FILE}:L78-L110`,
        maneuver: UNICA,
        unresolved: [
            'L98: sinergia com o aliado vinculado: a cada acerto do fio, o aliado recebe um benefício da sua Respiração (Água, Flores, Insetos, Madeira ou Grama), sem campo de efeito em outro personagem.',
            'L102: Água: reduz em 1 turno a recarga do 8º Estilo da Água, se estiver em recarga: efeito em outra Respiração sem campo.',
            'L104: Flores: a semente plantada no inimigo atingido desabrocha sem gastar PDR: efeito em outra Respiração sem campo.',
            'L106: Insetos: a próxima Dança da Libélula recebe +1 no Acerto das seis rolagens, +2 no Nível 3 ou 4 do vínculo: efeito em outra Respiração sem campo.',
            'L108: Madeira: recupera 1 PDR por inimigo atingido pelo fio: efeito no aliado sem campo.',
            'L110: Grama: +1 na próxima rolagem de Acerto por inimigo atingido, acumulando até o Nível de Respiração do praticante da Cerejeira: efeito em outra Respiração sem campo.',
        ],
        levels: [
            paralelos(1, 'L88', 5, [dmg('1d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' })], 2),
            paralelos(2, 'L90', 6, [
                dmg('1d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' }),
                dmg('1d4', { type: 'Cortante', scope: 'alvo', when: 'sempre' }),
            ], 2),
            paralelos(3, 'L92', 8, [
                dmg('2d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' }),
                dmg('1d4', { type: 'Cortante', scope: 'alvo', when: 'sempre' }),
            ], 3),
            paralelos(4, 'L94', 10, [
                dmg('2d6', { type: 'Perfurante', scope: 'alvo', when: 'sempre' }),
                dmg('2d4', { type: 'Cortante', scope: 'alvo', when: 'sempre' }),
            ], 3),
        ],
    }),
    /* 4ª Forma, Ataque: explosão quando o inimigo se move na área; teste de 1d20 sem modificadores contra CD (L118-L138). */
    forma({
        ordinal: 4,
        itemKey: 'cerejeira.4',
        name: 'A Maldição do Jardim',
        nameJp: 'Shi no Kata - Teien no Noroi',
        sheet: `${FILE}:L114-L138`,
        maneuver: ATAQUE,
        unresolved: [
            'L134: aliados também são atingidos; os que falham no teste recebem 1d6 de Concussão (scope aliado, em cada nível): a mesma rolagem do alvo não se aplica ao aliado, sem campo de teto por explosão.',
            'L136: a Supressão impede Kekkijutsus até o fim do turno em que o inimigo a recebeu: duração aproximada por proximo-turno.',
            'L138: a Supressão depende só da comparação de atributos indicada, sem rolagem: condição de atributo (FDV contra VIT) não existe em APPLY_CONDITIONS.',
            'L122: a área afetada não tem raio na ficha: sem campo de área (area fica nulo).',
        ],
        levels: [
            nivel(1, 'L126;L134', 'ataque-teste-alvo', {
                cost: { pdr: 2 },
                test: teste('', { base: 12 }, { who: 'alvo', onFail: 'dano' }),
                damage: [dmg('2d6', { type: 'Concussão', scope: 'alvo', when: 'falha-no-teste' }), dmg('1d6', { type: 'Concussão', scope: 'aliado', when: 'falha-no-teste' })],
            }),
            nivel(2, 'L128;L134', 'ataque-teste-alvo', {
                cost: { pdr: 4 },
                test: teste('', { base: 14 }, { who: 'alvo', onFail: 'dano' }),
                damage: [dmg('4d6', { type: 'Concussão', scope: 'alvo', when: 'falha-no-teste' }), dmg('1d6', { type: 'Concussão', scope: 'aliado', when: 'falha-no-teste' })],
            }),
            nivel(3, 'L130;L134', 'ataque-teste-alvo', {
                cost: { pdr: 6 },
                test: teste('', { base: 15 }, { who: 'alvo', onFail: 'dano-e-status' }),
                damage: [dmg('4d6', { type: 'Concussão', scope: 'alvo', when: 'falha-no-teste' }), dmg('1d6', { type: 'Concussão', scope: 'aliado', when: 'falha-no-teste' })],
                apply: [status('supressao_kekkijutsu', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' })],
            }),
            nivel(4, 'L132;L134', 'ataque-teste-alvo', {
                cost: { pdr: 8 },
                test: teste('', { base: 15 }, { who: 'alvo', onFail: 'dano-e-status' }),
                damage: [dmg('6d6', { type: 'Concussão', scope: 'alvo', when: 'falha-no-teste' }), dmg('1d6', { type: 'Concussão', scope: 'aliado', when: 'falha-no-teste' })],
                apply: [status('supressao_kekkijutsu', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' })],
            }),
        ],
    }),
    /* 5ª Forma, Reação: ataque complementar com a arma e dado extra, após um aliado acertar Ataque Padrão (L148-L160). */
    forma({
        ordinal: 5,
        itemKey: 'cerejeira.5',
        name: 'Baile de Primavera',
        nameJp: 'Go no Kata - Supuringuburu',
        sheet: `${FILE}:L142-L160`,
        maneuver: REACAO,
        unresolved: [
            'L156: empurrão de 2 m só em Acerto Crítico, encerrando o engajamento com os aliados: o push do contrato é incondicional.',
            'L158: Resistências do inimigo anuladas até o início do próximo turno dele: duração de anulação sem campo.',
            'L160: só pode ser usada se o inimigo estiver dentro do alcance da arma do praticante: requisito de alcance sem campo (distancia-minima mede o oposto).',
        ],
        levels: [
            ['L152', '1d4', 1],
            ['L154', '2d4', 1],
            ['L156', '3d4', 2],
            ['L158', '4d4', 2],
        ].map(([src, dados, pdr], i) =>
            nivel(i + 1, src, 'reacao-contra-ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                requires: [{ kind: 'aliado-proximo', value: 'aliado acertou Ataque Padrão contra inimigo no alcance da arma (L150)' }],
                damage: [
                    DA_ARMA_CONTRA,
                    dmg(dados, { type: 'indefinido', scope: 'contra-ataque', when: 'acerto' }),
                ],
            })
        ),
    }),
    /* 7ª Forma, Completa: cura de aliado a distância; exige 60 m acumulados pela 6ª Forma; Nível 1 é lacuna (L210-L224). */
    forma({
        ordinal: 7,
        itemKey: 'cerejeira.7',
        name: 'Nada Mais Importa!',
        nameJp: 'Shichi no Kata - Hoka ni wa Nani mo Kankei Arimasen!',
        sheet: `${FILE}:L206-L224`,
        maneuver: COMPLETA,
        unresolved: [
            'L224: o mesmo aliado não recebe a técnica de novo até o fim do próximo turno do praticante da Cerejeira: limite por alvo sem campo.',
        ],
        levels: [
            gap(1, 'L216'),
            nivel(2, 'L218', 'recurso', {
                cost: { pdr: 3 },
                requires: [{ kind: 'estado-ativo', value: '60 m acumulados pela 6ª Forma, em Inalcançável, Vivendo e Vibrante ou Muito Adiante (L214)' }],
                range: { m: 7, target: 'aliado' },
                resource: [
                    recurso('PDV', { target: 'aliado', gain: 0, dice: '2d4', attrs: [], when: 'uso', condition: 'Nível 2: 2d4 PDV de um aliado a até 7 m (L218)' }),
                    recurso('PDR', { target: 'aliado', gain: 0, dice: '1d4', attrs: [], when: 'uso', condition: 'Nível 2: 1d4 PDR de um aliado a até 7 m (L218)' }),
                ],
            }),
            nivel(3, 'L220', 'recurso', {
                cost: { pdr: 3 },
                requires: [{ kind: 'estado-ativo', value: '60 m acumulados pela 6ª Forma (L214)' }],
                range: { m: 9, target: 'aliado' },
                resource: [
                    recurso('PDV', { target: 'aliado', gain: 0, dice: '2d6', attrs: [], when: 'uso', condition: 'Nível 3: 2d6 PDV, alcance de 9 m (L220)' }),
                    recurso('PDR', { target: 'aliado', gain: 0, dice: '1d6', attrs: [], when: 'uso', condition: 'Nível 3: 1d6 PDR, alcance de 9 m (L220)' }),
                ],
            }),
            nivel(4, 'L222', 'recurso', {
                cost: { pdr: 3 },
                requires: [{ kind: 'estado-ativo', value: '60 m acumulados pela 6ª Forma (L214)' }],
                range: { m: 9, target: 'aliado' },
                resource: [
                    recurso('PDV', { target: 'aliado', gain: 0, dice: '2d8', attrs: [], when: 'uso', condition: 'Nível 4: 2d8 PDV, alcance de 9 m (L222)' }),
                    recurso('PDR', { target: 'aliado', gain: 0, dice: '1d8', attrs: [], when: 'uso', condition: 'Nível 4: 1d8 PDR, alcance de 9 m (L222)' }),
                ],
                buff: [buff('dano-final', 0, { target: 'aliado', dice: '2d8', duration: 'proximo-ataque', condition: '+2d8 de dano na próxima técnica de Respiração bem-sucedida do aliado (L222)' })],
                unresolved: ['L222: o dano é causado pelo aliado (buff no aliado); a técnica dele não é tipada aqui: sem campo de execução por outro personagem.'],
            }),
        ],
    }),
];

export const COMBOS = [];
