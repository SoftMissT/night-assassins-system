/**
 * Respiração da Tinta, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Tinta.md (lote 6).
 * Cada nível traz `src` com as linhas da ficha ("L142;L145", sem intervalo; o intervalo fica em `sheet`). A primeira
 * linha de `src` é a do próprio nível.
 *
 * Pergaminho: a fonte cita "Pergaminho" só no nome da 8ª Forma (Prisão do Pergaminho Selado, L259). Não há mecânica de
 * Pergaminho (aprendizado por Fragmentos) nesta Respiração. Ver plans/lotes/recursos-tinta.md.
 *
 * Decisões de transcrição:
 * - CD da Tinta (L345): 10 + metade do Nível de Personagem (arredondada para baixo) + INT. Vai como cd {base, attrs,
 *   levelHalf} em cada teste que a usa.
 * - Kanjis: espaços de manutenção por Nível de Personagem (passiva Arte dos Cinco Elementos). Não é contador comum.
 * - Exceções de dado e custo (a regra simples do teste não captura): 9ª Forma N2-N4 (dado por condição e teto "até
 *   +NdM"); 7ª Forma N2 (custo em PDV, restaura PDR). Ver tests/formas-tinta.test.mjs.
 */
import { buff, dmg, extra, forma, manobra, nivel, passiva, recurso, status, teste } from './base.mjs';

export const KEY = 'tinta';
export const FILE = 'Respiração da Tinta.md';

/** Linhas que não viram Item: introdução e identidade (títulos e textos exatos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 11,
        kind: 'introducao',
        title: 'Introdução da Respiração da Tinta',
    },
    {
        from: 381,
        to: 389,
        kind: 'identidade',
        title: 'Identidade da Respiração da Tinta',
    },
]);

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);

/** CD da Tinta: 10 + metade do Nível de Personagem (arredondada para baixo) + INT (L345). */
const CD_TINTA = () => ({ base: 10, attrs: ['INT'], levelHalf: true });

