/**
 * Respiração da Lua, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Lua.md (Lote 1 do Patch 2).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível quando a ficha a rotula "Nível N").
 * Dados e PDR só entram nas linhas do próprio nível (ou nas que a ficha repete com "Igual ao nível anterior").
 *
 * Pergaminhos (L26-L60): a regra de aprendizado não é executada aqui; fica em plans/lotes/recursos-lua.md e é
 * implementada na tarefa A1. Este arquivo marca quais Formas são proibidas (FORMAS_PROIBIDAS); o contrato de Forma não
 * tem campo para isso, então o marcador é um export do módulo (buildTyped ignora exports extras).
 *
 * Formas Proibidas (9ª a 16ª, L74-L86): a penalidade (Exaustão, 1d6 de PDV, VIT CD 12, −2 DEX) NÃO é tipada nos níveis:
 * quem a aplica é a tarefa A1 (risco de cobrança dupla). Dados de dano continuam tipados.
 */
import {
    buff,
    dmg,
    forma,
    gap,
    manobra,
    nivel,
    passiva,
    status,
    teste,
} from './base.mjs';

export const KEY = 'lua';
export const FILE = 'Respiração da Lua.md';

/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'frontmatter',
        title: 'Frontmatter da Respiração da Lua',
    },
    {
        from: 12,
        to: 23,
        kind: 'introducao',
        title: 'Introdução da Respiração da Lua',
    },
    {
        from: 88,
        to: 88,
        kind: 'titulo',
        title: 'Técnicas da Respiração da Lua',
    },
]);

/** Marcadores de classificação (L64-L84), por itemKey: o contrato de Forma não tem campo próprio. */
export const FORMAS_HUMANAS = Object.freeze(['lua.1', 'lua.2', 'lua.3', 'lua.4', 'lua.5', 'lua.6', 'lua.7', 'lua.8']);
export const FORMAS_PROIBIDAS = Object.freeze([
    'lua.9',
    'lua.10',
    'lua.11',
    'lua.12',
    'lua.13',
    'lua.14',
    'lua.15',
    'lua.16',
]);

