/**
 * Respiração da Luz, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Luz.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. Escalas por Nível de Respiração (+1 em Esquiva, Deslocamento + Nível) e dados de Dano que a ficha não
 * dá não viram número: ficam em `unresolved` com a linha. Reflexo Inalcançável e Vertigem são passivas.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, recurso, status, teste } from './base.mjs';
export const KEY = 'luz';
export const FILE = 'Respiração da Luz.md';
/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 23,
        kind: 'frontmatter',
        title: 'Frontmatter e introdução da Respiração da Luz',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const MOVIMENTO_UNICA = manobra('Movimento + Única', 'and', ['movimento', 'única']);
const COMPLETA_ESPECIAL_UNICA = manobra('Completa + Especial + Única', 'and', ['completa', 'especial', 'única']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Reflexo Inalcançável',
        nameJp: 'Tōtatsu Funōna Hansha',
        sheet: `${FILE}:L24-L42`,
        kind: 'passiva',
        order: 1,
        src: 'L32;L34;L36;L38;L40',
        states: [
            {
                name: 'Esquiva Aprimorada',
                effects: [
                    buff('esquiva', 1, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 1, condition: 'permanente: +1 em Esquiva por Nível de Respiração (L32); faixa do Nível 1' }),
                    buff('esquiva', 2, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 2, condition: 'permanente: +1 em Esquiva por Nível de Respiração (L32); faixa do Nível 2' }),
                    buff('esquiva', 3, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 3, condition: 'permanente: +1 em Esquiva por Nível de Respiração (L32); faixa do Nível 3' }),
                    buff('esquiva', 4, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 4, condition: 'permanente: +1 em Esquiva por Nível de Respiração (L32); faixa do Nível 4' }),
                ],
            },
            {
                name: 'Deslocamento Aprimorado',
                effects: [
                    buff('deslocamento', 3, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 1, condition: 'permanente: Nível de Respiração + 2 m (L38); faixa do Nível 1' }),
                    buff('deslocamento', 4, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 2, condition: 'permanente: Nível de Respiração + 2 m (L38); faixa do Nível 2' }),
                    buff('deslocamento', 5, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 3, condition: 'permanente: Nível de Respiração + 2 m (L38); faixa do Nível 3' }),
                    buff('deslocamento', 6, { target: 'self', duration: 'combate', stacking: 'substitui', minBreathingLevel: 4, condition: 'permanente: Nível de Respiração + 2 m (L38); faixa do Nível 4' }),
                ],
            },
        ],
        unresolved: [
            'L34: 1 PDR para usar Vantagem na Esquiva contra o acerto, em vez do bônus fixo: custo opcional sem campo.',
            'L36: Desvantagem imposta à Esquiva anula a Vantagem (rolagem normal): regra de anulação sem campo.',
            'L40: Desgaste de Treinamento, -1 permanente em VIT após a distribuição inicial: penalidade permanente de atributo sem campo.',
        ],
    }),
    passiva({
        name: 'Vertigem',
        nameJp: '',
        sheet: `${FILE}:L244-L254`,
        kind: 'passiva',
        order: 2,
        src: 'L250;L252;L254',
        unresolved: [
            'L250: Testes de Morte: INT ou SAB, à escolha, no lugar de VIT nos próprios testes de morte: escolha por teste sem campo.',
            'L252: Suporte Kakushi, +1 nos testes de morte dos aliados enquanto presente na cena (somente classe Kakushi): sem campo.',
            'L254: o bônus não exige gasto de PDR (sem custo, nada a tipar).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
const PROTECAO_ADICIONAL = [
    'L86: Proteção Adicional: aliado abaixo de 50% do PDV Máximo recebe bônus na próxima Esquiva ou Bloqueio igual ao Nível de Respiração do praticante: escala por nível sem campo.',
    'L88: a técnica não pode ser usada no próprio praticante: restrição de alvo sem campo.',
];
export const FORMAS = [
    /* 1ª Corta-Luz: Especial; movimento até o Deslocamento; Acerto vs Esquiva; sem dano; Cegueira Parcial por 2/3/4 turnos. */
    forma({
        ordinal: 1,
        itemKey: 'luz.1',
        name: 'Corta-Luz',
        nameJp: 'Ichi no Kata - Raito Katto',
        sheet: `${FILE}:L44-L66`,
        maneuver: ESPECIAL,
        unresolved: [
            'L52: a distância máxima de movimento é igual ao Deslocamento do praticante (valor do personagem, não fixo): sem campo numérico.',
        ],
        levels: [
            nivel(1, 'L56;L44;L46;L50;L54;L64;L66', 'status-no-alvo', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'esquiva' },
                move: { distance: null, noOA: false },
                apply: [
                    status('cegueira_parcial', {
                        duration: { turns: 2, until: '' },
                        condition: 'acerto',
                        stacking: 'renova',
                    }),
                ],
                unresolved: [
                    'L54: Cegueira Parcial é aplicada no acerto e não causa dano; a condição (-2 em Acerto, Percepção e DEX) está no status do catálogo.',
                ],
            }),
            nivel(2, 'L58;L44;L46;L50;L54;L64;L66', 'status-no-alvo', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', vs: 'esquiva' },
                move: { distance: null, noOA: false },
                apply: [
                    status('cegueira_parcial', {
                        duration: { turns: 3, until: '' },
                        condition: 'acerto',
                        stacking: 'renova',
                    }),
                ],
            }),
            nivel(3, 'L60;L44;L46;L50;L54;L64;L66', 'status-no-alvo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'esquiva' },
                move: { distance: null, noOA: false },
                apply: [
                    status('cegueira_parcial', {
                        duration: { turns: 4, until: '' },
                        condition: 'acerto',
                        stacking: 'renova',
                    }),
                ],
            }),
            nivel(4, 'L62;L44;L46;L50;L54;L64;L66', 'status-no-alvo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', vs: 'esquiva' },
                move: { distance: null, noOA: false },
                apply: [
                    status('cegueira_parcial', {
                        duration: { turns: 4, until: '' },
                        condition: 'acerto',
                        stacking: 'renova',
                    }),
                ],
                unresolved: [
                    'L62: o próximo aliado que atacar o inimigo afetado recebe Vantagem na primeira rolagem de Acerto: efeito sobre aliado sem campo.',
                ],
            }),
        ],
    }),
    /* 2ª Luminescência dos Justos: Reação; aliado recebe PDR (e PDV a partir do Nível 3) após receber dano. */
    forma({
        ordinal: 2,
        itemKey: 'luz.2',
        name: 'Luminescência dos Justos',
        nameJp: 'Ni no Kata - Seigi no Kagayaki',
        sheet: `${FILE}:L70-L88`,
        maneuver: REACAO,
        unresolved: [],
        levels: [
            nivel(1, 'L78;L74;L76;L86;L88', 'recurso', {
                cost: { pdr: 1 },
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 1,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                ],
                unresolved: [...PROTECAO_ADICIONAL],
            }),
            nivel(2, 'L80;L74;L76;L86;L88', 'recurso', {
                cost: { pdr: 1 },
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 2,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                ],
                unresolved: [...PROTECAO_ADICIONAL],
            }),
            nivel(3, 'L82;L74;L76;L86;L88', 'recurso', {
                cost: { pdr: 2 },
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 2,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 2,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                ],
                unresolved: [...PROTECAO_ADICIONAL],
            }),
            nivel(4, 'L84;L74;L76;L86;L88', 'recurso', {
                cost: { pdr: 2 },
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 2,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                    recurso('PDV', {
                        target: 'aliado',
                        gain: 2,
                        when: 'dano-sofrido',
                        condition: 'aliado que recebeu dano de um ataque inimigo (L76)',
                    }),
                ],
                unresolved: [
                    'L84: remove 1 Ponto de Exaustão do aliado (o campo `remove` tira o status inteiro, não um ponto): sem campo de quantidade.',
                    ...PROTECAO_ADICIONAL,
                ],
            }),
        ],
    }),
    /* 3ª Resplandecer: Reação; após aliado aplicar Efeito de Contato; efeitos duram 2 turnos; sem dano. */
    forma({
        ordinal: 3,
        itemKey: 'luz.3',
        name: 'Resplandecer',
        nameJp: 'San no Kata - Kagayaku',
        sheet: `${FILE}:L92-L114`,
        maneuver: REACAO,
        unresolved: [
            'L110: o aliado deve acertar o ataque e aplicar efetivamente um Efeito de Contato antes da ativação: condição sem campo.',
            'L112: a técnica não causa dano adicional (o raio representa a aplicação dos efeitos).',
            'L114: suspender Resistências não remove Reduções de Dano fixas, salvo regra que as anule: sem campo.',
        ],
        levels: [
            nivel(1, 'L102;L98;L100;L110;L112;L114', 'texto', {
                cost: { pdr: 2 },
                unresolved: [
                    'L102: suspende as Resistências a dano do inimigo por 2 turnos: suspensão de Resistência sem campo no contrato.',
                ],
            }),
            nivel(2, 'L104;L98;L100;L110;L112;L114', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('esquiva', -1, { target: 'alvo', duration: 'turno', turns: 2 }),
                    buff('bloqueio', -1, { target: 'alvo', duration: 'turno', turns: 2 }),
                ],
                unresolved: [
                    'L104: mantém a suspensão de Resistências a dano do inimigo (sem campo) e aplica -1 em Esquiva e Bloqueio.',
                ],
            }),
            nivel(3, 'L106;L98;L100;L104;L110;L112;L114', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('esquiva', -1, { target: 'alvo', duration: 'turno', turns: 2 }),
                    buff('bloqueio', -1, { target: 'alvo', duration: 'turno', turns: 2 }),
                ],
                apply: [
                    status('regeneracao_suprimida', {
                        duration: { turns: 2, until: '' },
                        condition: 'sempre',
                    }),
                ],
                unresolved: [
                    'L106: mantém a suspensão de Resistências e as penalidades de Esquiva e Bloqueio (L104); a Regeneração suprimida é o status do catálogo.',
                ],
            }),
            nivel(4, 'L108;L98;L100;L104;L110;L112;L114', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('esquiva', -2, { target: 'alvo', duration: 'turno', turns: 2 }),
                    buff('bloqueio', -2, { target: 'alvo', duration: 'turno', turns: 2 }),
                ],
                apply: [
                    status('regeneracao_suprimida', {
                        duration: { turns: 2, until: '' },
                        condition: 'sempre',
                    }),
                ],
                unresolved: [
                    'L108: penalidade de Esquiva e Bloqueio passa a -2; demais efeitos mantidos (L104 e L106).',
                    'L110: condição do aliado que acertou e aplicou Efeito de Contato antes da ativação: sem campo.',
                ],
            }),
        ],
    }),
    /* 4ª Clarificação: Ataque; DEX + CAR golpes (máx. 6), cada um com +2 de Acerto e dano da arma -2. */
    forma({
        ordinal: 4,
        itemKey: 'luz.4',
        name: 'Clarificação',
        nameJp: 'Shi no Kata - Bunrui',
        sheet: `${FILE}:L118-L146`,
        maneuver: ATAQUE,
        unresolved: [
            'L126: quantidade de ataques igual a DEX + CAR, limitada a 6 por utilização: número variável, sem campo de contagem (o nível tipado mantém 1 golpe como referência).',
            'L146: os golpes fazem parte de uma única Ação de Ataque e não concedem novas ações.',
        ],
        levels: [
            nivel(1, 'L134;L126;L128;L130;L142;L144;L146', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', perAttackRoll: true, bonus: 2 },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: -2,
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] },
                    }),
                ],
                unresolved: [
                    'L130: cada acerto causa o dano normal da arma reduzido em 2, até o mínimo de zero: o piso zero não tem campo no contrato.',
                    'L134: total par e maior que zero recupera PDV igual ao Nível de Respiração (escala sem campo); total ímpar permite Efeitos de Contato pelos golpes bem-sucedidos.',
                    'L142: total par: recuperação ocorre uma vez, após resolver todos os golpes.',
                    'L144: total ímpar: Efeitos de Contato respeitando o limite de três aplicações por execução.',
                ],
            }),
            nivel(2, 'L136;L126;L128;L130;L142;L144;L146', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', perAttackRoll: true, bonus: 2 },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: -2,
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] },
                    }),
                ],
                unresolved: [
                    'L130: dano da arma reduzido em 2, até zero: piso sem campo.',
                    'L136: total par recupera PDV igual ao Nível de Respiração + INT ou SAB, à escolha: escolha e soma sem campo.',
                    'L142: recuperação única após todos os golpes; L144: Efeitos de Contato com limite de três aplicações.',
                ],
            }),
            nivel(3, 'L138;L126;L128;L130;L142;L144;L146', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', perAttackRoll: true, bonus: 2 },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: -2,
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] },
                    }),
                ],
                unresolved: [
                    'L130: dano da arma reduzido em 2, até zero: piso sem campo.',
                    'L138: total par recupera PDV igual ao Nível de Respiração + INT + SAB: soma de atributos sem campo.',
                    'L142: recuperação única após todos os golpes; L144: Efeitos de Contato com limite de três aplicações.',
                ],
            }),
            nivel(4, 'L140;L126;L128;L130;L142;L144;L146', 'ataque', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto', perAttackRoll: true, bonus: 2 },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: -2,
                        scope: 'alvo',
                        when: 'acerto',
                        weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] },
                    }),
                ],
                unresolved: [
                    'L130: dano da arma reduzido em 2, até zero: piso sem campo.',
                    'L140: total par recupera PDV igual ao Nível de Respiração + INT + SAB + CAR: soma de atributos sem campo.',
                    'L142: recuperação única após todos os golpes; L144: Efeitos de Contato com limite de três aplicações.',
                ],
            }),
        ],
    }),
    /* 5ª Ponto de Vista: Movimento + Única; corpo a corpo; teste de INT do alvo (CD 10/12/14 + INT ou SAB); Nível 1 indisponível. */
    forma({
        ordinal: 5,
        itemKey: 'luz.5',
        name: 'Ponto de Vista',
        nameJp: 'Go no Kata - Shiten',
        sheet: `${FILE}:L150-L176`,
        maneuver: MOVIMENTO_UNICA,
        unresolved: [
            'L158: requisito de estar em alcance corpo a corpo do alvo: sem campo de alcance (range não tipado para este requisito).',
            'L172: o praticante escolhe INT ou SAB para determinar a CD: escolha sem campo (a CD tipada usa INT).',
            'L174: o efeito altera o dado de Acerto, Defesa e testes de características, não o dado de dano: sem campo.',
            'L176: novas aplicações não acumulam reduções de dado.',
        ],
        levels: [
            gap(1, 'L164;L158'),
            nivel(2, 'L166;L160;L162;L172;L174;L176', 'texto', {
                cost: { pdr: 5 },
                test: teste('INT', { base: 10, attrs: ['INT'] }, { onFail: 'nada' }),
                unresolved: [
                    'L166: CD 10 + INT ou SAB do praticante; em caso de falha, o inimigo usa 1d12 em vez de 1d20 por 3 turnos (dado reduzido sem campo).',
                ],
            }),
            nivel(3, 'L168;L160;L162;L172;L174;L176', 'texto', {
                cost: { pdr: 5 },
                test: teste('INT', { base: 12, attrs: ['INT'] }, { onFail: 'nada' }),
                unresolved: [
                    'L168: CD 12 + INT ou SAB do praticante; dado reduzido passa para 1d10 por 3 turnos (sem campo).',
                ],
            }),
            nivel(4, 'L170;L160;L162;L172;L174;L176', 'texto', {
                cost: { pdr: 5 },
                test: teste('INT', { base: 14, attrs: ['INT'] }, { onFail: 'nada' }),
                unresolved: [
                    'L170: CD 14 + INT ou SAB do praticante; dado reduzido passa para 1d8 por 3 turnos (sem campo).',
                ],
            }),
        ],
    }),
    /* 6ª Tudo É uma Questão de Perspectiva: Completa + Especial + Única; escolha de efeito; Níveis 1 e 2 indisponíveis. */
    forma({
        ordinal: 6,
        itemKey: 'luz.6',
        name: 'Tudo É uma Questão de Perspectiva',
        nameJp: 'Roku no Kata - Subete wa Mikata no Mondai',
        sheet: `${FILE}:L180-L212`,
        maneuver: COMPLETA_ESPECIAL_UNICA,
        unresolved: [
            'L212: a execução consome as Ações de Movimento, Ataque, Especial e Única, preservando a Reação: custo de ações sem campo.',
            'L198-L202 (Efeito A): Cura Necrótica em aliados a até 6 m que sofreram Dano Necrótico; Dano Necrótico não é tipo de dano do contrato.',
            'L204-L210 (Efeito B): Reversão de Críticos em inimigos a até 6 m: o primeiro Acerto Crítico por inimigo em uma rodada vira Erro Crítico; sem campo de duração por nível.',
        ],
        levels: [
            gap(1, 'L190;L188'),
            gap(2, 'L192;L188'),
            nivel(3, 'L194;L188;L198;L200;L202;L204;L206;L208;L210;L212', 'texto', {
                cost: { pdr: 4 },
                choice: [
                    'Efeito A: recuperar SAB + INT de PDV de aliados com Dano Necrótico',
                    'Efeito B: Reversão de Críticos por 3 turnos',
                ],
                unresolved: [
                    'L194: escolhe um dos dois efeitos: Cura Necrótica (SAB + INT de PDV) ou Reversão de Críticos por 3 turnos (inimigos a até 6 m).',
                    'L212: consome Movimento, Ataque, Especial e Única, preservando a Reação: sem campo.',
                ],
            }),
            nivel(4, 'L196;L188;L198;L200;L202;L204;L206;L208;L210;L212', 'texto', {
                cost: { pdr: 6 },
                choice: [
                    'Efeito A: recuperar SAB + INT + CAR de PDV de aliados com Dano Necrótico',
                    'Efeito B: Reversão de Críticos por 5 turnos',
                ],
                unresolved: [
                    'L196: escolhe um dos dois efeitos: Cura Necrótica (SAB + INT + CAR de PDV) ou Reversão de Críticos por 5 turnos.',
                    'L212: consome Movimento, Ataque, Especial e Única, preservando a Reação: sem campo.',
                ],
            }),
        ],
    }),
    /* 7ª Lampejo: Especial; troca de um d20 natural com o inimigo durante disputa direta; uma troca por ativação. */
    forma({
        ordinal: 7,
        itemKey: 'luz.7',
        name: 'Lampejo',
        nameJp: 'Shichi no Kata - Senkō',
        sheet: `${FILE}:L216-L240`,
        maneuver: ESPECIAL,
        unresolved: [
            'L222: troca de d20 natural (de um d20 seu ou de aliado quando permitido) com um d20 inimigo, durante disputa direta, antes dos modificadores: a troca não tem campo no contrato.',
            'L236: apenas uma troca por ativação.',
            'L238: a troca é dos resultados naturais dos dados, não dos modificadores das características.',
            'L240: após a troca, as rolagens são resolvidas normalmente.',
        ],
        levels: [
            nivel(1, 'L228;L222;L224;L236;L238;L240', 'texto', {
                cost: { pdr: 3 },
                unresolved: [
                    'L228: troca uma rolagem sua com uma rolagem inimiga até o início do seu próximo turno: duração sem campo para troca de d20.',
                    'L236: apenas uma troca por ativação.',
                ],
            }),
            nivel(2, 'L230;L222;L224;L236;L238;L240', 'texto', {
                cost: { pdr: 4 },
                unresolved: [
                    'L230: o prazo aumenta até o final do seu próximo turno: duração sem campo para troca de d20.',
                    'L236: apenas uma troca por ativação.',
                ],
            }),
            nivel(3, 'L232;L222;L224;L236;L238;L240', 'texto', {
                cost: { pdr: 5 },
                unresolved: [
                    'L232: pode trocar uma rolagem sua ou de um aliado com uma rolagem inimiga até o início do seu próximo turno: escolha de aliado sem campo.',
                    'L236: apenas uma troca por ativação.',
                ],
            }),
            nivel(4, 'L234;L222;L224;L236;L238;L240', 'texto', {
                cost: { pdr: 6 },
                unresolved: [
                    'L234: igual ao Nível 3, mas o efeito permanece disponível até o final do seu próximo turno.',
                    'L236: apenas uma troca por ativação.',
                ],
            }),
        ],
    }),
];
export const COMBOS = [];
