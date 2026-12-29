/**
 * Respiração da Serpente, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Serpente.md.
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Efeitos condicionados a Anéis de
 * Cerco (estado próprio, fora de statuses.mjs) não entram em `apply`: ficam em `unresolved` com a linha.
 */
import { buff, dmg, forma, ganho, manobra, nivel, passiva, patamar, perda, recursoPassiva, status } from './base.mjs';
export const KEY = 'serpente';
export const FILE = 'Respiração da Serpente.md';
/** Linhas que não viram Item: frontmatter/introdução e as regras de status e de dano do fim da ficha. */
export const LORE = Object.freeze([
    { from: 1, to: 23, kind: 'frontmatter', title: 'Frontmatter e introdução da Respiração da Serpente' },
    { from: 170, to: 174, kind: 'notas', title: 'Regras de Status, Tipos de Dano e Furtividade' },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const DA_ARMA = () => dmg('', { type: 'da-arma', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Anéis de Cerco',
        sheet: `${FILE}:L24-L36`,
        kind: 'passiva',
        order: 1,
        src: 'L26;L28;L30;L32;L34;L36',
        resources: [
            recursoPassiva({
                name: 'Anéis de Cerco',
                unit: 'Anel',
                cap: 5,
                gains: [
                    ganho('acerto', 1, {
                        condition: 'acerto de Forma após mudar o ângulo de ataque com deslocamento de pelo menos 1,5 m (L26); 1 por ação (L28)',
                    }),
                ],
                losses: [
                    perda('', 'Desengajar remove 2 Anéis (L36)', 2),
                    perda('', 'alvo se afastar mais de 9 m, praticante Atordoado ou Inconsciente, ou fim do combate (L36)'),
                ],
                tiers: [
                    patamar(1, {
                        buff: [
                            buff('acerto', 1, {
                                target: 'alvo',
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: '1–2 Anéis: +1 de Acerto contra o alvo (L30)',
                            }),
                        ],
                    }),
                    patamar(3, {
                        buff: [
                            buff('acerto', 2, {
                                target: 'alvo',
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: '3–4 Anéis: +2 de Acerto contra o alvo (L32)',
                            }),
                            buff('bloqueio', -1, {
                                target: 'alvo',
                                duration: 'enquanto-acumulo',
                                stacking: 'substitui',
                                condition: '3–4 Anéis: −1 no Bloqueio do alvo contra o praticante (L32)',
                            }),
                        ],
                    }),
                    patamar(5, {
                        buff: [
                            buff('vantagem-acerto', 1, {
                                target: 'self',
                                duration: 'proximo-ataque',
                                condition: 'O Bote: consome os 5 Anéis; próximo ataque contra o alvo (L34)',
                            }),
                        ],
                        damage: [dmg('2d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                        apply: [status('desequilibrado', { condition: 'acerto', once: true })],
                        note: 'O Bote: uma vez por alvo por combate (L34)',
                    }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L28: limite de 5 Anéis por alvo e de 1 por ação: o limite por ação não tem campo no recurso.',
            'L34: O Bote consome os 5 Anéis e é uma vez por alvo por combate: o consumo total do recurso e a trava por alvo não têm campo.',
            'L36: desaparecimento por distância, estado do praticante ou fim do combate: condições de perda sem campo de distância.',
        ],
    }),
    passiva({
        name: 'Cobra Familiar',
        sheet: `${FILE}:L146-L166`,
        kind: 'passiva',
        order: 2,
        src: 'L148;L152;L154;L156;L158;L164;L166',
        effects: [
            { name: 'PDV da Cobra', note: '10 + Nível de Personagem + CAR (L152)' },
            { name: 'Instinto Compartilhado', note: '+1 em Esquiva ou Bloqueio, escolhido no início do combate (L154)' },
            { name: 'Percepção', note: '+2 em testes de SAB ou INT para perceber ameaças que a cobra observe (L156)' },
            { name: 'Orientação', note: 'identifica a posição aproximada de inimigos a até 3 m quando a visão está prejudicada (L158)' },
            { name: 'Defesa Compartilhada', note: 'Reação, gasta 1 PDR: +2 em uma Defesa contra ataque físico (L164)' },
            { name: 'Sacrifício', note: 'uma vez por combate, Reação a Acerto Crítico recebido: vira acerto normal; cobra incapacitada pelo restante do combate (L166)' },
        ],
        unresolved: [
            'L160: Ataque da Serpente (1d20 + 2; 1d4 + Nível de Respiração Perfurante, Ação Única): a passiva não tem campo de ataque de companheiro.',
            'L162: Interferência (Desequilibrado se o ataque da cobra superar a Defesa em 3 ou mais; uma vez por rodada): condição de margem sem campo.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Corte Sinuoso da Serpente: Especial; +1 de Acerto e dano Cortante no próximo Ataque Padrão. */
    forma({
        ordinal: 1,
        itemKey: 'serpente.1',
        name: 'Corte Sinuoso da Serpente',
        nameJp: 'Ichi no Kata - Idagiri',
        sheet: `${FILE}:L40-L56`,
        maneuver: ESPECIAL,
        unresolved: ['L46: "próximo Ataque Padrão realizado no turno": a janela do turno não tem campo; usa escopo proximo-ataque.'],
        levels: [
            ['L48', 1, '1d4'],
            ['L50', 1, '1d6'],
            ['L52', 2, '2d4'],
            ['L54', 2, '2d6'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L46;L56`, 'dano-proximo-ataque', {
                cost: { pdr },
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'soma' })],
                damage: [dmg(die, { type: 'Cortante', scope: 'proximo-ataque', when: 'acerto' })],
            })
        ),
    }),
    /* 2ª Presas Venenosas da Cabeça Estreita: Ataque; avança 3 m sem Ataque de Oportunidade; dano da arma + 1d4 a 2d8 + DEX. */
    forma({
        ordinal: 2,
        itemKey: 'serpente.2',
        name: 'Presas Venenosas da Cabeça Estreita',
        nameJp: 'Ni no Kata - Kyōzu no Dokuga',
        sheet: `${FILE}:L60-L78`,
        maneuver: ATAQUE,
        unresolved: ['L78: a técnica não aplica Envenenamento: nenhum efeito tipado, apenas registro da ficha.'],
        levels: [
            ['L68', 2, '1d4', ''],
            ['L70', 2, '1d6', ''],
            ['L72', 3, '2d4', 'L72: Sangramento de 1d4 por 2 turnos só com 2 ou mais Anéis prévios: condição de Anéis sem campo; não aplicado.'],
            ['L74', 3, '2d8', 'L74: o Sangramento condicional sobe para 1d6 por 2 turnos: não tipado (depende de Anéis).'],
        ].map(([line, pdr, die, pend], i) =>
            nivel(i + 1, `${line};L66;L76;L78`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                buff: [buff('acerto', 1, { target: 'self', duration: 'ataque', condition: 'alvo pelas costas ou pelo flanco (L76)' })],
                damage: [DA_ARMA(), dmg(die, { type: 'Cortante', attrs: ['DEX'], scope: 'alvo', when: 'acerto' })],
                move: { distance: 3, noOA: true },
                unresolved: pend ? [pend] : [],
            })
        ),
    }),
    /* 3ª Estrangulamento Espiral: Ataque; dano da arma + 1d4 a 2d6 Cortante; cada Acerto aplica 1 Anel de Cerco. */
    forma({
        ordinal: 3,
        itemKey: 'serpente.3',
        name: 'Estrangulamento Espiral',
        nameJp: 'San no Kata - Toguro Jime',
        sheet: `${FILE}:L82-L98`,
        maneuver: ATAQUE,
        unresolved: ['L98: Anel de Cerco ao acertar, mesmo sem deslocamento: ganho de recurso sem campo no nível.'],
        levels: [
            ['L90', 2, '1d4', ''],
            ['L92', 2, '1d6', 'L92: Desequilibrado com 2 ou mais Anéis prévios: condição de Anéis sem campo; não aplicado.'],
            ['L94', 3, '2d4', 'L94: com 3 ou mais Anéis, teste de FOR contra CD 10 + DEX (falha: Restrição de Movimentos até o início do próximo turno do praticante): condição não tipada.'],
            ['L96', 3, '2d6', 'L96: mantém os efeitos anteriores e aplica Desequilibrado em falha no teste: não tipado.'],
        ].map(([line, pdr, die, pend], i) =>
            nivel(i + 1, `${line};L88`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: pend ? [pend] : [],
            })
        ),
    }),
    /* 4ª Réptil de Duas Cabeças: Ataque; avança 1,5 m e ataca como um único golpe; dano da arma + 2d4 a 4d6. */
    forma({
        ordinal: 4,
        itemKey: 'serpente.4',
        name: 'Réptil de Duas Cabeças',
        nameJp: 'Shi no Kata - Keija Sōsei',
        sheet: `${FILE}:L102-L118`,
        maneuver: ATAQUE,
        unresolved: ['L118: avanço e corte resolvidos como um único ataque; Anel de Cerco após acerto com avanço: ganho sem campo.'],
        levels: [
            ['L110', 2, '2d4', ''],
            ['L112', 2, '2d6', ''],
            ['L114', 3, '3d6', 'L114: Desequilibrado se superar a Defesa em 3 ou mais: margem de Defesa sem campo; não aplicado.'],
            ['L116', 4, '4d6', 'L116: contra alvos com 3 ou mais Anéis, −2 em Bloqueio contra esta Forma: condição de Anéis sem campo; não aplicado.'],
        ].map(([line, pdr, die, pend], i) =>
            nivel(i + 1, `${line};L108;L118`, 'ataque', {
                cost: { pdr },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA(), dmg(die, { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                move: { distance: 1.5, noOA: false },
                unresolved: pend ? [pend] : [],
            })
        ),
    }),
    /* 5ª Serpente Deslizante: Ataque; ataca até 2 a 4 inimigos com o dano da arma; 1 Anel por inimigo atingido. */
    forma({
        ordinal: 5,
        itemKey: 'serpente.5',
        name: 'Serpente Deslizante',
        nameJp: 'Go no Kata - En\'en Chōda',
        sheet: `${FILE}:L122-L142`,
        maneuver: ATAQUE,
        unresolved: [
            'L140: 1 Anel de Cerco por inimigo atingido: ganho por alvo sem campo.',
            'L142: Troca de Pele Cromática (crítico; gasta 2 PDR para deslocar 1,5 m sem Ataque de Oportunidade e +2 na próxima Esquiva): opção de crítico não tipada.',
        ],
        levels: [
            ['L130', 2, 2, '', 'L130: "até 2 inimigos": o número de alvos é escolhido, o contrato tem count fixo.'],
            ['L132', 3, 3, '', 'L132: "até 3 inimigos": número de alvos escolhido, count fixo no contrato.'],
            ['L134', 3, 3, 'L134: +2 de Acerto só nos ataques adicionais: escopo de bônus por ataque sem campo.', ''],
            ['L136', 4, 4, 'L136: deslocamento de 1,5 m sem Ataques de Oportunidade se todos acertarem: condição não tipada.', 'L136: "até 4 inimigos": número de alvos escolhido, count fixo no contrato.'],
        ].map(([line, pdr, count, pend1, pend2], i) =>
            nivel(i + 1, `${line};L128;L138`, 'ataque-multiplo', {
                cost: { pdr },
                attack: { roll: 'acerto', count, perAttackRoll: true },
                damage: [DA_ARMA()],
                buff: i >= 2 ? [buff('acerto', 2, { target: 'self', duration: 'ataque', condition: 'ataques adicionais (L134)' })] : [],
                move: i === 3 ? { distance: 1.5, noOA: true } : null,
                unresolved: [pend1, pend2].filter(Boolean),
            })
        ),
    }),
];
/* ------------------------------------------------------------------ combinações */
export const COMBOS = [];