const REACAO = manobra('Reação', 'one', ['reação']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ESPECIAL_ATAQUE = manobra('Especial + Ataque', 'and', ['especial', 'ataque']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const UNICA = manobra('Única', 'one', ['única']);
const TODAS_EXCETO_REACAO = manobra('Todas as ações do turno, exceto Reação', 'and', ['ataque', 'movimento', 'especial', 'única']);

/* ------------------------------------------------------------------ passivas (regras) */

export const PASSIVAS = [
    passiva({
        name: 'Pergaminhos da Lua',
        sheet: 'L26-L60',
        kind: 'regra',
        order: 1,
        src: 'L28;L30;L32;L34;L36;L40;L42;L44;L46;L48;L50;L52;L54;L56;L58;L60',
        unresolved: [
            'L30: cada Forma exige 3 Fragmentos de Conhecimento: regra implementada na tarefa A1 (ver recursos-lua.md), não nesta transcrição.',
            'L42: o teste de INT ou SAB contra CD do Mestre: a escolha do atributo e a CD não têm campo no contrato.',
            'L52: o teste de FOR, DEX ou VIT conforme a Forma, contra CD do Mestre: a escolha por Forma não tem campo.',
            'L58: aprender uma Forma não concede acesso às demais: limitação registrada no recurso Pergaminhos.',
            'L60: as dezesseis Formas exigem 48 Fragmentos de Conhecimento: total de conferência.',
        ],
    }),
    passiva({
        name: 'Classificação do Conhecimento Lunar',
        sheet: 'L64-L84',
        kind: 'regra',
        order: 2,
        src: 'L66;L68;L70;L72;L74;L76;L78;L80;L82;L84',
        unresolved: [
            'L70: um Exterminador humano que usa três ou mais Formas Humanas diferentes no mesmo combate recebe 1 Ponto de Exaustão ao fim do confronto; Corrompido não sofre: penalidade de fim de combate, sem campo; a tarefa A1 aplica.',
            'L78: Desgaste Humano (Formas Proibidas): 1 Exaustão, perda de 1d6 PDV que Resistência não reduz e teste de VIT CD 12 (falha: −2 em DEX até o fim do combate): penalidade não tipada nos níveis; a tarefa A1 aplica.',
            'L82: Exterminador Corrompido pode ignorar uma das duas penalidades imediatas (Exaustão ou 1d6 PDV); o teste de VIT continua necessário: escolha do jogador não tem campo.',
            'L84: as consequências ocorrem uma vez por execução, independentemente da quantidade de ataques da Forma: sem campo de execução.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */

export const FORMAS = [
    /* 1ª Lua Negra, Palácio Vespertino: Reação; anula o ataque recebido e causa 2d6 a 3d6 Cortante na disputa de Acerto. */
    forma({
        ordinal: 1,
        itemKey: 'lua.1',
        name: 'Lua Negra, Palácio Vespertino',
        nameJp: 'Ichi no Kata - Yamizuki, Yoi no Miya',
        sheet: `${FILE}:L90-L116`,
        maneuver: REACAO,
        unresolved: [
            'L98: requisito de estar com a arma embainhada; gastar uma Ação Única no turno para prepará-la: requisito de estado da arma não tem campo.',
            'L100: pode ser usada no lugar de Esquiva ou Bloqueio: defesa alternativa, sem campo.',
            'L114: empate na disputa vence o defensor (o praticante): regra de desempate não tem campo.',
            'L116: a Forma não concede bônus permanentes de Acerto nem de Iniciativa: negação, sem efeito tipado.',
        ],
        levels: [
            nivel(1, 'L104;L92;L96;L98;L100;L102;L112;L114;L116', 'reacao-contra-ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'nenhum' },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'contra-ataque', when: 'acerto' })],
                unresolved: [
                    'L112: se perder a disputa, o praticante recebe o ataque inimigo normalmente: resultado de falha, sem campo.',
                ],
            }),
            nivel(2, 'L106;L104;L92;L96;L98;L100;L102;L112;L114;L116', 'reacao-contra-ataque', {
                unresolved: ['L112: herdado do Nível 1: se perder a disputa, o praticante recebe o ataque inimigo normalmente.'],
                cost: { pdr: 2 },
                attack: { roll: 'acerto', bonus: 1, vs: 'nenhum' },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'contra-ataque', when: 'acerto' })],
            }),
            nivel(3, 'L108;L104;L92;L96;L98;L100;L102;L112;L114;L116', 'reacao-contra-ataque', {
                unresolved: ['L112: herdado do Nível 1: se perder a disputa, o praticante recebe o ataque inimigo normalmente.'],
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 1, attrs: ['CAR'], vs: 'nenhum' },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'contra-ataque', when: 'acerto' })],
            }),
            nivel(4, 'L110;L92;L96;L98;L100;L102;L112;L114;L116', 'reacao-contra-ataque', {
                unresolved: ['L112: herdado do Nível 1: se perder a disputa, o praticante recebe o ataque inimigo normalmente.'],
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 1, attrs: ['CAR'], vs: 'nenhum' },
                damage: [dmg('3d6', { type: 'Cortante', scope: 'contra-ataque', when: 'acerto' })],
            }),
        ],
    }),
    /* 2ª Flor de Pérola Lunar: Especial; +2 a +3 em Bloqueio e +1 a +3 em Acerto da 1ª Forma, até o início do próximo turno. */
    forma({
        ordinal: 2,
        itemKey: 'lua.2',
        name: 'Flor de Pérola Lunar',
        nameJp: 'Ni no Kata - Shuka no Rōgetsu',
        sheet: `${FILE}:L120-L138`,
        maneuver: ESPECIAL,
        unresolved: [
            'L138: a técnica é preparada com Ação Especial e não concede Reações adicionais: a ação de preparação não tem campo de custo.',
        ],
        levels: [
            nivel(1, 'L128;L124;L136;L138', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno do praticante (L136)' }),
                    buff('acerto', 1, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'aplica-se ao Acerto da 1ª Forma (L128)' }),
                ],
            }),
            nivel(2, 'L130;L124;L136;L138', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno do praticante (L136)' }),
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'aplica-se ao Acerto da 1ª Forma (L130)' }),
                ],
            }),
            nivel(3, 'L132;L124;L136;L138', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 3, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno do praticante (L136)' }),
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'mantém +2 no Acerto da 1ª Forma (L132)' }),
                ],
            }),
            nivel(4, 'L134;L124;L136;L138', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('bloqueio', 3, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'até o início do próximo turno do praticante (L136)' }),
                    buff('acerto', 3, { target: 'self', duration: 'turno', turns: 1, stacking: 'nao-acumula', condition: 'aplica-se ao Acerto da 1ª Forma (L134)' }),
                ],
            }),
        ],
    }),
    /* 3ª Lua Repugnante de Correntes: Ataque; até dois inimigos em arco frontal de 5 m; 3d10 a 6d10 Cortante + CAR ou SAB. */
    forma({
        ordinal: 3,
        itemKey: 'lua.3',
        name: 'Lua Repugnante de Correntes',
        nameJp: 'San no Kata - Enkizuki, Tsugari',
        sheet: `${FILE}:L142-L166`,
        maneuver: ATAQUE,
        unresolved: [
            'L154: os inimigos só podem usar Bloqueio contra esta Forma: a defesa permitida não tem campo (vs fica defesa).',
            'L164: o praticante escolhe CAR ou SAB no momento da execução: escolha de atributo no dano não tem campo; o dano fica sem atributo.',
            'L166: os quatro movimentos compõem uma única técnica, não quatro ataques independentes: sem campo de contagem de ataque.',
        ],
        levels: [
            nivel(1, 'L156;L148;L150;L152;L164;L166', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 2, count: 1, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 5, maxTargets: 2, includesAllies: false, turns: null },
                damage: [dmg('3d10', { type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(2, 'L158;L148;L150;L152;L164;L166', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 2, count: 1, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 5, maxTargets: 2, includesAllies: false, turns: null },
                damage: [dmg('4d10', { type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(3, 'L160;L148;L150;L152;L164;L166', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: 2, count: 1, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 5, maxTargets: 2, includesAllies: false, turns: null },
                damage: [dmg('5d10', { type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(4, 'L162;L148;L150;L152;L164;L166', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: 2, count: 1, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 5, maxTargets: 2, includesAllies: false, turns: null },
                damage: [dmg('6d10', { type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
        ],
    }),
    /* 4ª Brilho Distante: Única; converte uma Ação de Movimento, Ataque ou Especial disponível noutra; Nível 1 indisponível. */
    forma({
        ordinal: 4,
        itemKey: 'lua.4',
        name: 'Brilho Distante',
        nameJp: 'Shi no Kata - Tōi Akarusa',
        sheet: `${FILE}:L170-L194`,
        maneuver: UNICA,
        unresolved: [
            'L178: converte uma Ação de Movimento, Ataque ou Especial disponível em outro desses três tipos: a conversão de ação (efeito central) não tem campo.',
            'L188: não converte Ações Únicas, Reações nem Ações Livres: restrição de tipo de ação não tem campo.',
            'L190: a técnica consome a Ação Única usada para ativá-la: gasto da ação de ativação não tem campo.',
            'L194: a conversão acontece uma vez por utilização: limite já expresso em limits.perTurn, sem campo de utilização.',
        ],
        levels: [
            gap(1, 'L180'),
            nivel(2, 'L182;L176;L178;L192', 'utilidade', {
                cost: { pdr: 4 },
                limits: { perTurn: 1 },
            }),
            nivel(3, 'L184;L176;L178;L192', 'utilidade', {
                cost: { pdr: 3 },
                limits: { perTurn: 1 },
            }),
            nivel(4, 'L186;L176;L178;L192', 'utilidade', {
                // L186: "Poderá realizar um teste de FDV contra CD 14": opcional. Sem teste ou com falha, paga 3 PDR.
                cost: { pdr: 3, pdrCondition: 'sucesso-teste', pdrSucesso: 2 },
                limits: { perTurn: 1 },
                test: teste('FDV', { base: 14 }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
            }),
        ],
    }),
    /* 5ª Espírito da Lua, A Curva da Calamidade: Ataque; até três inimigos em raio de 3 m; FDV + DEX mais 1d8 a 5d8 Cortante. */
    forma({
        ordinal: 5,
        itemKey: 'lua.5',
        name: 'Espírito da Lua, A Curva da Calamidade',
        nameJp: 'Go no Kata - Geppaku Saika',
        sheet: `${FILE}:L198-L220`,
        maneuver: ATAQUE,
        unresolved: [
            'L210: somente Bloqueio pode ser usado contra esta Forma: a defesa permitida não tem campo (vs fica defesa).',
            'L220: cada inimigo só pode ser atingido uma vez por execução: sem campo de limite por alvo.',
        ],
        levels: [
            nivel(1, 'L212;L204;L206;L208;L210;L220', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 3, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: 3, includesAllies: false, turns: null },
                damage: [dmg('', { attrs: ['FDV', 'DEX'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(2, 'L214;L204;L206;L208;L210;L220', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 3, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: 3, includesAllies: false, turns: null },
                damage: [
                    dmg('', { attrs: ['FDV', 'DEX'], type: 'Cortante', scope: 'area', when: 'acerto' }),
                    dmg('1d8', { type: 'Cortante', scope: 'area', when: 'acerto' }),
                ],
            }),
            nivel(3, 'L216;L204;L206;L208;L210;L220', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: 3, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: 3, includesAllies: false, turns: null },
                damage: [
                    dmg('', { attrs: ['FDV', 'DEX'], type: 'Cortante', scope: 'area', when: 'acerto' }),
                    dmg('3d8', { type: 'Cortante', scope: 'area', when: 'acerto' }),
                ],
            }),
            nivel(4, 'L218;L204;L206;L208;L210;L220', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: 3, perAttackRoll: true, vs: 'defesa' },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: 3, includesAllies: false, turns: null },
                damage: [
                    dmg('', { attrs: ['FDV', 'DEX'], type: 'Cortante', scope: 'area', when: 'acerto' }),
                    dmg('5d8', { type: 'Cortante', scope: 'area', when: 'acerto' }),
                ],
            }),
        ],
    }),
    /* 6ª Noite Perpétua, Lua Solitária Incessante: Completa; alvo a até 6 m; 4d12 a 8d12 Cortante e Sangramento; Nível 1 indisponível. */
    forma({
        ordinal: 6,
        itemKey: 'lua.6',
        name: 'Noite Perpétua, Lua Solitária Incessante',
        nameJp: 'Roku no Kata - Tokoyo Kogetsu, Muken',
        sheet: `${FILE}:L224-L246`,
        maneuver: COMPLETA,
        unresolved: [
            'L244: o Sangramento causa dano no início dos turnos do inimigo: efeito periódico do status, sem campo de disparo por turno.',
            'L246: os cortes podem destruir objetos e obstáculos comuns conforme a resistência do Mestre: sem campo de objeto.',
        ],
        levels: [
            gap(1, 'L236'),
            nivel(2, 'L238;L232;L234;L244;L246', 'ataque', {
                cost: { pdr: 4 },
                range: { m: 6, target: 'inimigo' },
                attack: { roll: 'acerto', attrs: ['FDV'], vs: 'defesa' },
                damage: [dmg('4d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { dice: '2d4', condition: 'acerto', duration: { turns: 2, until: '' } })],
            }),
            nivel(3, 'L240;L232;L234;L244;L246', 'ataque', {
                cost: { pdr: 5 },
                range: { m: 6, target: 'inimigo' },
                attack: { roll: 'acerto', attrs: ['FDV'], vs: 'defesa' },
                damage: [dmg('6d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { dice: '2d6', condition: 'acerto', duration: { turns: 2, until: '' } })],
            }),
            nivel(4, 'L242;L232;L234;L244;L246', 'ataque', {
                cost: { pdr: 6 },
                range: { m: 6, target: 'inimigo' },
                attack: { roll: 'acerto', attrs: ['FDV'], vs: 'defesa' },
                damage: [dmg('8d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('sangramento', { dice: '2d8', condition: 'acerto', duration: { turns: 2, until: '' } })],
            }),
        ],
    }),
    /* 7ª Espelho do Infortúnio, ao Luar: Ataque; cone de 6 m com até seis alvos; uma rolagem com Vantagem; 1d6 a 2d10 Cortante + atributos. */
    forma({
        ordinal: 7,
        itemKey: 'lua.7',
        name: 'Espelho do Infortúnio, ao Luar',
        nameJp: 'Shichi no Kata - Yakkyō, Zukibae',
        sheet: `${FILE}:L250-L272`,
        maneuver: ATAQUE,
        unresolved: [
            'L270: cada alvo só pode ser atingido uma vez: limite de uma vez por alvo já está no maxTargets; a repetição por execução não tem campo.',
            'L272: a técnica ignora cobertura leve, mas não atravessa obstáculos sólidos que bloqueiem a trajetória: cobertura não tem campo.',
        ],
        levels: [
            nivel(1, 'L262;L256;L258;L260;L270;L272', 'ataque-area', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', advantage: true, count: 1, perAttackRoll: false, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: 6, includesAllies: false, turns: null },
                damage: [dmg('1d6', { attrs: ['DEX'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(2, 'L264;L256;L258;L260;L270;L272', 'ataque-area', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', advantage: true, count: 1, perAttackRoll: false, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: 6, includesAllies: false, turns: null },
                damage: [dmg('1d8', { attrs: ['DEX', 'SAB'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(3, 'L266;L256;L258;L260;L270;L272', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', advantage: true, count: 1, perAttackRoll: false, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: 6, includesAllies: false, turns: null },
                damage: [dmg('2d8', { attrs: ['DEX', 'SAB', 'CAR'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
            nivel(4, 'L268;L256;L258;L260;L270;L272', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', advantage: true, count: 1, perAttackRoll: false, vs: 'defesa' },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: 6, includesAllies: false, turns: null },
                damage: [dmg('2d10', { attrs: ['DEX', 'SAB', 'CAR', 'FDV'], type: 'Cortante', scope: 'area', when: 'acerto' })],
            }),
        ],
    }),
    /* 8ª Cauda do Dragão da Lua: Especial; amplia o próximo Ataque Padrão com d12 igual à SAB (máx. 2 a 4 dados); Nível 1 indisponível. */
    forma({
        ordinal: 8,
        itemKey: 'lua.8',
        name: 'Cauda do Dragão da Lua',
        nameJp: 'Hachi no Kata - Getsuryū Rinbi',
        sheet: `${FILE}:L276-L296`,
        maneuver: ESPECIAL,
        unresolved: [
            
            'L296: o bônus não pode ser aplicado a outra Técnica de Ataque: escopo de exclusão não tem campo.',
        ],
        levels: [
            gap(1, 'L286'),
            nivel(2, 'L288;L282;L284;L294;L296', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('1d12', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto', perUnit: { unit: 'attr', attr: 'SAB', min: 0, max: 2 } })],
                unresolved: [
                    'L288: o tipo do dano não é dito na ficha (indefinido); a quantidade de d12 é perUnit por SAB, com teto 2.',
                ],
            }),
            nivel(3, 'L290;L282;L284;L294;L296', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [dmg('1d12', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto', perUnit: { unit: 'attr', attr: 'SAB', min: 0, max: 3 } })],
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'na rolagem de Acerto da execução (L290)' }),
                ],
                unresolved: [
                    'L290: o teto de dados sobe para 3 (perUnit max 3).',
                ],
            }),
            nivel(4, 'L292;L282;L284;L294;L296', 'dano-proximo-ataque', {
                cost: { pdr: 6 },
                damage: [dmg('1d20', { type: 'indefinido', scope: 'proximo-ataque', when: 'acerto', perUnit: { unit: 'attr', attr: 'SAB', min: 0, max: 4 } })],
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'na rolagem de Acerto da execução (L292)' }),
                ],
                unresolved: [
                    'L292: o teto passa a 4 dados e o dado de d12 vira d20 (perUnit max 4, 1d20).',
                ],
            }),
        ],
    }),
    /* 9ª Lua Minguante: Única; Domínio de raio 6 m por 6 turnos; inimigos fazem DEX ou INT CD 12 e sofrem Dano de Ferida; Nível 1 indisponível. */
    forma({
        ordinal: 9,
        itemKey: 'lua.9',
        name: 'Lua Minguante',
        nameJp: 'Ku no Kata - Kudarizuki, Renmen',
        sheet: `${FILE}:L300-L322`,
        maneuver: UNICA,
        unresolved: [
            'L312: o teste de DEX ou INT é escolha do inimigo: o contrato tem um atributo por teste; tipado como DEX.',
            'L312: o teste repete-se no início de cada turno do Domínio, e não uma vez por ativação: a recorrência por turno não tem campo (once nenhum).',
            'L318: cada inimigo recebe no máximo 2 Exaustões da mesma ativação: limite por alvo não tem campo.',
            'L320: após o limite, o inimigo continua sofrendo Dano de Ferida nas falhas, sem Exaustão adicional: sem campo.',
            'L322: sair da área evita novos testes enquanto o inimigo estiver fora: sem campo de saída da área.',
        ],
        levels: [
            gap(1, 'L310'),
            nivel(2, 'L312;L306;L308;L318;L320;L322', 'ataque-area', {
                cost: { pdr: 6 },
                range: { m: 6, target: 'area' },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: 6 },
                damage: [dmg('1d6', { type: 'Ferida', scope: 'area', when: 'falha-no-teste' })],
                test: teste('DEX', { base: 12 }, { onSuccess: 'nada', onFail: 'dano-e-status', once: 'nenhum', who: 'alvo' }),
                apply: [status('exaustao', { condition: 'falha-no-teste', once: true })],
            }),
            nivel(3, 'L314;L312;L306;L308;L318;L320;L322', 'ataque-area', {
                cost: { pdr: 7 },
                range: { m: 6, target: 'area' },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: 6 },
                damage: [dmg('1d6', { type: 'Ferida', scope: 'area', when: 'falha-no-teste' })],
                test: teste('DEX', { base: 12 }, { onSuccess: 'nada', onFail: 'dano-e-status', once: 'nenhum', who: 'alvo' }),
                apply: [status('exaustao', { condition: 'falha-no-teste', once: true })],
                unresolved: [
                    'L314: a primeira falha aplica 2 Exaustões (N2 aplica 1): a quantidade por falha não tem campo; o status aplica uma.',
                ],
            }),
            nivel(4, 'L316;L306;L308;L318;L320;L322', 'ataque-area', {
                cost: { pdr: 7 },
                range: { m: 6, target: 'area' },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: 6 },
                damage: [dmg('2d4', { type: 'Ferida', scope: 'area', when: 'falha-no-teste' })],
                test: teste('DEX', { base: 12 }, { onSuccess: 'nada', onFail: 'dano-e-status', once: 'nenhum', who: 'alvo' }),
                apply: [status('exaustao', { condition: 'falha-no-teste', once: true })],
                unresolved: [
                    'L314: a primeira falha aplica 2 Exaustões (N2 aplica 1): a quantidade por falha não tem campo; o status aplica uma.',
                ],
            }),
        ],
    }),
    /* 10ª Cortes de Perfuração, Lua Através das Folhas de Bambu: Completa; exige o Domínio da 9ª no 5º ou 6º turno; 4d10 a 6d10 Cortante. */
    forma({
        ordinal: 10,
        itemKey: 'lua.10',
        name: 'Cortes de Perfuração, Lua Através das Folhas de Bambu',
        nameJp: 'Jū no Kata - Senmenzan, Ragetsu',
        sheet: `${FILE}:L326-L348`,
        maneuver: COMPLETA,
        unresolved: [
            'L346: o Acerto Crítico concedido ao Domínio aumenta só o dano da próxima aplicação bem-sucedida, sem multiplicar Exaustão: sem campo de crítico do Domínio.',
            'L348: a extensão não ultrapassa 9 turnos de duração total: teto de duração do Domínio não tem campo.',
        ],
        levels: [
            gap(1, 'L338'),
            gap(2, 'L340'),
            nivel(3, 'L342;L334;L336;L346;L348', 'ataque', {
                cost: { pdr: 5 },
                requires: [{ kind: 'estado-ativo', value: 'Domínio da 9ª Forma no 5º ou 6º turno (L334)' }],
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('4d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: [
                    'L342: estende a duração do Domínio em 3 turnos e torna a próxima aplicação bem-sucedida de Dano de Ferida um Acerto Crítico: extensão de área e crítico por aplicação não têm campo.',
                ],
            }),
            nivel(4, 'L344;L334;L336;L346;L348', 'ataque', {
                cost: { pdr: 6 },
                requires: [{ kind: 'estado-ativo', value: 'Domínio da 9ª Forma no 5º ou 6º turno (L334)' }],
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('6d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: [
                    'L344: mantém os benefícios e aumenta a CD do Domínio para 12 + FDV durante a duração restante: CD do Domínio não tem campo.',
                ],
            }),
        ],
    }),
    /* 11ª Clarão do Cerco Lunar: Única; +1 em Acerto por inimigo visível em 9 m, até +2 a +4 conforme o Nível. */
    forma({
        ordinal: 11,
        itemKey: 'lua.11',
        catalogId: 'lua_11', // id só para o Pergaminho; a execução é do Item
        name: 'Clarão do Cerco Lunar',
        nameJp: 'Jū Ichi no Kata - Gekkō no Hōi',
        sheet: `${FILE}:L352-L374`,
        maneuver: UNICA,
        unresolved: [
            'L360: conta os inimigos visíveis em 9 m: +1 em Acerto por inimigo, até +2 (N2), +3 (N3) e +4 (N4): a contagem não tem campo; o nível é texto.',
        ],
        levels: [
            gap(1, 'L364'),
            nivel(2, 'L366;L360;L362;L372;L374', 'utilidade', {
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'por inimigo visível em 9 m, até +2 (L366); aplicado ao próximo Ataque Padrão ou Técnica de Ataque (L372)' })],                unresolved: ['L366: +1 em Acerto por inimigo visível em 9 m, até +2 (Nível 2): a contagem não tem campo; o nível é texto.'],
                cost: { pdr: 2 },
            }),
            nivel(3, 'L368;L360;L362;L372;L374', 'utilidade', {
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'por inimigo visível em 9 m, até +3 (L368)' })],                unresolved: ['L368: limite sobe para +3 (Nível 3): a contagem de inimigos visíveis não tem campo; o nível é texto.'],
                cost: { pdr: 3 },
            }),
            nivel(4, 'L370;L360;L362;L372;L374', 'utilidade', {
                buff: [buff('acerto', 1, { target: 'self', duration: 'proximo-ataque', stacking: 'nao-acumula', condition: 'por inimigo visível em 9 m, até +4 (L370)' })],                unresolved: ['L370: limite sobe para +4 (Nível 4): a contagem de inimigos visíveis não tem campo; o nível é texto.'],
                cost: { pdr: 3 },
            }),
        ],
    }),
    /* 12ª Íris do Céu Noturno: Reação; investe de 2 a 5 PDR para reduzir o Acerto inimigo; uma vez por combate. Recompensa: +1 de PDR Máximo uma vez. */
    forma({
        ordinal: 12,
        itemKey: 'lua.12',
        name: 'Íris do Céu Noturno',
        nameJp: 'Jū Ni no Kata - Yozora no Airisu',
        sheet: `${FILE}:L378-L408`,
        maneuver: REACAO,
        unresolved: [
            'L388: o teste de FDV tem Vantagem: o contrato não tem Vantagem em teste próprio; tipado sem Vantagem.',
            'L390 e L392: a redução da rolagem inimiga (igual ao PDR investido) não é executada pelo Item: nível texto. O custo investido e o débito mesmo na falha estão tipados.',
            'L406 e L408: Recompensa Especial, +1 de PDR Máximo permanente na primeira utilização bem-sucedida, uma vez por personagem: sem campo.',
        ],
        levels: [
            nivel(1, 'L394;L384;L386;L388;L390;L392;L402;L404', 'texto', {
                limits: { perCombat: 1 },
                cost: { pdrVariable: { min: 1, maxAttr: '', maxMult: 0, max: 2 } },
                test: teste('FDV', { base: null, attrs: [], fromRoll: 'acerto' }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                unresolved: [
                    'L394: mínimo de 1 PDR é interpretação: a fonte diz "poderá investir até 2 PDR", sem mínimo; o teto 2 está tipado.',
                    'L394: a redução da rolagem inimiga não é executada (nível texto).',
                ],
            }),
            nivel(2, 'L396;L384;L386;L388;L390;L392;L402;L404', 'texto', {
                limits: { perCombat: 1 },
                cost: { pdrVariable: { min: 1, maxAttr: '', maxMult: 0, max: 3 } },
                test: teste('FDV', { base: null, attrs: [], fromRoll: 'acerto' }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                unresolved: [
                    'L396: a redução da rolagem inimiga não é executada (nível texto); teto de investimento tipado em max.',
                ],
            }),
            nivel(3, 'L398;L384;L386;L388;L390;L392;L402;L404', 'texto', {
                limits: { perCombat: 1 },
                cost: { pdrVariable: { min: 1, maxAttr: '', maxMult: 0, max: 4 } },
                test: teste('FDV', { base: null, attrs: [], fromRoll: 'acerto' }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                unresolved: [
                    'L398: a redução da rolagem inimiga não é executada (nível texto); teto de investimento tipado em max.',
                ],
            }),
            nivel(4, 'L400;L384;L386;L388;L390;L392;L402;L404', 'texto', {
                limits: { perCombat: 1 },
                cost: { pdrVariable: { min: 1, maxAttr: '', maxMult: 0, max: 5 } },
                test: teste('FDV', { base: null, attrs: [], fromRoll: 'acerto' }, { onSuccess: 'nada', onFail: 'nada', who: 'self' }),
                unresolved: [
                    'L400: a redução da rolagem inimiga não é executada (nível texto); teto de investimento tipado em max.',
                ],
            }),
        ],
    }),
    /* 13ª Colar da Princesa da Lua: Completa; exige Nível 4 e menos de 20 PDV; custo fixo 10 PDR; 6d6 a 20d6 Cortante pelo 1d12. */
    forma({
        ordinal: 13,
        itemKey: 'lua.13',
        name: 'Colar da Princesa da Lua',
        nameJp: 'Jū San no Kata - Tsuki no Ōjo no Nekkuresu',
        sheet: `${FILE}:L412-L448`,
        maneuver: COMPLETA,
        unresolved: [
            'L418: requisito de menos de 20 PDV atual: o contrato não tem requisito de PDV atual.',
        ],
        levels: [
            gap(1, 'L428'),
            gap(2, 'L430'),
            gap(3, 'L432'),
            nivel(4, 'L418;L420;L422;L426;L446;L448', 'texto', {
                cost: { pdr: 10 },
                requires: [{ kind: 'nivel-respiracao', value: '4 (L418)' }],
                limits: { perCombat: 1 },
                unresolved: [
                    'L424 e L434: rolagem de 1d12 define a intensidade do dano; os dados das faixas (L436-L444) estão tipados só como dado de conferência (o nível é texto, sem executor): 1 a 3 → 6d6 (L436); 4 a 6 → 9d6 (L438); 7 a 9 → 12d6 (L440); 10 ou 11 → 15d6 (L442); 12 → 20d6 (L444), todos Cortante: a escolha por resultado de dado não tem campo, e a tabela não é tipada.',
                    'L426: o ataque é uma rolagem de Acerto contra o Bloqueio do inimigo; Esquiva não pode ser usada: defesa restrita, sem campo.',
                    'L448: sem Acerto, não causa dano: regra de falha, sem campo.',
                ],
            }),
        ],
    }),
    /* 14ª Catástrofe, Lua Crescente de Tenman: Ataque; até dois inimigos em raio de 9 m; 12d4 a 16d4 Cortante e Amedrontado. */
    forma({
        ordinal: 14,
        itemKey: 'lua.14',
        name: 'Catástrofe, Lua Crescente de Tenman',
        nameJp: 'Jū Shi no Kata - Kyōhen, Tenman Sengetsu',
        sheet: `${FILE}:L452-L472`,
        maneuver: ATAQUE,
        unresolved: [
            'L472: os crescentes são uma única execução: não permitem múltiplos acertos no mesmo alvo: sem campo de limite por alvo.',
        ],
        levels: [
            gap(1, 'L464'),
            gap(2, 'L466'),
            nivel(3, 'L468;L460;L462;L472', 'ataque-area', {
                cost: { pdr: 6 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 2, includesAllies: false, turns: null },
                attack: { roll: 'acerto', attrs: ['FDV'], vs: 'esquiva', count: 1, perAttackRoll: false },
                damage: [dmg('12d4', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                apply: [status('amedrontado', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(4, 'L470;L460;L462;L472', 'ataque-area', {
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 2, includesAllies: false, turns: null },
                attack: { roll: 'acerto', attrs: ['FDV'], vs: 'esquiva', count: 1, perAttackRoll: false },
                damage: [dmg('16d4', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                apply: [status('amedrontado', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
        ],
    }),
    /* 15ª Sacrifício do Duque da Lua: todas as ações do turno, exceto Reação; Nível 4; custo fixo 20 PDR; uma vez por combate. */
    forma({
        ordinal: 15,
        itemKey: 'lua.15',
        name: 'Sacrifício do Duque da Lua',
        nameJp: 'Jū Go no Kata - Tsuki no Kōshaku no Gisei',
        sheet: `${FILE}:L476-L508`,
        maneuver: TODAS_EXCETO_REACAO,
        unresolved: [
            'L482: requisito de FDV mínimo 4 e arma desembainhada: o contrato só tem o requisito de DEX mínima (tipado como DEX 4); FDV e a arma ficam em pendência.',
            'L488 e L490: o inimigo escolhido pode atacar antes do golpe, e o praticante não pode Esquivar, Bloqueio nem Reação contra esse ataque: sem executor de ataque prévio.',
            'L500: o inimigo faz VIT contra CD 12 + DEX do praticante: teste de sucesso ou falha com dano em fração do PDV; sem executor.',
            'L502: sucesso causa Dano Cortante igual a 1/4 do PDV do praticante na ativação, arredondado para cima; falha causa metade e tira bônus temporários de características: sem campo de dano por fração do PDV.',
            'L508: consome todas as ações do turno, exceto a Reação, que permanece disponível: sem campo de consumo de ações.',
        ],
        levels: [
            gap(1, 'L494'),
            gap(2, 'L496'),
            gap(3, 'L498'),
            nivel(4, 'L500;L484;L482;L486;L488;L490;L492;L502;L504;L506;L508', 'texto', {
                cost: { pdr: 20 },
                requires: [
                    { kind: 'nivel-respiracao', value: '4 (L482)' },
                    { kind: 'dex-minima', value: '4 (L482)' },
                ],
                limits: { perCombat: 1 },
                unresolved: [
                    'L484: custo fixo de 20 PDR; a execução inteira (ataque prévio do inimigo, teste de VIT CD 12 + DEX e dano em fração do PDV) é texto, sem executor.',
                ],
            }),
        ],
    }),
    /* 16ª Arco da Lua, Meia-Lua: Especial + Ataque; seis ondas em raio de 9 m; Nível 3 exige Nível 3 de Respiração e FDV 5. */
    forma({
        ordinal: 16,
        itemKey: 'lua.16',
        name: 'Arco da Lua, Meia-Lua',
        nameJp: 'Jū Roku no Kata - Gekkō, Katawarezuki',
        sheet: `${FILE}:L512-L542`,
        maneuver: ESPECIAL_ATAQUE,
        unresolved: [
            'L518: requisito de FDV mínimo 5: o contrato só tem requisito de DEX mínima; FDV 5 fica em pendência.',
            'L530: a defesa define o dano: Esquiva malsucedida causa 2d8 Perfurante; Bloqueio malsucedido causa 1d6 Perfurante e 1 Exaustão. Os dois danos estão tipados com when falha-no-teste e o nível é texto (não executa) porque o contrato não separa a defesa usada.',
            'L534: um mesmo alvo recebe no máximo 2 Exaustões por utilização: limite por alvo não tem campo.',
            'L536: Quebra de Arma: inimigo armado que falha em todos os Bloqueios das seis ondas tem a arma destruída: efeito sobre item, sem campo.',
            'L538: personagens desarmados seguem as regras normais de Bloqueio contra ataques armados: regra geral, não tipada.',
            'L540: os ataques são resolvidos individualmente, e cada onda acerta um personagem uma vez: sem campo de limite por alvo.',
            'L542: a técnica consome uma Ação Especial e uma Ação de Ataque: gasto de ações não tem campo.',
        ],
        levels: [
            gap(1, 'L526'),
            gap(2, 'L528'),
            nivel(3, 'L530;L520;L522;L524;L534;L540;L542', 'texto', {
                cost: { pdr: 6 },
                requires: [{ kind: 'nivel-respiracao', value: '3 (L518)' }],
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: null, includesAllies: true, turns: null },
                attack: { roll: 'acerto', bonus: 3, count: 6, perAttackRoll: true, vs: 'defesa' },

                unresolved: [
                    'L530: a defesa define o dano (Esquiva malsucedida → 2d8; Bloqueio malsucedido → 1d6 e 1 Exaustão): o nível é texto para não executar os dois danos juntos.',
                ],
            }),
            nivel(4, 'L532;L530;L520;L522;L524;L534;L540;L542', 'texto', {
                cost: { pdr: 8 },
                requires: [{ kind: 'nivel-respiracao', value: '3 (L518)' }],
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: null, includesAllies: true, turns: null },
                attack: { roll: 'acerto', bonus: 5, count: 6, perAttackRoll: true, vs: 'defesa' },

                unresolved: [
                    'L532: igual ao Nível 3, com +5 no Acerto: a defesa define o dano; o nível é texto para não executar os dois danos juntos (ver L530).',
                ],
            }),
        ],
    }),
];

/* ------------------------------------------------------------------ combinações (combos) */

/** A Lua não tem combinações de Formas na ficha. */
export const COMBOS = Object.freeze([]);
