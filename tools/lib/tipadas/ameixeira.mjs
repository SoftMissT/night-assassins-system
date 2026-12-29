/**
 * Respiração da Ameixeira, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Ameixeira.md (Lote 1
 * do Patch 2). Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas
 * linhas do próprio nível: linhas com dado de outra regra (ex.: 1d4 da Poda, 1d4 do Sangramento) ficam em `unresolved`.
 *
 * Pendências transversais (registradas nos Itens afetados):
 * - CD da Ameixeira ("CD da Ameixeira", L187, L235, L403): a ficha não traz o valor; o teste fica com base null.
 * - Dano Necrótico (L317): tipado como 'Necrótico' (presente em DAMAGE_TYPES).
 * - Raízes: recurso das passivas (ver recursos-ameixeira.md); o gasto e o ganho por Estilo ficam com o recurso.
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
    patamar,
    perda,
    recurso,
    recursoPassiva,
    ganho,
    status,
    teste,
} from './base.mjs';

export const KEY = 'ameixeira';
export const FILE = 'Respiração da Ameixeira.md';

/** Linhas que não viram Item: título e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 9,
        kind: 'introducao',
        title: 'Introdução da Respiração da Ameixeira',
    },
    {
        from: 121,
        to: 121,
        kind: 'titulo',
        title: 'Técnicas da Respiração da Ameixeira',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const MOVIMENTO = manobra('Movimento', 'one', ['movimento']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/* ------------------------------------------------------------------ passivas */

/** Patamares das Raízes (estágios cumulativos a partir de 2, 4 e 5 Raízes). */
const RAIZES_TIERS = [
    patamar(2, {
        buff: [
            buff('defesa', 1, {
                target: 'aliado',
                duration: 'enquanto-acumulo',
                stacking: 'nao-acumula',
                condition:
                    'aliados adjacentes: +1 em Esquiva ou Bloqueio, à escolha do praticante (L85); não acumula entre Ameixeiras (L87)',
            }),
        ],
        note: '2 Raízes: Enraizamento. Vantagem em FOR para resistir a deslocamentos forçados (L83); Sombra Protetora (L85-L89). Benefícios enquanto houver 2 Raízes (L89).',
    }),
    patamar(4, {
        buff: [
            buff('rd', 2, {
                target: 'self',
                duration: 'enquanto-acumulo',
                stacking: 'nao-acumula',
                condition: 'Redução de Dano 2 contra Cortante, Perfurante e Concussão (L93); aplicada por acerto (L95)',
            }),
        ],
        note: '4 Raízes: Casca Espiritual, RD 2 (L93) e Compartilhar Vigor (L97-L101).',
    }),
    patamar(5, {
        note: '5 Raízes: Florescer Invernal, Jardim do Inverno (L103-L115) e Sacrifício Supremo, que libera a 12ª Forma com Nível 4 (L117).',
    }),
];