/** Dano normal da arma (Ataque Padrão). */
const DA_ARMA = (scope, when) => dmg('', { type: 'da-arma', scope, when, weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } });

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Arte dos Cinco Elementos',
        sheet: `${FILE}:L15-L59`,
        kind: 'passiva',
        order: 1,
        src: 'L21;L23;L25;L29;L31;L33;L35;L37;L39;L43;L45;L47;L49;L51;L53;L55;L57;L59',
        states: [
            {
                name: 'Kanji Azul (Fluxo)',
                effects: [
                    buff('acerto', 2, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'nao-acumula',
                        condition: 'Azul - Fluxo: primeiro ataque de cada turno do aliado (L31)',
                    }),
                ],
            },
            {
                name: 'Kanji Amarelo (Luz)',
                effects: [
                    buff('defesa', 1, {
                        target: 'aliado',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'nao-acumula',
                        condition: 'Amarelo - Luz: +1 na primeira Defesa de cada turno (L29)',
                    }),
                ],
            },
            {
                name: 'Kanji Branco (Proteção)',
                effects: [
                    buff('rd', 0, {
                        target: 'aliado',
                        attr: 'FDV',
                        duration: 'combate',
                        stacking: 'nao-acumula',
                        condition: 'Branco - Proteção: RD física igual à FDV do praticante, limitada a 4 (L33)',
                    }),
                ],
            },
            {
                name: 'Kanji Vermelho (Força)',
                effects: [
                    buff('dano-final', 0, {
                        target: 'aliado',
                        attr: 'FOR',
                        duration: 'turno',
                        turns: 1,
                        stacking: 'nao-acumula',
                        condition: 'Vermelho - Força: Concussão igual à FOR no primeiro ataque bem-sucedido, limitada a +4 (L39)',
                    }),
                ],
            },
        ],
        unresolved: [
            'L25: custo de 2 PDR por Kanji individual e 4 PDR para zona de 3 m de raio: custo fora de Forma sem campo.',
            'L29: Amarelo - Luz: +2 em Percepção visual: estatística fora de BUFF_STATS (a +1 em primeira Defesa está em states).',
            'L41: espaços de manutenção por Nível de Personagem (1 a 5 Kanjis, L45-L53): capacidade sem campo de contador (patamares de recurso usam at como quantidade, não como nível).',
            'L33: Branco - Proteção: Redução de Dano físico igual à FDV, limitada a 4: RD por atributo com teto sem campo.',
            'L35: Roxo - Caos: ativa a Roleta do Caos uma vez por turno; teste de FDV contra a CD da Tinta quando aplicado direto no inimigo: ver a passiva Roleta do Caos.',
            'L37: Verde - Vida: 1d4 + metade da FDV no início do turno do aliado, até três recuperações: recuperação periódica com contagem sem campo.',
            'L39: Vermelho - Força: dano adicional de Concussão igual à FOR, limitado a +4, no primeiro ataque do aliado; em armas ignora 1 de RD física: sem campo.',
            'L43: manutenção por Nível de Personagem (espaços); Kanjis hostis duram até o fim do próximo turno do alvo: duração por Kanji sem campo.',
            'L55: Kanjis individuais permanecem até o fim do combate, forem removidos ou substituídos: limpeza por Kanji sem campo (clearsAt cobre o combate).',
            'L57: zona de 3 m de raio por 4 PDR, dura 2 turnos, afeta aliados e ocupa um espaço; só uma zona por vez: zona sem campo.',
            'L59: efeitos da mesma cor não se acumulam sobre um mesmo alvo: sem campo.',
        ],
    }),
    passiva({
        name: 'Roleta do Caos',
        sheet: `${FILE}:L63-L81`,
        kind: 'regra',
        order: 2,
        src: 'L65;L67;L69;L71;L73;L75;L77;L79;L81',
        unresolved: [
            'L67: o alvo do Kanji Roxo faz teste de FDV contra a CD da Tinta; em falha, rola 1d6: sorteio sem campo.',
            'L69: resultado 1 - Desequilibrado (−2 na próxima Defesa): resultado de sorteio sem campo.',
            'L71: resultado 2 - Desorientado (−2 em Acerto e perde Reações por 1 turno): resultado de sorteio sem campo.',
            'L73: resultado 3 - Distraído (sem Reações; Vantagem nos ataques contra ele até o fim da condição): resultado de sorteio sem campo.',
            'L75: resultado 4 - Restrição de Movimentos até o início do próximo turno: resultado de sorteio sem campo.',
            'L77: resultado 5 - Sangramento de 1d4 no início do próximo turno: dado de resultado sem campo.',
            'L79: resultado 6 - Vulnerável (dobro do dano do próximo ataque bem-sucedido): resultado de sorteio sem campo.',
            'L81: uma vez por turno por Kanji Roxo; resultados iguais não acumulam: limite sem campo.',
        ],
    }),
    passiva({
        name: 'Maestrias de Pintura',
        sheet: `${FILE}:L85-L93`,
        kind: 'regra',
        order: 3,
        src: 'L87;L89;L91;L93',
        unresolved: [
            'L87: Tinta Indelével (Nível 10): Kanjis hostis duram até o fim do segundo turno do alvo: duração sem campo.',
            'L89: Mistura (Nível 15): combina duas cores em um Kanji ocupando um espaço, por 4 PDR: custo fora de Forma sem campo.',
            'L91: somente um Kanji combinado pode ser mantido por vez: limite sem campo.',
            'L93: Pintura Suprema (Nível 20): alcance de 18 m e três Kanjis de cores aleatórias no início do combate: sem campo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais',
        sheet: `${FILE}:L343-L377`,
        kind: 'regra',
        order: 4,
        src: 'L345;L347;L349;L351;L353;L355;L357;L359;L361;L363;L365;L367;L369;L371;L373;L375;L377',
        unresolved: [
            'L351: Silenciado impede o uso de Formas e poderes espirituais conforme o status: regra completa do status sem campo (silenciado existe em statuses).',
            'L353: Paralisia aplica as incapacitações e salvaguardas previstas no sistema: regra de referência, sem efeito próprio.',
            'L377: Exaustão segue as regras de níveis de Exaustão do Night Assassin\'s: regra de referência.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
/** Benefícios do Domínio (L325-L335), iguais em todos os níveis; raio, custo e pendências mudam por nível. */
function dominio(level, src, raio, pdr, unresolved, cost = {}) {
    return nivel(level, `${src};L333;L331;L335`, 'utilidade', {
        cost: { pdr, ...cost },
        area: { shape: 'circulo', radius: raio, length: null, maxTargets: null, includesAllies: true, turns: 3 },
        buff: [
            buff('acerto', 1, { target: 'aliado', duration: 'turno', turns: 3, condition: 'Azul: +1 no primeiro ataque de cada turno dentro do Domínio (L329)' }),
            buff('defesa', 1, { target: 'aliado', duration: 'turno', turns: 1, condition: 'Amarelo: +1 na primeira Defesa de cada turno (L327)' }),
            buff('rd', 2, { target: 'aliado', duration: 'turno', turns: 3, condition: 'Branco: Redução de Dano física 2 (L331)' }),
            buff('dano-final', 2, { target: 'aliado', duration: 'turno', turns: 1, condition: 'Vermelho: +2 de Concussão no primeiro ataque bem-sucedido de cada turno do aliado (L335)' }),
        ],
        resource: [recurso('PDV', { target: 'aliado', gain: 0, dice: '1d4', attrs: [], when: 'turno', condition: 'Verde: recupera 1d4 de PDV no início do turno (L333)' })],
        unresolved,
    });
}

export const FORMAS = [
    /* 1ª Forma, Especial: névoa de 4,5 m a 6 m por 2 turnos; furtividade e proteção de até três aliados (L97-L117). */
    forma({
        ordinal: 1,
        itemKey: 'tinta.1',
        name: 'Névoa de Tinta Oculta',
        nameJp: 'Ichi no Kata - Sumigakure no Kiri',
        sheet: `${FILE}:L97-L117`,
        maneuver: ESPECIAL,
        unresolved: [
            'L115: a névoa desaparece se o praticante ficar Inconsciente ou se afastar mais de 1,5 m do ponto de criação: condição de encerramento sem campo.',
            'L117: Sinergia com Kanji Branco: aliados recebem +2 de RD física dentro da névoa: RD sem campo.',
        ],
        levels: [
            nivel(1, 'L105', 'texto', {
                cost: { pdr: 3 },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: null, includesAllies: true, turns: 2 },
                unresolved: ['L105: inimigos recebem Desvantagem nos ataques contra aliados protegidos: a condição de alvo protegido e a Desvantagem por área não têm campo (exceção nominal).'],
            }),
            nivel(2, 'L107', 'utilidade', {
                cost: { pdr: 5 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: true, turns: 2 },
                buff: [buff('acerto', -2, { target: 'alvo', duration: 'enquanto-area', condition: 'ataques à distância dos inimigos na névoa: −2 em Acerto (L107)' })],
                unresolved: ['L107: a Desvantagem contra aliados protegidos (L105) também vale neste nível: sem campo.'],
            }),
            nivel(3, 'L109', 'utilidade', {
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: true, turns: 2 },
                buff: [buff('acerto', -2, { target: 'alvo', duration: 'enquanto-area', condition: 'mantém o −2 à distância do Nível 2 (L107)' })],
                unresolved: ['L109: aliados na névoa tentam Furtividade por Ação de Movimento sem cobertura: Furtividade sem valor na fonte e sem campo; a Desvantagem de L105 também segue.'],
            }),
            nivel(4, 'L111', 'utilidade', {
                cost: { pdr: 11 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: null, includesAllies: true, turns: 2 },
                buff: [
                    buff('acerto', -2, { target: 'alvo', duration: 'enquanto-area', condition: 'mantém o −2 à distância (L107)' }),
                    buff('anulacao-ataque', 1, { target: 'aliado', duration: 'execucao', condition: 'até três aliados protegidos: anula o dano do primeiro ataque físico que os atingir (L111)' }),
                ],
                unresolved: ['L111: a Desvantagem contra aliados protegidos segue dos Níveis 1 e 2 (também): sem campo.'],
            }),
        ],
    }),
    /* 2ª Forma, Especial, alcance 9 m: remove condições e recupera PDV por Nível (L121-L141). */
    forma({
        ordinal: 2,
        itemKey: 'tinta.2',
        name: 'Cascata Purificadora',
        nameJp: 'Ni no Kata - Kiyome no Taki',
        sheet: `${FILE}:L121-L141`,
        maneuver: ESPECIAL,
        unresolved: [
            'L139: não remove Exaustão, Dano de Ferida, Morte ou condições permanentes: limite de remoção sem campo.',
            'L141: Sinergia com Kanji Verde: os dados de cura são maximizados, uma vez por aliado por combate: sem campo.',
        ],
        levels: [
            nivel(1, 'L131', 'texto', {
                cost: { pdr: 3 },
                range: { m: 9, target: 'aliado' },
                choice: ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial'],
                unresolved: ['L131: remove até duas condições entre as seis listadas em choice: a escolha de até duas não tem campo.'],
            }),
            nivel(2, 'L133', 'texto', {
                cost: { pdr: 5 },
                range: { m: 9, target: 'aliado' },
                choice: ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial', 'desorientado', 'atordoado'],
                unresolved: ['L133: a escolha de até duas condições do Nível 1 continua valendo, sem campo de escolha no contrato.'],
            }),
            nivel(3, 'L135', 'recurso', {
                cost: { pdr: 8 },
                range: { m: 9, target: 'aliado' },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        dice: '3d8',
                        attrs: ['FDV'],
                        when: 'uso',
                        condition: 'recupera 3d8 + FDV de PDV (L135)',
                    }),
                ],
                choice: ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial', 'desorientado', 'atordoado', 'paralisado'],
                unresolved: ['L135: a escolha de até duas condições do Nível 1 continua valendo, sem campo de escolha no contrato.'],
            }),
            nivel(4, 'L137', 'recurso', {
                cost: { pdr: 12 },
                range: { m: 9, target: 'aliado' },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        dice: '4d8',
                        attrs: ['FDV'],
                        when: 'uso',
                        condition: 'recupera 4d8 + FDV de PDV (L137)',
                    }),
                ],
                immunity: ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial'],
                remove: ['sangramento', 'envenenado', 'em_chamas', 'derrubado', 'desequilibrado', 'surdez_parcial', 'desorientado', 'atordoado', 'paralisado'],
                unresolved: ['L137: a imunidade do aliado vale até o início do próximo turno dele: a duração da imunidade não tem campo.'],
            }),
        ],
    }),
    /* 3ª Forma, Especial: besta que distrai (Distraído, Desorientado) e bestas defensivas (L145-L163). */
    forma({
        ordinal: 3,
        itemKey: 'tinta.3',
        name: 'Procissão das Bestas de Tinta',
        nameJp: 'San no Kata - Sumi Giga Hyakki Yagyō',
        sheet: `${FILE}:L145-L163`,
        maneuver: ESPECIAL,
        unresolved: [
            'L161: as bestas defensivas duram até o início do segundo turno do praticante após a ativação, ou até interceptarem um ataque: duração sem campo.',
            'L163: Sinergia com Kanji Roxo: a primeira besta a atingir ou ser destruída por um inimigo pode ativar a Roleta do Caos contra ele: sem campo.',
        ],
        levels: [
            nivel(1, 'L153', 'utilidade', {
                cost: { pdr: 3 },
                range: { m: 9, target: 'inimigo' },
                buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'proximo-ataque', condition: 'Vantagem no próximo ataque contra o inimigo distraído pela besta (L153)' })],
            }),
            nivel(2, 'L155', 'status-no-alvo', {
                cost: { pdr: 5 },
                range: { m: 9, target: 'inimigo' },
                test: teste('SAB', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('distraido', { condition: 'falha-no-teste' })],
            }),
            nivel(3, 'L157', 'status-no-alvo', {
                cost: { pdr: 8 },
                range: { m: 9, target: 'inimigo' },
                test: teste('SAB', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('desorientado', { condition: 'falha-no-teste' })],
                unresolved: ['L157: em falha recebe Desorientado em vez de Distraído: substituição com a mesma condição de falha, sem campo de troca.'],
            }),
            nivel(4, 'L159', 'utilidade', {
                cost: { pdr: 12 },
                range: { m: 9, target: 'aliado' },
                buff: [buff('anulacao-ataque', 1, { target: 'aliado', duration: 'execucao', condition: 'até três bestas defensivas, cada uma anula o primeiro ataque físico de um aliado protegido (L159)' })],
                unresolved: ['L159: até três bestas para três aliados: a quantidade por aliado não cabe em um buff por alvo.'],
            }),
        ],
    }),
    /* 4ª Forma, Especial: armadura de tinta com Esquiva e Bloqueio +3, espinhos de 3d8 no 4º Nível (L167-L185). */
    forma({
        ordinal: 4,
        itemKey: 'tinta.4',
        name: 'Pintura da Fortaleza de Ferro',
        nameJp: 'Shi no Kata - Kōtetsu no Yoroi-e',
        sheet: `${FILE}:L167-L185`,
        maneuver: ESPECIAL,
        unresolved: [
            'L183: o revide ocorre uma vez por aliado protegido em cada ativação e não exige rolagem de Acerto: limite de revide sem campo.',
            'L185: Sinergia com Kanji Vermelho: o dano dos espinhos sobe para 4d8: dado de sinergia só em pendência.',
        ],
        levels: [
            nivel(1, 'L175', 'utilidade', {
                cost: { pdr: 4 },
                range: { m: 9, target: 'aliado' },
                buff: [
                    buff('esquiva', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'até o início do próximo turno do praticante (L175)' }),
                    buff('bloqueio', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'até o início do próximo turno do praticante (L175)' }),
                ],
            }),
            nivel(2, 'L177;L175', 'utilidade', {
                cost: { pdr: 6 },
                range: { m: 9, target: 'aliado' },
                buff: [
                    buff('esquiva', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'mantém (L175)' }),
                    buff('bloqueio', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'mantém (L175)' }),
                ],
                unresolved: ['L177: Resistência a Cortante, Perfurante e Concussão para o aliado: "Resistência" (metade do dano do tipo) sem campo.'],
            }),
            nivel(3, 'L179;L175', 'utilidade', {
                cost: { pdr: 9 },
                range: { m: 4.5, target: 'aliado' },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: 3, includesAllies: true, turns: null },
                buff: [
                    buff('esquiva', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'até três aliados na área (L179)' }),
                    buff('bloqueio', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'até três aliados na área (L179)' }),
                ],
                unresolved: ['L177: a Resistência a Cortante, Perfurante e Concussão do Nível 2 segue neste nível (também): sem campo.'],
            }),
            nivel(4, 'L181;L175', 'reacao-contra-ataque', {
                cost: { pdr: 12 },
                range: { m: 4.5, target: 'aliado' },
                area: { shape: 'circulo', radius: 4.5, length: null, maxTargets: 3, includesAllies: true, turns: null },
                damage: [dmg('3d8', { type: 'Perfurante', scope: 'contra-ataque', when: 'sempre' })],
                buff: [
                    buff('esquiva', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'mantém (L175)' }),
                    buff('bloqueio', 3, { target: 'aliado', duration: 'turno', turns: 1, condition: 'mantém (L175)' }),
                ],
                unresolved: ['L177: a Resistência do Nível 2 segue neste nível (também): sem campo.', 'L181: espinhos: o primeiro inimigo que atingir cada aliado protegido com ataque corpo a corpo sofre 3d8 Perfurante: revide por aliado, sem campo de revide.'],
            }),
        ],
    }),
    /* 5ª Forma, Especial: deslocamento adicional e Ação de Movimento extra para aliados a 9 m (L189-L207). */
    forma({
        ordinal: 5,
        itemKey: 'tinta.5',
        name: 'Traço Célere: Voo das Andorinhas',
        nameJp: 'Go no Kata - Sōhitsu Tsubame Gaeshi',
        sheet: `${FILE}:L189-L207`,
        maneuver: ESPECIAL,
        unresolved: [
            'L205: o deslocamento imediato não consome uma ação do aliado: sem campo.',
            'L207: Sinergia com Kanji Azul: o aliado recebe Vantagem no primeiro ataque após o deslocamento concedido: sem campo.',
        ],
        levels: [
            nivel(1, 'L197', 'texto', {
                cost: { pdr: 3 },
                range: { m: 9, target: 'aliado' },
                move: { distance: null, noOA: false },
                unresolved: ['L197: deslocamento adicional igual ao Deslocamento Padrão do aliado: valor não numérico (move.distance fica nulo) e sem campo de efeito (exceção nominal).'],
            }),
            nivel(2, 'L199', 'texto', {
                cost: { pdr: 4 },
                range: { m: 9, target: 'aliado' },
                move: { distance: null, noOA: true },
                unresolved: ['L199: sem Ataques de Oportunidade no trecho e ignora Terreno Difícil com superfície utilizável: sem campo de efeito (exceção nominal).'],
            }),
            nivel(3, 'L201', 'texto', {
                cost: { pdr: 7 },
                range: { m: 9, target: 'aliado' },
                unresolved: ['L201: Ação de Movimento adicional no próximo turno do aliado: sem campo de ação extra (exceção nominal).'],
            }),
            nivel(4, 'L203', 'utilidade', {
                cost: { pdr: 10 },
                range: { m: 9, target: 'aliado' },
                buff: [
                    buff('esquiva', 2, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado +2 em Esquiva por 2 turnos (L203)' }),
                    buff('bloqueio', 2, { target: 'aliado', duration: 'turno', turns: 2, condition: 'aliado +2 em Bloqueio por 2 turnos (L203)' }),
                ],
                unresolved: ['L203: Deslocamento dobrado e uma Ação de Movimento adicional por turno durante 2 turnos: dobro e ação extra sem campo.'],
            }),
        ],
    }),
    /* 6ª Forma, Ataque, alcance 9 m: DEX contra a CD da Tinta; cegueira, surdez e silêncio; cone no 4º Nível (L211-L233). */
    forma({
        ordinal: 6,
        itemKey: 'tinta.6',
        name: 'O Vazio da Tela em Branco',
        nameJp: 'Roku no Kata - Kūhaku no Kyanbasu',
        sheet: `${FILE}:L211-L233`,
        maneuver: ATAQUE,
        unresolved: [
            'L231: as durações desta Forma prevalecem sobre as durações habituais das condições aplicadas: regra de duração sem campo.',
            'L233: Sinergia com Kanji Roxo: os inimigos recebem −2 no teste de DEX contra esta Forma: penalidade de teste sem campo.',
        ],
        levels: [
            nivel(1, 'L223', 'status-no-alvo', {
                cost: { pdr: 4 },
                range: { m: 9, target: 'inimigo' },
                test: teste('DEX', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('cegueira_parcial', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' })],
            }),
            nivel(2, 'L225', 'status-no-alvo', {
                cost: { pdr: 6 },
                range: { m: 9, target: 'inimigo' },
                test: teste('DEX', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('cegueira_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('surdez_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                ],
            }),
            nivel(3, 'L227', 'status-no-alvo', {
                cost: { pdr: 9 },
                range: { m: 9, target: 'inimigo' },
                test: teste('DEX', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('cegueira_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('surdez_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('silenciado', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' }),
                ],
            }),
            nivel(4, 'L229', 'status-no-alvo', {
                cost: { pdr: 12 },
                area: { shape: 'cone', radius: null, length: 9, maxTargets: null, includesAllies: false, turns: null },
                test: teste('DEX', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [
                    status('cegueira_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('surdez_parcial', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' }),
                    status('silenciado', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' }),
                ],
                unresolved: ['L229: cone de 9 m, todos os inimigos no cone: área com comprimento sem largura (radius nulo).'],
            }),
        ],
    }),
    /* 7ª Forma, Completa: recupera PDR; círculo de cura por turno; aliado recebe uma habilidade por combate (L237-L255). */
    forma({
        ordinal: 7,
        itemKey: 'tinta.7',
        name: 'Quietude do Tinteiro Zen',
        nameJp: 'Shichi no Kata - Zen Suzuri no Seijaku',
        sheet: `${FILE}:L237-L255`,
        maneuver: COMPLETA,
        unresolved: [
            'L253: o Nível 4 não recupera Ações Únicas, Ações Épicas nem habilidades limitadas por descanso: restrição de recuperação sem campo.',
            'L255: Sinergia com Kanji Verde: aliados recebem +1d6 de cura adicional uma vez durante o Círculo Zen: sem campo.',
        ],
        levels: [
            nivel(1, 'L245', 'recurso', {
                resource: [recurso('PDR', { target: 'self', gain: 3, when: 'uso', condition: 'recupera 3 PDR, sem custo além da Ação Completa (L245)' })],
            }),
            nivel(2, 'L247', 'recurso', {
                cost: { pdr: null, extras: [extra('pdv', 5, 'uso')] },
                range: { m: null, target: 'aliado' },
                resource: [recurso('PDR', { target: 'aliado', gain: 6, when: 'uso', condition: 'aliado adjacente; o praticante perde 5 PDV (L247)' })],
            }),
            nivel(3, 'L249', 'recurso', {
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 3, length: null, maxTargets: null, includesAllies: true, turns: 2 },
                resource: [
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 0,
                        dice: '1d6',
                        attrs: ['INT'],
                        when: 'turno',
                        condition: 'aliados na área recuperam 1d6 + INT de PDV no início de seus turnos (L249)',
                    }),
                ],
            }),
            nivel(4, 'L251', 'texto', {
                cost: { pdr: 12 },
                limits: { perCombat: 1 },
                range: { m: null, target: 'aliado' },
                unresolved: ['L251: uma vez por combate, o aliado adjacente recupera uma utilização de habilidade de classe: recuperação de habilidade sem campo (exceção nominal).'],
            }),
        ],
    }),
    /* 8ª Forma, Ataque, alcance 9 m: FOR contra a CD da Tinta; Restrição, Paralisia e Gaiola de 30 PDV (L259-L281). */
    forma({
        ordinal: 8,
        itemKey: 'tinta.8',
        name: 'Prisão do Pergaminho Selado',
        nameJp: 'Hachi no Kata - Fūin no Makimono',
        sheet: `${FILE}:L259-L281`,
        maneuver: ATAQUE,
        unresolved: [
            'L273: Desvantagem em ataques à distância enquanto o alvo estiver preso: sem campo.',
            'L279: a Gaiola pode ser atacada normalmente; quando destruída, aplica Desequilibrado ao inimigo que estava preso: sem campo.',
            'L281: Sinergia com Kanji Amarelo: um inimigo preso sofre 2d6 de Concussão no início de seu turno, uma vez por rodada: dado de sinergia só em pendência.',
        ],
        levels: [
            nivel(1, 'L271', 'status-no-alvo', {
                cost: { pdr: 4 },
                range: { m: 9, target: 'inimigo' },
                test: teste('FOR', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('restricao', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' })],
            }),
            nivel(2, 'L273', 'status-no-alvo', {
                cost: { pdr: 6 },
                range: { m: 9, target: 'inimigo' },
                test: teste('FOR', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('restricao', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' })],
            }),
            nivel(3, 'L275', 'status-no-alvo', {
                cost: { pdr: 9 },
                range: { m: 9, target: 'inimigo' },
                test: teste('FOR', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('restricao', { duration: { turns: 2, until: '' }, condition: 'falha-no-teste' })],
                unresolved: ['L275: Gaiola de Tinta com 30 PDV: barreira com PDV próprio, que impede o inimigo de sair ou atacar criaturas fora dela, sem campo de objeto.'],
            }),
            nivel(4, 'L277', 'status-no-alvo', {
                cost: { pdr: 12 },
                range: { m: 9, target: 'inimigo' },
                test: teste('FOR', CD_TINTA(), { who: 'alvo', onFail: 'status' }),
                apply: [status('paralisado', { duration: { turns: null, until: 'proximo-turno' }, condition: 'falha-no-teste' })],
                unresolved: ['L277: Paralisia respeita as salvaguardas normais do status: salvaguarda sem campo.'],
            }),
        ],
    }),
    /* 9ª Forma, Ataque: corte único; dano da arma + 3d10 a 6d10 Cortante; dado por condição e teto só em pendência nos níveis 2 a 4 (L285-L305). */
    forma({
        ordinal: 9,
        itemKey: 'tinta.9',
        name: 'Corte de Tinta: O Final da História',
        nameJp: 'Ku no Kata - Hitofude Ketsu',
        sheet: `${FILE}:L285-L305`,
        maneuver: ATAQUE,
        unresolved: [
            'L301: a técnica exige uma única rolagem de Acerto; condições repetidas contam uma vez para o dano adicional: escopo sem campo.',
            'L303: Sinergia com Kanji Vermelho: Vantagem no Acerto e 2d8 de Concussão; depois, o praticante sofre 2d6 de Concussão que não pode ser reduzido: dados de sinergia só em pendência.',
        ],
        levels: [
            nivel(1, 'L293', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('3d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L295', 'ataque', {
                cost: { pdr: 8 },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('4d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: ['L295: +1d10 por condição negativa diferente no alvo, até +3d10: dado por unidade e teto sem campo de condição (perUnit não tem "condição").'],
            }),
            nivel(3, 'L297', 'ataque', {
                cost: { pdr: 10, extras: [extra('exaustao', 1, 'apos-execucao')] },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('5d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: [
                    'L297: +1d10 por condição, até +4d10, e ignora 4 pontos de RD física: dado por condição e redução numérica sem campo (ignoresResistance é booleano).',
                ],
            }),
            nivel(4, 'L299', 'ataque', {
                cost: { pdr: 12, extras: [extra('exaustao', 1, 'apos-execucao')] },
                attack: { roll: 'acerto' },
                damage: [DA_ARMA('alvo', 'acerto'), dmg('6d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: [
                    'L299: +1d10 por condição, até +4d10; ignora 6 pontos de RD física; contra inimigo abaixo de 25% do PDV Máximo, +4d10 adicionais: dado por condição, teto e limiar sem campo.',
                ],
            }),
        ],
    }),
    /* 10ª Forma, Completa: Domínio de 9 m (12 m no 4º Nível) por 3 turnos; benefícios por cor iguais em todos os níveis (L315-L339). */
    forma({
        ordinal: 10,
        itemKey: 'tinta.10',
        name: 'Tsunami da Criação Primordial',
        nameJp: 'Jū no Kata - Banbutsu Sōzō no Tsunami',
        sheet: `${FILE}:L309-L339`,
        maneuver: COMPLETA,
        unresolved: [
            'L337: os benefícios do Domínio não ocupam espaços de manutenção e não se acumulam com Kanjis comuns da mesma cor: sem campo.',
            'L339: o Domínio termina após 3 turnos ou se o praticante ficar Atordoado ou Inconsciente: encerramento sem campo.',
        ],
        levels: [
            dominio(1, 'L315', 9, 9, []),
            dominio(2, 'L317', 9, 11, ['L317: inimigos na área sofrem Terreno Difícil e −2 em testes de resistência contra Formas da Tinta: efeito de área sem campo (exceção nominal).']),
            dominio(3, 'L319', 9, 13, ['L319: uma vez por rodada, a Reação reposiciona um aliado voluntário dentro da área, sem Ataques de Oportunidade: reposicionamento sem campo (exceção nominal).']),
            dominio(4, 'L321', 12, 16, ['L321: cada aliado protegido evita uma vez ser reduzido a 0 PDV, ficando com 1 PDV: sem campo (exceção nominal).'], { extras: [extra('exaustao', 2, 'apos-execucao')] }),
        ],
    }),
];

export const COMBOS = [];

