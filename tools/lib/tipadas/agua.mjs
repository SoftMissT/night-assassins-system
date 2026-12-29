/**
 * Respiração da Água, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Água.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. "INT + 2d6" vira dano com atributo; "2 × INT" vira o atributo repetido. Escalas de Deslocamento,
 * limites diários, alcance de proteção por distância e cadeias de sinergia que a ficha não tipa ficam em `unresolved`.
 */
import { buff, dmg, extra, forma, gap, manobra, nivel, passiva, recurso, teste, status } from './base.mjs';
export const KEY = 'agua';
export const FILE = 'Respiração da Água.md';
/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 19,
        kind: 'frontmatter',
        title: 'Frontmatter e introdução da Respiração da Água',
    },
]);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE_OU_ESPECIAL = manobra('Ataque ou Especial', 'or', ['ataque', 'especial']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA_OU_ATAQUE_MOVIMENTO = manobra('Completa (ativação) / Ataque + Movimento (manutenção)', 'or', [
    'completa',
    'ataque',
    'movimento',
]);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Máscara de Porcelana',
        sheet: `${FILE}:L20-L24`,
        kind: 'regra',
        order: 1,
        src: 'L24',
        unresolved: [
            'L22: regra opcional (fora da mecânica padrão): ao iniciar um combate contra inimigo de Nível de Personagem superior ao seu, recebe +1 PDR; inimigos recebem +1 nas rolagens para encontrá-lo antes do combate.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Barra de Superfície da Água: Única; próximo ataque bem-sucedido recebe dano extra (não é Efeito de Contato). */
    forma({
        ordinal: 1,
        itemKey: 'agua.1',
        name: 'Barra de Superfície da Água',
        nameJp: 'Ichi no Kata - Minamo Giri',
        sheet: `${FILE}:L28-L42`,
        maneuver: UNICA,
        unresolved: [
            'L34: o dano acrescentado ao próximo ataque bem-sucedido não é Efeito de Contato; o tipo de dano segue o do ataque (tipo da arma).',
        ],
        levels: [
            nivel(1, 'L36;L32;L34', 'dano-proximo-ataque', {
                cost: { pdr: 1 },
                damage: [dmg('1d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
            }),
            nivel(2, 'L38;L32;L34', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [dmg('2d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
            }),
            nivel(3, 'L40;L32;L34', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [dmg('3d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
            }),
            nivel(4, 'L42;L32;L34', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [dmg('4d6', { type: 'da-arma', scope: 'proximo-ataque', when: 'acerto' })],
            }),
        ],
    }),
    /* 2º Roda D'Água: Ataque ou Especial; DEX CD 12 antes (falha = sem PDR); Ataque Padrão com Vantagem; INT + dados. */
    forma({
        ordinal: 2,
        itemKey: 'agua.2',
        name: "Roda D'Água",
        nameJp: 'Ni no Kata - Mizu Guruma',
        sheet: `${FILE}:L46-L64`,
        maneuver: ATAQUE_OU_ESPECIAL,
        unresolved: [
            'L52: teste de DEX CD 12 antes do ataque (do praticante); em falha a técnica não é executada e nenhum PDR é consumido (pdrCondition sucesso-preparacao).',
            'L56: mesmo que o inimigo seja bem-sucedido na Esquiva ou no Bloqueio, recebe metade do dano (sem campo: o teste é do alvo, e a Forma só tem um teste, o do praticante).',
            'L64: pode ser executada como Ação Especial combinada com Barra de Superfície da Água, ou pagando 1 PDR adicional ao custo normal.',
        ],
        levels: [
            nivel(1, 'L56;L50;L52;L54', 'ataque-preparado', {
                cost: { pdr: 2, pdrCondition: 'sucesso-preparacao' },
                attack: { roll: 'acerto', advantage: true },
                damage: [dmg('2d6', { attrs: ['INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                test: teste('DEX', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(2, 'L58;L50;L52;L54', 'ataque-preparado', {
                cost: { pdr: 3, pdrCondition: 'sucesso-preparacao' },
                attack: { roll: 'acerto', advantage: true },
                damage: [dmg('3d6', { attrs: ['INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                test: teste('DEX', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(3, 'L60;L50;L52;L54', 'ataque-preparado', {
                cost: { pdr: 3, pdrCondition: 'sucesso-preparacao' },
                attack: { roll: 'acerto', advantage: true },
                damage: [dmg('4d6', { attrs: ['INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                test: teste('DEX', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(4, 'L62;L50;L52;L54', 'ataque-preparado', {
                cost: { pdr: 4, pdrCondition: 'sucesso-preparacao' },
                attack: { roll: 'acerto', advantage: true },
                damage: [dmg('4d6', { attrs: ['INT', 'INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                test: teste('DEX', { base: 12 }, { onFail: 'nada', who: 'self' }),
                unresolved: [
                    'L62: o bônus de INT é dobrado (2 × INT) além dos 4d6; o campo `attrs` repete INT para representar o dobro.',
                ],
            }),
        ],
    }),
    /* 3º Dança da Corrente Rápida: Completa; até três inimigos diferentes, Acerto contra cada um; local aberto. */
    forma({
        ordinal: 3,
        itemKey: 'agua.3',
        name: 'Dança da Corrente Rápida',
        nameJp: 'San no Kata - Ryūryū Mai',
        sheet: `${FILE}:L68-L88`,
        maneuver: COMPLETA,
        unresolved: [
            'L76: requisito de estar em local aberto: sem campo de requisito de ambiente.',
            'L86: um mesmo inimigo não pode ser atingido mais de uma vez durante a execução.',
            'L88: com Respingos de Água ativo (9º Estilo), pode executar esta técnica como Ação de Ataque, em vez de Ação Completa.',
        ],
        levels: [
            nivel(1, 'L78;L74;L76;L86;L88', 'ataque-multiplo', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', count: 3 },
                damage: [dmg('', { attrs: ['INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(2, 'L80;L74;L76;L86;L88', 'ataque-multiplo', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', count: 3, attrs: ['INT'] },
                damage: [dmg('', { attrs: ['INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(3, 'L82;L74;L76;L86;L88', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 3, attrs: ['INT'], bonus: 1 },
                damage: [dmg('', { attrs: ['INT'], flat: 1, type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                unresolved: ['L82: os bônus de Acerto e dano aumentam para INT + 1 (o +1 está em `bonus` e `flat`).'],
            }),
            nivel(4, 'L84;L74;L76;L86;L88', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 3, attrs: ['INT'], bonus: 2 },
                damage: [dmg('', { attrs: ['INT'], flat: 2, type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                unresolved: ['L84: os bônus de Acerto e dano aumentam para INT + 2 (o +2 está em `bonus` e `flat`).'],
            }),
        ],
    }),
    /* 4º Maré Impressionante: Especial; todos os níveis; 1 PDR; Ataque Padrão extra após finalizar ou Acerto Crítico. */
    forma({
        ordinal: 4,
        itemKey: 'agua.4',
        name: 'Maré Impressionante',
        nameJp: 'Shi no Kata - Uchishio',
        sheet: `${FILE}:L92-L104`,
        maneuver: ESPECIAL,
        unresolved: [
            'L100: todos os níveis: ao finalizar um inimigo ou acertar Acerto Crítico, executa imediatamente um Ataque Padrão contra outro inimigo a distância máxima igual ao Deslocamento Padrão; a reativação em sucesso custa 1 PDR de novo.',
            'L104: cada ativação corresponde a um único ataque; a reativação sucessiva é um efeito próprio desta técnica.',
        ],
        levels: [
            nivel(1, 'L100;L96;L98;L102;L104', 'ataque-extra', {
                cost: { pdr: 1 },
                attack: { extraAttacks: 1 },
                unresolved: ['L100: gatilho (finalizar inimigo ou Acerto Crítico) sem campo.'],
            }),
            nivel(2, 'L100;L96;L98;L102;L104', 'ataque-extra', {
                cost: { pdr: 1 },
                attack: { extraAttacks: 1 },
                unresolved: ['L100: gatilho (finalizar inimigo ou Acerto Crítico) sem campo.'],
            }),
            nivel(3, 'L100;L96;L98;L102;L104', 'ataque-extra', {
                cost: { pdr: 1 },
                attack: { extraAttacks: 1 },
                unresolved: ['L100: gatilho (finalizar inimigo ou Acerto Crítico) sem campo.'],
            }),
            nivel(4, 'L100;L96;L98;L102;L104', 'ataque-extra', {
                cost: { pdr: 1 },
                attack: { extraAttacks: 1 },
                unresolved: ['L100: gatilho (finalizar inimigo ou Acerto Crítico) sem campo.'],
            }),
        ],
    }),
    /* 5º Chuva Misericordiosa de um Dia Seco: Especial; alvo rendido ou Atordoado; Nível 1 indisponível. */
    forma({
        ordinal: 5,
        itemKey: 'agua.5',
        name: 'Chuva Misericordiosa de um Dia Seco',
        nameJp: 'Go no Kata - Kanten no Jiu',
        sheet: `${FILE}:L108-L126`,
        maneuver: ESPECIAL,
        unresolved: [
            'L126: a recuperação de PDR só ocorre se o ataque finalizar o alvo.',
        ],
        levels: [
            gap(1, 'L118;L116'),
            nivel(2, 'L120;L112;L114;L116;L126', 'ataque', {
                cost: { pdr: 0 },
                attack: { roll: 'automatico', critical: 'automatico' },
                requires: [{ kind: 'estado-ativo', value: 'alvo rendido ou Atordoado' }],
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto-critico', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 2,
                        when: 'uso',
                        condition: 'somente se o ataque finalizar o alvo',
                    }),
                ],
                unresolved: [
                    'L120: Acerto Crítico automático, sem rolagem de Acerto; o dano crítico segue a arma (multiplicador sem campo).',
                ],
            }),
            nivel(3, 'L122;L112;L114;L116;L126', 'ataque', {
                cost: { pdr: 0 },
                attack: { roll: 'automatico', critical: 'automatico' },
                requires: [{ kind: 'estado-ativo', value: 'alvo rendido ou Atordoado' }],
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto-critico', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 3,
                        when: 'uso',
                        condition: 'somente se o ataque finalizar o alvo',
                    }),
                ],
                unresolved: ['L122: igual ao Nível 2, com recuperação de 3 PDR se finalizar o alvo.'],
            }),
            nivel(4, 'L124;L112;L114;L116;L126', 'ataque', {
                cost: { pdr: 0 },
                attack: { roll: 'automatico', critical: 'automatico' },
                requires: [{ kind: 'estado-ativo', value: 'alvo rendido ou Atordoado' }],
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto-critico', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                resource: [
                    recurso('PDR', {
                        target: 'self',
                        gain: 4,
                        when: 'uso',
                        condition: 'somente se o ataque finalizar o alvo',
                    }),
                ],
                unresolved: ['L124: igual ao Nível 2, com recuperação de 4 PDR se finalizar o alvo.'],
            }),
        ],
    }),
    /* 6º Torção de Hidromassagem: Ataque; uma rolagem para todos ao redor; 8d6 a 14d6 + DEX. */
    forma({
        ordinal: 6,
        itemKey: 'agua.6',
        name: 'Torção de Hidromassagem',
        nameJp: 'Roku no Kata - Nejire Uzu',
        sheet: `${FILE}:L130-L148`,
        maneuver: ATAQUE,
        unresolved: [
            'L138: submerso em água, +3 na rolagem de Acerto: attack.conditionalBonus só aceita um recurso (min e bônus) e a submersão não é recurso; fica em pendência.',
            'L136: uma única rolagem de Acerto para todos os alvos; o raio do redemoinho não é dito na ficha.',
            'L148: aliados próximos podem ser atingidos; realizam Esquiva ou Bloqueio normalmente, com bônus defensivo igual à DEX do praticante (sem campo).',
            'L140: a ficha diz "redemoinho cortante" na descrição, mas não dá o tipo do dano: fica indefinido.',
        ],
        levels: [
            nivel(1, 'L140;L134;L136;L138;L148', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: null, length: null, maxTargets: null, includesAllies: true, turns: null },
                damage: [dmg('8d6', { attrs: ['DEX'], type: 'indefinido', scope: 'area', when: 'acerto' })],
            }),
            nivel(2, 'L142;L134;L136;L138;L148', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: null, length: null, maxTargets: null, includesAllies: true, turns: null },
                damage: [dmg('10d6', { attrs: ['DEX'], type: 'indefinido', scope: 'area', when: 'acerto' })],
            }),
            nivel(3, 'L144;L134;L136;L138;L148', 'ataque-area', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: null, length: null, maxTargets: null, includesAllies: true, turns: null },
                damage: [dmg('12d6', { attrs: ['DEX'], type: 'indefinido', scope: 'area', when: 'acerto' })],
            }),
            nivel(4, 'L146;L134;L136;L138;L148', 'ataque-area', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                area: { shape: 'circulo', radius: null, length: null, maxTargets: null, includesAllies: true, turns: null },
                damage: [dmg('14d6', { attrs: ['DEX'], type: 'indefinido', scope: 'area', when: 'acerto' })],
            }),
        ],
    }),
    /* 7º Gota de Chuva Penetrante: Reação; INT no Bloqueio contra a ação inimiga; Nível 3 e 4 com 6º a metade do custo. */
    forma({
        ordinal: 7,
        itemKey: 'agua.7',
        name: 'Gota de Chuva Penetrante',
        nameJp: 'Shichi no Kata - Shizuku wa Mondzuki',
        sheet: `${FILE}:L152-L170`,
        maneuver: REACAO,
        unresolved: [
            'L160: a declaração precisa ser feita antes da rolagem de Acerto do inimigo; o bônus vale para todos os ataques da mesma ação inimiga.',
            'L170: o contra-ataque (6º Estilo a metade do custo) só pode ser feito se o praticante ainda tiver a Ação de Ataque disponível.',
        ],
        levels: [
            nivel(1, 'L162;L158;L160', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('bloqueio', 0, { attr: 'INT', target: 'self', duration: 'reacao' })],
            }),
            nivel(2, 'L164;L158;L160', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('bloqueio', 0, { attr: 'INT', target: 'self', duration: 'reacao' })],
            }),
            nivel(3, 'L166;L158;L160;L170', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('bloqueio', 0, { attr: 'INT', target: 'self', duration: 'reacao' })],
                requires: [{ kind: 'bloqueio-sucedido', value: '6º Estilo por metade do custo, após Bloqueio bem-sucedido' }],
                unresolved: [
                    'L166: após um Bloqueio bem-sucedido, executa imediatamente o 6º Estilo pagando metade de seu custo; custo reduzido sem campo (o PDR desta linha é o próprio da Gota).',
                ],
            }),
            nivel(4, 'L168;L158;L160;L170', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('bloqueio', 0, { attr: 'INT', target: 'self', duration: 'reacao' })],
                requires: [{ kind: 'bloqueio-sucedido', value: '6º Estilo por metade do custo, após Bloqueio bem-sucedido' }],
                unresolved: ['L168: mantém a possibilidade do 6º Estilo por metade do custo (sem campo).'],
            }),
        ],
    }),
    /* 8º Força da Cascata: Completa; recarga de 3 turnos; 4d6 + 2 × INT; Nível 2 Atordoa por VIT. */
    forma({
        ordinal: 8,
        itemKey: 'agua.8',
        name: 'Força da Cascata',
        nameJp: 'Hachi no Kata - Takitsubo',
        sheet: `${FILE}:L174-L192`,
        maneuver: COMPLETA,
        unresolved: [
            'L182: recarga de 3 turnos após o uso (limite em cooldown do contrato).',
            'L192: o bônus do Nível 3 considera só os quatro d6 da técnica, sem novos dados.',
        ],
        levels: [
            nivel(1, 'L184;L178;L180;L182;L192', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                limits: { cooldown: 3 },
                damage: [dmg('4d6', { attrs: ['INT', 'INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                unresolved: [
                    'L184: caso acerte, anula as resistências do inimigo pelos próximos dois turnos: não há status de anulação de resistência no catálogo.',
                ],
            }),
            nivel(2, 'L186;L184;L178;L180;L182;L192', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                limits: { cooldown: 3 },
                damage: [dmg('4d6', { attrs: ['INT', 'INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('atordoado', {
                        duration: { turns: 1, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { fromRoll: 'acerto' }, { onSuccess: 'evita', onFail: 'nada' }),
                    }),
                ],
                unresolved: [
                    'L186: o inimigo realiza VIT contra CD igual ao resultado da rolagem de Acerto; falha = Atordoado por um turno (o teste está no status).',
                ],
            }),
            nivel(3, 'L188;L184;L178;L180;L182;L186;L192', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                limits: { cooldown: 3 },
                damage: [dmg('4d6', { attrs: ['INT', 'INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('atordoado', {
                        duration: { turns: 1, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { fromRoll: 'acerto' }, { onSuccess: 'evita', onFail: 'nada' }),
                    }),
                ],
                unresolved: [
                    'L188: acrescenta INT ao dano para cada resultado natural 6 nos 4d6 da técnica: contagem por dado sem campo.',
                ],
            }),
            nivel(4, 'L190;L184;L178;L180;L182;L186;L192', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', advantage: true },
                limits: { cooldown: 3 },
                damage: [dmg('4d6', { attrs: ['INT', 'INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('atordoado', {
                        duration: { turns: 1, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { fromRoll: 'acerto' }, { onSuccess: 'evita', onFail: 'nada' }),
                    }),
                ],
                unresolved: [
                    'L190: igual ao nível anterior, com a rolagem de Acerto feita com Vantagem (`advantage`).',
                    'L188: contagem de 6 naturais por dado (como no Nível 3) sem campo.',
                ],
            }),
        ],
    }),
    /* 9º Respingos de Água: Única; Esquiva +1 (Níveis 1 e 2) ou +3 (Níveis 3 e 4) por 2 turnos; Deslocamento e saltos. */
    forma({
        ordinal: 9,
        itemKey: 'agua.9',
        name: 'Respingos de Água',
        nameJp: 'Ku no Kata - Suiryū Shibuki',
        sheet: `${FILE}:L196-L218`,
        maneuver: UNICA,
        unresolved: [
            'L212: bônus de Deslocamento em metros igual ao Nível de Respiração enquanto o efeito estiver ativo; sucesso automático no teste de salto do 2º Estilo (escala e efeito cruzado sem campo).',
            'L214: enquanto o efeito estiver ativo, gasta 1 PDR e uma Ação Única para permitir que um aliado execute imediatamente uma técnica Especial: sinergia sem campo.',
            'L216: essa utilização não aumenta nem renova os bônus da técnica.',
            'L218: Respirações de sinergia: Flores, Grama e Madeira (sem campo).',
        ],
        levels: [
            nivel(1, 'L204;L200;L202', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 2 })],
            }),
            nivel(2, 'L206;L200;L202', 'utilidade', {
                cost: { pdr: 2 },
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 2 })],
            }),
            nivel(3, 'L208;L200;L202', 'utilidade', {
                cost: { pdr: 4 },
                buff: [buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 2 })],
            }),
            nivel(4, 'L210;L200;L202', 'utilidade', {
                cost: { pdr: 4 },
                buff: [buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 2 })],
            }),
        ],
    }),
    /* 10º O Dragão da Mudança: Completa na ativação; manutenção por FDV (CD 12 +2 por turno); Nível 1 indisponível. */
    forma({
        ordinal: 10,
        itemKey: 'agua.10',
        name: 'O Dragão da Mudança',
        nameJp: 'Jū no Kata - Seisei Ruten',
        sheet: `${FILE}:L222-L263`,
        maneuver: COMPLETA_OU_ATAQUE_MOVIMENTO,
        unresolved: [
            'L226: Tipo de manobra: completa na ativação; ataque + movimento na manutenção (manobra de duas fases, modelada como "ou" com as chaves das duas).',
            'L234-L238: cada execução consecutiva acrescenta dados (+1d8, +2d8, +3d8) até o máximo (6d8, 11d8, 16d8) + INT: escalada e teto por execução, sem campo; o contrato tipa só o primeiro golpe.',
            'L242: a CD começa em 12 no segundo turno e aumenta +2 por turno (CD 14, 16, 18...): a CD do primeiro teste está em `test`; a escalada não tem campo.',
            'L244: em sucesso, pode usar a Ação de Ataque e pagar 1 PDR para executar novamente o Dragão; a manutenção permite reposicionamento de 1,5 m.',
            'L250: 1ª execução recebe 1 Ponto de Exaustão, aplicado uma única vez por ativação (extra por ativação em cada nível).',
            'L251-L254: desgaste progressivo: 4ª execução Ofegante, 6ª Fadiga Corporal, 8ª Fadiga Espiritual (+1 PDR por técnica e -2 em FDV); sem campo de contagem.',
            'L257: interrompe se falhar na manutenção, deixar de executar, perder a Ação de Movimento ou ficar incapacitado.',
            'L259: ao receber dano com o Dragão ativo, teste de FDV CD 12, +1 a cada 10 de dano (máx. CD 18), uma vez por rodada.',
            'L263: combinado com Respingos de Água, cada execução recebe +1d8 de dano, até o Nível de Respiração vezes por combate.',
        ],
        levels: [
            gap(1, 'L232;L226'),
            nivel(2, 'L234;L226;L228;L240;L242;L246', 'ataque', {
                cost: { pdr: 3, extras: [extra('exaustao', 1, 'uso')] },
                attack: { roll: 'acerto' },
                damage: [dmg('2d8', { attrs: ['INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                test: teste('FDV', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(3, 'L236;L226;L228;L240;L242;L246', 'ataque', {
                cost: { pdr: 4, extras: [extra('exaustao', 1, 'uso')] },
                attack: { roll: 'acerto' },
                damage: [dmg('3d8', { attrs: ['INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                test: teste('FDV', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(4, 'L238;L226;L228;L240;L242;L246', 'ataque', {
                cost: { pdr: 5, extras: [extra('exaustao', 1, 'uso')] },
                attack: { roll: 'acerto' },
                damage: [dmg('4d8', { attrs: ['INT'], type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                test: teste('FDV', { base: 12 }, { onFail: 'nada', who: 'self' }),
            }),
        ],
    }),
    /* 11º Calmaria: Reação; anula até 3/5/8 ataques; protege aliado por DEX CD 10/12/14; 1, 2 ou 3 usos por dia. */
    forma({
        ordinal: 11,
        itemKey: 'agua.11',
        name: 'Calmaria',
        nameJp: 'Jū Ichi no Kata - Nagi',
        sheet: `${FILE}:L267-L307`,
        maneuver: REACAO,
        unresolved: [
            'L275: a postura permanece ativa até o início do próximo turno ou até esgotar a capacidade de anulação (duração combinada).',
            'L281: anulação absoluta: não exige rolagem de Bloqueio e anula também ataques que normalmente não permitem Esquiva ou Bloqueio.',
            'L283: cada ataque anulado consome uma unidade; técnica com uma rolagem de Acerto conta como um ataque; múltiplas rolagens contam separadamente.',
            'L289-L291: CD do teste de DEX por distância: até 1,5 m CD 10; acima de 1,5 até 3 m CD 12; acima de 3 até 4,5 m CD 14 (o teste aqui usa a CD base 10; as faixas seguintes não têm campo).',
            'L295: falha não intercepta o ataque; sem gasto de PDR nem de uso diário se a Reação foi só para a proteção; se Calmaria já estava ativa, a falha não encerra a postura.',
            'L297: somente uma tentativa de deslocamento protetor por ativação, e apenas um aliado.',
            'L299: um mesmo ataque que atinja praticante e aliado consome uma anulação para cada um.',
            'L301: não remove condições negativas, não encerra efeitos persistentes do ambiente e não protege fora do alcance.',
            'L305: cada ativação consome uma Reação, 4 PDR e um uso diário; as anulações durante a postura não exigem novas Reações.',
            'L307: não causa dano nem permite contra-atacar.',
            'L278-L280: usos por dia (1, 2 e 3 conforme o nível): limite diário não existe no contrato.',
        ],
        levels: [
            gap(1, 'L277'),
            nivel(2, 'L278;L267;L269;L275;L281;L283;L287;L293;L295;L305', 'utilidade', {
                cost: { pdr: 4 },
                buff: [buff('anulacao', 3, { target: 'self', duration: 'enquanto-acumulo' })],
                range: { m: 1.5, target: 'aliado' },
                test: teste('DEX', { base: 10 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(3, 'L279;L267;L269;L275;L281;L283;L287;L293;L295;L305', 'utilidade', {
                cost: { pdr: 4 },
                buff: [buff('anulacao', 5, { target: 'self', duration: 'enquanto-acumulo' })],
                range: { m: 3, target: 'aliado' },
                test: teste('DEX', { base: 10 }, { onFail: 'nada', who: 'self' }),
            }),
            nivel(4, 'L280;L267;L269;L275;L281;L283;L287;L293;L295;L305', 'utilidade', {
                cost: { pdr: 4 },
                buff: [buff('anulacao', 8, { target: 'self', duration: 'enquanto-acumulo' })],
                range: { m: 4.5, target: 'aliado' },
                test: teste('DEX', { base: 10 }, { onFail: 'nada', who: 'self' }),
            }),
        ],
    }),
];
export const COMBOS = [];