export const PASSIVAS = [
    passiva({
        name: 'Raízes da Resiliência',
        sheet: 'L13-L45;L79-L102',
        kind: 'recurso',
        order: 1,
        src: 'L17;L19;L21;L23;L25;L27;L30;L34;L36;L38;L40;L43;L45;L81;L83;L85;L87;L89;L91;L93;L95;L97;L99;L101;L103;L105;L107;L109;L111;L113;L115;L117',
        unresolved: [
            'L21: até 2 Raízes por ciclo (do início do turno ao início do próximo): o limite de ganho por ciclo não tem campo em ganho.',
            'L30: Proteção Efetiva e Domínio de Campo compartilham o limite de 1 Raiz por ciclo: limite compartilhado não tem campo.',
            'L36: ser empurrado ou derrubado perde 1 Raiz por evento, até 2 por ciclo; um golpe que empurre e derrube provoca uma perda só: sem campo de evento.',
            'L43: deslocamentos forçados não impedem o ganho de Postura Firme; ganhos e perdas simultâneos resolvem o evento inteiro antes dos estágios: regra de ordem não tipada.',
        ],
        resources: [
            recursoPassiva({
                name: 'Raízes',
                unit: 'raiz',
                cap: 5,
                gains: [
                    ganho('uso', 1, {
                        condition:
                            'Postura Firme: +1 ao terminar o turno sem se deslocar voluntariamente mais de 1,5 m, desde que participe ativamente do combate (L23)',
                    }),
                    ganho('uso', 1, {
                        condition:
                            'Proteção Efetiva: +1 ao impedir ou reduzir o dano que um aliado receberia (L25); limite compartilhado com Domínio de Campo (L30)',
                    }),
                    ganho('uso', 1, {
                        condition:
                            'Domínio de Campo: +1 ao reduzir o deslocamento, derrubar ou restringir um inimigo; zonas persistentes contam só na primeira aplicação efetiva por ativação (L27)',
                    }),
                ],
                losses: [
                    perda(
                        'turno',
                        'deslocar-se voluntariamente mais de 1,5 m: perde 2, uma vez por turno (L34)',
                        2
                    ),
                    perda('uso', 'ser empurrado ou derrubado: perde 1 por evento, até 2 por ciclo (L36)', 1),
                    perda('inconsciente', 'ficar Inconsciente: perde todas (L38)', null),
                    perda('combate', 'encerrar o combate: todas desaparecem (L40)', null),
                ],
                tiers: RAIZES_TIERS,
                clearsAt: 'combate',
            }),
        ],
    }),
    passiva({
        name: 'Solo Sagrado',
        sheet: 'L49-L63',
        kind: 'passiva',
        order: 2,
        src: 'L51;L53;L55;L57;L59;L61;L63',
        unresolved: [
            'L63: defender a si mesmo com esse bônus não gera Raízes por Proteção Efetiva: exclusão de ganho não tem campo.',
        ],
        states: [
            {
                name: 'Solo Sagrado',
                effects: [
                    buff('defesa', 1, {
                        target: 'self',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'substitui',
                        minBreathingLevel: 1,
                        condition:
                            'ao terminar o turno sem Ação de Movimento, +1 em Esquiva ou Bloqueio à escolha, até o início do próximo turno (L53, L55)',
                    }),
                    buff('defesa', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'substitui',
                        minBreathingLevel: 2,
                        condition: 'Nível 2 (L57)',
                    }),
                    buff('defesa', 2, {
                        target: 'self',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'substitui',
                        minBreathingLevel: 3,
                        condition: 'Nível 3 (L59)',
                    }),
                    buff('defesa', 3, {
                        target: 'self',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'substitui',
                        minBreathingLevel: 4,
                        condition: 'Nível 4 (L61)',
                    }),
                ],
            },
        ],
    }),
    passiva({
        name: 'Interposição',
        sheet: 'L67-L75',
        kind: 'passiva',
        order: 3,
        src: 'L71;L73;L75',
        unresolved: [
            'L73: a cobertura segue as regras de cenário do Mestre, sem bônus numérico próprio: sem campo de cobertura.',
            'L75: impedir efetivamente o dano ao aliado gera 1 Raiz por Proteção Efetiva: ganho ligado à passiva Raízes (ver recursos-ameixeira.md).',
        ],
    }),
    passiva({
        name: 'Compartilhar Vigor',
        sheet: 'L97-L101',
        kind: 'tecnica',
        order: 4,
        src: 'L99;L101',
        unresolved: [
            'L99: Tipo de Manobra Especial; a técnica não tem custo de PDR na ficha.',
            'L101: gasta 1 Raiz para recuperar 1d4 + FDV de PDV de um aliado adjacente: a recuperação com dado e atributo fica com o recurso Raízes (cura de aliado sem campo de origem).',
        ],
    }),
    passiva({
        name: 'Jardim do Inverno',
        sheet: 'L103-L117',
        kind: 'tecnica',
        order: 5,
        src: 'L105;L107;L109;L111;L113;L115;L117',
        unresolved: [
            'L111: inimigos na área sofrem Terreno Difícil (2 m de Deslocamento por 1 m): o estado Terreno Difícil não existe em statuses.mjs.',
            'L113: o Jardim permanece enquanto o praticante tiver 5 Raízes; sem 5, desaparece; reativar exige nova Ação Especial: manutenção por recurso não tem campo.',
            'L117: Sacrifício Supremo libera a 12ª Forma com Nível 4 (ver o requisito da 12ª).',
        ],
    }),
    passiva({
        name: 'Vínculo das Irmãs',
        sheet: 'L417-L429',
        kind: 'passiva',
        order: 6,
        src: 'L419;L421;L423;L425;L427;L429',
        unresolved: [
            'L423: Proteção da Tempestade: sinergia com a Nevasca personalizada (Cristais e Rajada). Depende da Nevasca, fora desta transcrição.',
            'L427: Florescimento Compartilhado: a cura da Ameixeira em praticante da Nevasca soma FDV, sem campo de origem da cura.',
            'L429: a sinergia exige a versão personalizada da Nevasca; não modifica a Respiração da Neve original: referência de regra, sem efeito tipado.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */

export const FORMAS = [
    /* 1º Dança da Ameixeira de Somei: Reação; +2 a +5 em Esquiva ou Bloqueio contra o ataque anunciado. */
    forma({
        ordinal: 1,
        itemKey: 'ameixeira.1',
        name: 'Dança da Ameixeira de Somei',
        nameJp: 'Ichi no Kata - Somei no Mai',
        sheet: `${FILE}:L123-L143`,
        maneuver: REACAO,
        unresolved: [
            'L131: a técnica é declarada antes da rolagem defensiva do aliado: a ordem de declaração não tem campo.',
            'L143: uma proteção efetiva também gera 1 Raiz: ganho ligado à passiva Raízes.',
        ],
        levels: [
            nivel(1, 'L133;L125;L129;L131;L141;L143', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('defesa', 2, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha, contra o ataque anunciado (L133)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 2,
                        condition: 'se a proteção impedir ataque que acertaria o aliado (L141): próxima rolagem de Acerto até o fim do próximo turno',
                    }),
                ],
            }),
            nivel(2, 'L135;L125;L129;L131;L141;L143', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('defesa', 3, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha, contra o ataque anunciado (L135)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 2,
                        condition: 'se a proteção impedir ataque que acertaria o aliado (L141)',
                    }),
                ],
            }),
            nivel(3, 'L137;L125;L129;L131;L141;L143', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('defesa', 4, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha, contra o ataque anunciado (L137)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 2,
                        condition: 'se a proteção impedir ataque que acertaria o aliado (L141)',
                    }),
                ],
            }),
            nivel(4, 'L139;L125;L129;L131;L141;L143', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('defesa', 5, {
                        target: 'aliado',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha, contra o ataque anunciado (L139)',
                    }),
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 2,
                        condition: 'se a proteção impedir ataque que acertaria o aliado (L141)',
                    }),
                ],
            }),
        ],
    }),
    /* 2º Quebra do Caule: Ataque; Concussão de 2d6 a 5d6, redução de Deslocamento de 1,5 a 4,5 m; Restrição no Nível 4. */
    forma({
        ordinal: 2,
        itemKey: 'ameixeira.2',
        name: 'Quebra do Caule',
        nameJp: 'Ni no Kata - Kuki Kudaki',
        sheet: `${FILE}:L147-L167`,
        maneuver: ATAQUE,
        unresolved: [
            'L165: "Poda": se o alvo já tem Deslocamento reduzido por qualquer efeito, o golpe causa +1d4 de Concussão: gatilho de estado de Deslocamento não tem campo; não tipado.',
            'L167: uma aplicação bem-sucedida de controle gera 1 Raiz: ganho ligado à passiva Raízes.',
        ],
        levels: [
            nivel(1, 'L155;L149;L153;L163;L167', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('2d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                buff: [
                    buff('deslocamento', -1.5, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 1,
                        condition: 'até o final do próximo turno do inimigo (L163)',
                    }),
                ],
            }),
            nivel(2, 'L157;L149;L153;L163;L167', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('3d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                buff: [
                    buff('deslocamento', -3, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 1,
                        condition: 'até o final do próximo turno do inimigo (L163)',
                    }),
                ],
            }),
            nivel(3, 'L159;L149;L153;L163;L167', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('4d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                buff: [
                    buff('deslocamento', -4.5, {
                        target: 'alvo',
                        duration: 'turno',
                        turns: 1,
                        condition: 'até o final do próximo turno do inimigo (L163)',
                    }),
                ],
            }),
            nivel(4, 'L161;L149;L153;L163;L167', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('5d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
                apply: [status('restricao', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
        ],
    }),
    /* 3º Redemoinho de Raízes Duplas: Ataque em área de 3 m; 2d4 a 4d6 Cortante por inimigo; FOR ou Derrubado. */
    forma({
        ordinal: 3,
        itemKey: 'ameixeira.3',
        name: 'Redemoinho de Raízes Duplas',
        nameJp: 'San no Kata - Futae Ne no Uzumaki',
        sheet: `${FILE}:L171-L191`,
        maneuver: ATAQUE,
        unresolved: [
            'L187 e L189: CD da Ameixeira não está na ficha: o teste de FOR fica com base null, até o valor da CD por Nível de Respiração ser tipado.',
            'L191: derrubar um inimigo pode gerar 1 Raiz: ganho ligado à passiva Raízes.',
        ],
        levels: [
            nivel(1, 'L179;L173;L177;L187;L189;L191', 'ataque-area', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('2d4', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
            }),
            nivel(2, 'L181;L173;L177;L187;L189;L191', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
            }),
            nivel(3, 'L183;L173;L177;L187;L189;L191', 'ataque-area', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('3d6', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
            }),
            nivel(4, 'L185;L173;L177;L187;L189;L191', 'ataque-area', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('4d6', { type: 'Cortante', scope: 'area', when: 'acerto' })],
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('derrubado', { condition: 'falha-no-teste' })],
            }),
        ],
    }),
    /* 4º Salto da Raiz Profunda: Movimento; salto de 9 a 18 m; Desvantagem para inimigos adjacentes ao pouso. */
    forma({
        ordinal: 4,
        itemKey: 'ameixeira.4',
        name: 'Salto da Raiz Profunda',
        nameJp: 'Shi no Kata - Shin no Ne',
        sheet: `${FILE}:L195-L215`,
        maneuver: MOVIMENTO,
        unresolved: [
            'L213: o salto ignora Terreno Difícil e não provoca perda de Raízes por deslocamento voluntário: exceção à passiva, sem campo.',
            'L215: não concede Postura Firme nem permite Solo Sagrado no turno: exclusão de benefícios, sem campo.',
        ],
        levels: [
            nivel(1, 'L203;L197;L211;L213;L215', 'status-no-alvo', {
                cost: { pdr: 2 },
                move: { distance: 9, noOA: false },
                apply: [status('desvantagem', { condition: 'sempre', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(2, 'L205;L197;L211;L213;L215', 'status-no-alvo', {
                cost: { pdr: 3 },
                move: { distance: 12, noOA: false },
                apply: [status('desvantagem', { condition: 'sempre', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(3, 'L207;L197;L211;L213;L215', 'status-no-alvo', {
                cost: { pdr: 4 },
                move: { distance: 15, noOA: false },
                apply: [status('desvantagem', { condition: 'sempre', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(4, 'L209;L197;L211;L213;L215', 'status-no-alvo', {
                cost: { pdr: 5 },
                move: { distance: 18, noOA: false },
                apply: [status('desvantagem', { condition: 'sempre', duration: { turns: null, until: 'proximo-turno' } })],
            }),
        ],
    }),
    /* 5º Emaranhado de Mil Raízes: Especial; Restrição de Movimentos por falha no teste de FOR; 1 a 3 alvos a 6 m, ou área de 3 m no Nível 4. */
    forma({
        ordinal: 5,
        itemKey: 'ameixeira.5',
        name: 'Emaranhado de Mil Raízes',
        nameJp: 'Go no Kata - Sen no Ne no Motsure',
        sheet: `${FILE}:L219-L239`,
        maneuver: ESPECIAL,
        unresolved: [
            'L235: cada alvo faz FOR contra a CD da Ameixeira: a CD não está na ficha; o teste fica com base null.',
            'L239: restringir efetivamente um inimigo gera 1 Raiz: ganho ligado à passiva Raízes.',
        ],
        levels: [
            nivel(1, 'L227;L221;L225;L235;L237;L239', 'status-no-alvo', {
                cost: { pdr: 2 },
                range: { m: 6, target: 'inimigo' },
                area: { shape: 'nenhuma', radius: null, length: null, maxTargets: 1, includesAllies: false, turns: null },
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('restricao', { condition: 'falha-no-teste', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(2, 'L229;L221;L225;L235;L237;L239', 'status-no-alvo', {
                cost: { pdr: 3 },
                range: { m: 6, target: 'inimigo' },
                area: { shape: 'nenhuma', radius: null, length: null, maxTargets: 2, includesAllies: false, turns: null },
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('restricao', { condition: 'falha-no-teste', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(3, 'L231;L221;L225;L235;L237;L239', 'status-no-alvo', {
                cost: { pdr: 4 },
                range: { m: 6, target: 'inimigo' },
                area: { shape: 'nenhuma', radius: null, length: null, maxTargets: 3, includesAllies: false, turns: null },
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('restricao', { condition: 'falha-no-teste', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(4, 'L233;L221;L225;L235;L237;L239', 'status-no-alvo', {
                cost: { pdr: 6 },
                range: null,
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: false, turns: null },
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'nada', onFail: 'status', once: 'por-ativacao', who: 'alvo' }),
                apply: [status('restricao', { condition: 'falha-no-teste', duration: { turns: null, until: 'proximo-turno' } })],
            }),
        ],
    }),
    /* 6º Esmagamento Gêmeo: Ataque; dois golpes com dano de Concussão de 1d4 a 1d10 por acerto. */
    forma({
        ordinal: 6,
        itemKey: 'ameixeira.6',
        name: 'Esmagamento Gêmeo',
        nameJp: 'Roku no Kata - Sōgo Assatsu',
        sheet: `${FILE}:L243-L261`,
        maneuver: ATAQUE,
        unresolved: [
            'L261: Quebra-Guarda: se o inimigo usar Bloqueio contra o primeiro golpe, o segundo recebe +2 no Acerto contra o Bloqueio: condição entre golpes não tem campo.',
        ],
        levels: [
            nivel(1, 'L251;L245;L249;L259;L261', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d4', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L253;L245;L249;L259;L261', 'ataque-multiplo', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d6', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L255;L245;L249;L259;L261', 'ataque-multiplo', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d8', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L257;L245;L249;L259;L261', 'ataque-multiplo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true, vs: 'defesa' },
                damage: [dmg('1d10', { type: 'Concussão', scope: 'alvo', when: 'acerto' })],
            }),
        ],
    }),
    /* 7º Tempestade de Pétalas Cortantes: Reação; +2 a +5 em Esquiva ou Bloqueio; retaliação 1d4 a 1d10 Cortante. */
    forma({
        ordinal: 7,
        itemKey: 'ameixeira.7',
        name: 'Tempestade de Pétalas Cortantes',
        nameJp: 'Shichi no Kata - Hanabira no Arashi',
        sheet: `${FILE}:L265-L283`,
        maneuver: REACAO,
        unresolved: [
            'L283: a retaliação só ocorre quando o bônus desta Forma é necessário para impedir o ataque: a condição de necessidade do bônus não tem campo; o tipo de gatilho usado é bloqueio-sucesso.',
            'L273: a técnica é declarada antes da resolução da Defesa: ordem de declaração não tem campo.',
        ],
        levels: [
            nivel(1, 'L275;L269;L273;L283', 'reacao-contra-ataque', {
                cost: { pdr: 3 },
                buff: [
                    buff('defesa', 2, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha (L275)',
                    }),
                ],
                damage: [dmg('1d4', { type: 'Cortante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })],
            }),
            nivel(2, 'L277;L269;L273;L283', 'reacao-contra-ataque', {
                cost: { pdr: 3 },
                buff: [
                    buff('defesa', 3, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha (L277)',
                    }),
                ],
                damage: [dmg('1d6', { type: 'Cortante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })],
            }),
            nivel(3, 'L279;L269;L273;L283', 'reacao-contra-ataque', {
                cost: { pdr: 4 },
                buff: [
                    buff('defesa', 4, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha (L279)',
                    }),
                ],
                damage: [dmg('1d8', { type: 'Cortante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })],
            }),
            nivel(4, 'L281;L269;L273;L283', 'reacao-contra-ataque', {
                cost: { pdr: 5 },
                buff: [
                    buff('defesa', 5, {
                        target: 'self',
                        duration: 'reacao',
                        condition: 'ou Bloqueio, à escolha (L281)',
                    }),
                ],
                damage: [dmg('1d10', { type: 'Cortante', scope: 'contra-ataque', when: 'bloqueio-sucesso' })],
            }),
        ],
    }),
    /* 8º Perfurador de Solo: Ataque; 2d8 a 5d8 Perfurante; ignora Redução de Dano de armaduras físicas. */
    forma({
        ordinal: 8,
        itemKey: 'ameixeira.8',
        name: 'Perfurador de Solo',
        nameJp: 'Hachi no Kata - Tsuchi Ugachi',
        sheet: `${FILE}:L287-L305`,
        maneuver: ATAQUE,
        unresolved: [
            'L303: o ataque ignora RD de armaduras físicas, mas não resistências naturais nem reduções de técnicas e status: sem campo de origem da redução.',
            'L305: Sacrifício das Raízes (gastar 2 Raízes antes do ataque; se acertar, o dano conta como Acerto Crítico sem transformar o natural em 20): custo opcional e crítico condicionado não têm campo.',
        ],
        levels: [
            nivel(1, 'L295;L289;L293;L303;L305', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('2d8', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L297;L289;L293;L303;L305', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('3d8', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L299;L289;L293;L303;L305', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('4d8', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L301;L289;L293;L303;L305', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', vs: 'defesa' },
                damage: [dmg('5d8', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
            }),
        ],
    }),
    /* 9º Colheita de Raízes Vermelhas: Completa; cone de 4,5 a 6 m; 3d6 a 6d6 Necrótico; cura de 2 PDV por alvo. */
    forma({
        ordinal: 9,
        itemKey: 'ameixeira.9',
        name: 'Colheita de Raízes Vermelhas',
        nameJp: 'Ku no Kata - Akai Ne no Shūkaku',
        sheet: `${FILE}:L309-L329`,
        maneuver: COMPLETA,
        unresolved: [
            'L327: Drenagem Vital: 2 PDV para o praticante e aliados no cone, uma vez por alvo atingido: a cura por alvo fica em resource (gain 2); o total depende da quantidade de alvos.',
        ],
        levels: [
            nivel(1, 'L317;L313;L325;L327;L329', 'ataque-area', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'cone', radius: null, length: 4.5, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('3d6', { type: 'Necrótico', scope: 'area', when: 'acerto' })],
                resource: [recurso('PDV', { target: 'self', gain: 2, when: 'acerto', condition: 'uma vez por alvo atingido; praticante e aliados no cone (L327)' })],
                apply: [status('supressao_cura', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(2, 'L319;L313;L325;L327;L329', 'ataque-area', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'cone', radius: null, length: 4.5, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('4d6', { type: 'Necrótico', scope: 'area', when: 'acerto' })],
                resource: [recurso('PDV', { target: 'self', gain: 2, when: 'acerto', condition: 'uma vez por alvo atingido; praticante e aliados no cone (L327)' })],
                apply: [status('supressao_cura', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(3, 'L321;L313;L325;L327;L329', 'ataque-area', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('5d6', { type: 'Necrótico', scope: 'area', when: 'acerto' })],
                resource: [recurso('PDV', { target: 'self', gain: 2, when: 'acerto', condition: 'uma vez por alvo atingido; praticante e aliados no cone (L327)' })],
                apply: [status('supressao_cura', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
            nivel(4, 'L323;L313;L325;L327;L329', 'ataque-area', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto', vs: 'defesa', perAttackRoll: true, count: 1 },
                area: { shape: 'cone', radius: null, length: 6, maxTargets: null, includesAllies: false, turns: null },
                damage: [dmg('6d6', { type: 'Necrótico', scope: 'area', when: 'acerto' })],
                resource: [recurso('PDV', { target: 'self', gain: 2, when: 'acerto', condition: 'uma vez por alvo atingido; praticante e aliados no cone (L327)' })],
                apply: [status('supressao_cura', { condition: 'acerto', duration: { turns: null, until: 'proximo-turno' } })],
            }),
        ],
    }),
    /* 10º Chuva de Néctar Curativo: Especial; cura de 1d6 a 4d6 + SAB de PDV em aliado adjacente; remove Sangramento e Envenenamento. */
    forma({
        ordinal: 10,
        itemKey: 'ameixeira.10',
        name: 'Chuva de Néctar Curativo',
        nameJp: 'Jū no Kata - Kanro no Ame',
        sheet: `${FILE}:L333-L353`,
        maneuver: ESPECIAL,
        unresolved: [
            'L349: remove uma condição (Sangramento ou Envenenamento tratável), à escolha: a escolha fica em choice, sem remoção dupla.',
            'L351: Néctar Fortalecido: gastar 1 Raiz para somar FDV ao total da cura: gasto opcional de recurso não tem campo.',
            'L353: a técnica não exige rolagem de Acerto: negação, sem efeito tipado.',
        ],
        levels: [
            nivel(1, 'L341;L335;L339;L349;L351;L353', 'recurso', {
                cost: { pdr: 3 },
                resource: [recurso('PDV', { target: 'aliado', dice: '1d6', attrs: ['SAB'], when: 'uso', condition: 'aliado adjacente (L339)' })],
                choice: ['sangramento', 'envenenado'],
            }),
            nivel(2, 'L343;L335;L339;L349;L351;L353', 'recurso', {
                cost: { pdr: 4 },
                resource: [recurso('PDV', { target: 'aliado', dice: '2d6', attrs: ['SAB'], when: 'uso', condition: 'aliado adjacente (L339)' })],
                choice: ['sangramento', 'envenenado'],
            }),
            nivel(3, 'L345;L335;L339;L349;L351;L353', 'recurso', {
                cost: { pdr: 5 },
                resource: [recurso('PDV', { target: 'aliado', dice: '3d6', attrs: ['SAB'], when: 'uso', condition: 'aliado adjacente (L339)' })],
                choice: ['sangramento', 'envenenado'],
            }),
            nivel(4, 'L347;L335;L339;L349;L351;L353', 'recurso', {
                cost: { pdr: 6 },
                resource: [recurso('PDV', { target: 'aliado', dice: '4d6', attrs: ['SAB'], when: 'uso', condition: 'aliado adjacente (L339)' })],
                choice: ['sangramento', 'envenenado'],
            }),
        ],
    }),
    /* 11º Pomar Eterno: Completa; área de 3 a 9 m por até 3 rodadas; RD 2 e imunidade a Amedrontado para aliados. */
    forma({
        ordinal: 11,
        itemKey: 'ameixeira.11',
        name: 'Pomar Eterno',
        nameJp: 'Jū Ichi no Kata - Eien no Kajuen',
        sheet: `${FILE}:L357-L381`,
        maneuver: COMPLETA,
        unresolved: [
            'L365: duração "até 3 rodadas": o contrato conta área persistente em turnos (area.turns); a conversão de rodadas não tem campo.',
            'L377: inimigos na área sofrem Terreno Difícil: o estado não existe em statuses.mjs.',
            'L379: a técnica termina antes se o praticante ficar Inconsciente, se deslocar mais de 1,5 m voluntariamente ou sofrer, em um golpe, mais da metade do PDV máximo: término antecipado não tem campo.',
            'L381: o Pomar acompanha a posição do praticante; Terreno Difícil não se multiplica com o do Jardim do Inverno: regra de empilhamento sem campo.',
        ],
        levels: [
            nivel(1, 'L367;L359;L363;L365;L375;L377;L379;L381', 'utilidade', {
                cost: { pdr: 6, extras: [extra('recurso', 1, 'uso', 'Raízes')] },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: true, turns: 3 },
                buff: [
                    buff('rd', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'contra Cortantes, Perfurantes e de Concussão, para aliados dentro do Pomar (L375)',
                    }),
                ],
                immunity: ['amedrontado'],
            }),
            nivel(2, 'L369;L359;L363;L365;L375;L377;L379;L381', 'utilidade', {
                cost: { pdr: 7, extras: [extra('recurso', 1, 'uso', 'Raízes')] },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: null, includesAllies: true, turns: 3 },
                buff: [
                    buff('rd', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'contra Cortantes, Perfurantes e de Concussão, para aliados dentro do Pomar (L375)',
                    }),
                ],
                immunity: ['amedrontado'],
            }),
            nivel(3, 'L371;L359;L363;L365;L375;L377;L379;L381', 'utilidade', {
                cost: { pdr: 8, extras: [extra('recurso', 2, 'uso', 'Raízes')] },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: true, turns: 3 },
                buff: [
                    buff('rd', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'contra Cortantes, Perfurantes e de Concussão, para aliados dentro do Pomar (L375)',
                    }),
                ],
                immunity: ['amedrontado'],
            }),
            nivel(4, 'L373;L359;L363;L365;L375;L377;L379;L381', 'utilidade', {
                cost: { pdr: 9, extras: [extra('recurso', 2, 'uso', 'Raízes')] },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: null, includesAllies: true, turns: 3 },
                buff: [
                    buff('rd', 2, {
                        target: 'aliado',
                        duration: 'enquanto-area',
                        condition: 'contra Cortantes, Perfurantes e de Concussão, para aliados dentro do Pomar (L375)',
                    }),
                ],
                immunity: ['amedrontado'],
            }),
        ],
    }),
    /* 12º Colheitora de Raízes Ancestrais: Completa; Nível 4 e 5 Raízes; 8d10 de Concussão em 6 m; teste de FOR. Níveis 1 a 3 não são possíveis. */
    forma({
        ordinal: 12,
        itemKey: 'ameixeira.12',
        name: 'Colheitora de Raízes Ancestrais',
        nameJp: 'Jū Ni no Kata - Kodai Ne no Karite',
        sheet: `${FILE}:L385-L413`,
        maneuver: COMPLETA,
        unresolved: [
            'L403: a CD da Ameixeira não está na ficha; o teste de FOR fica com base null.',
        ],
        levels: [
            gap(1, 'L395'),
            gap(2, 'L397'),
            gap(3, 'L399'),
            nivel(4, 'L401;L391;L393;L403;L405;L407;L409;L411;L413', 'ataque-teste-alvo', {
                cost: {
                    pdr: 10,
                    extras: [
                        extra('recurso', 5, 'uso', 'Raízes', { all: true }),
                        extra('exaustao', 1, 'apos-execucao'),
                    ],
                },
                requires: [
                    { kind: 'nivel-respiracao', value: '4 (L391)' },
                    { kind: 'recurso-minimo', value: '5 Raízes (L391)' },
                ],
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: false, turns: null },
                test: teste('FOR', { base: null, attrs: [] }, { onSuccess: 'metade', onFail: 'dano-e-status', once: 'por-ativacao', who: 'alvo' }),
                damage: [dmg('8d10', { type: 'Concussão', scope: 'area', when: 'sempre' })],
                apply: [
                    status('paralisado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } }),
                    status('restricao', { condition: 'sucesso-no-teste', duration: { turns: 1, until: '' } }),
                ],
                limits: { perCombat: 1 },
            }),
        ],
    }),
];

/* ------------------------------------------------------------------ combinações (combos) */

/** A Ameixeira não tem combinações de Formas na ficha. */
export const COMBOS = Object.freeze([]);
