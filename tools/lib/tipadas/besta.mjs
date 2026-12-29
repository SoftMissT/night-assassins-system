/**
 * Respiração da Besta, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Besta.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): "igual ao nível anterior" é explícito e copia o nível
 * anterior. "O bônus aumenta para…" substitui o valor anterior. Presas sem níveis na ficha (Percepção Espacial, com custo
 * fixo) têm os quatro níveis com o mesmo texto, marcado em pendência. Flexibilidade da Fera tem duas variações
 * independentes: cada uma vira um Item com o mesmo groupKey (contrato de variação).
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Nunca cita linha de dados ou de PDR de outro nível.
 * "Presa" é o rótulo da ficha (FORM_TITLE_RE aceita "Presa").
 */
import { buff, dmg, extra, forma, gap, manobra, nivel, recurso, status, teste } from './base.mjs';

export const KEY = 'besta';
export const FILE = 'Respiração da Besta.md';

/** Linhas que não viram Item: front matter e introdução (títulos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 21,
        kind: 'introducao',
        title: 'Introdução da Respiração da Besta',
    },
]);

/** Sem passivas nesta Respiração: a ficha não tem seção de Passiva Especial. */
export const PASSIVAS = [];

const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const REACAO = manobra('Reação', 'one', ['reação']);

/** CD 9 + FOR do praticante (L60). */
const CD_9_FOR = { base: 9, attrs: ['FOR'], levelHalf: false };
/** CD 16 e 14 para SAB (L76, L78). */
const CD_16 = { base: 16, attrs: [], levelHalf: false };
const CD_14 = { base: 14, attrs: [], levelHalf: false };
/** CD 8 + CAR + FOR do inimigo (L198): atributos do alvo, sem campo no contrato. */

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Perfurar e Extrair: Especial; próximo Ataque Padrão bem-sucedido ganha FOR a FOR+FDV+2; N4 recupera 3 PDV. */
    forma({
        ordinal: 1,
        itemKey: 'besta.1',
        name: 'Perfurar e Extrair',
        nameJp: 'Ichi no Kiba - Ugachi Nuki',
        sheet: `${FILE}:L24-L40`,
        maneuver: ESPECIAL,
        unresolved: [
            'L30: o bônus vale para o próximo Ataque Padrão bem-sucedido do turno: duração e consumo do bônus não têm campo.',
            'L38: no N4, gastar 1 PDR adicional é opcional: custo opcional sem campo (não tipado como custo fixo).',
            'L40: no N4, recupera 3 PDV só se o ataque for bem-sucedido: ganho condicional ao acerto e ao PDR opcional, sem campo de condição; removido do nível (pendência).',
        ],
        levels: [
            { n: 1, line: 'L32', pdr: 1, attrs: ['FOR'], flat: 0 },
            { n: 2, line: 'L34', pdr: 2, attrs: ['FOR'], flat: 2 },
            { n: 3, line: 'L36', pdr: 3, attrs: ['FOR', 'FDV'], flat: 2 },
            { n: 4, line: 'L38', pdr: 4, attrs: ['FOR', 'FDV'], flat: 2, recupera: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L30;L40`, 'dano-proximo-ataque', {
                cost: { pdr: l.pdr },
                damage: [
                    dmg('', {
                        type: 'da-arma',
                        flat: l.flat,
                        attrs: l.attrs,
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                unresolved:
                    l.n === 1
                        ? ['L32: "acrescenta FOR ao dano": o tipo do acréscimo segue o dano da arma (da-arma), por leitura da ficha.']
                        : l.n === 2
                          ? ['L34: "FOR + 2": o +2 é fixo; o tipo do acréscimo segue o dano da arma, por leitura.']
                          : [],
            })
        ),
    }),
    /* 2ª Rasgar: Ataque; Acerto Crítico automático (N1); Sangramento pela metade da FOR (N2); +1 em Acerto (N3); VIT CD 9 + FOR (N4). */
    forma({
        ordinal: 2,
        itemKey: 'besta.2',
        name: 'Rasgar',
        nameJp: 'Ni no Kiba - Kirisaki',
        sheet: `${FILE}:L44-L62`,
        maneuver: ATAQUE,
        unresolved: [
            'L52: a técnica é Ataque Padrão para efeitos de contato: sem campo de contato.',
            'L56: Sangramento de "metade da FOR, arredondada para cima" por 2 turnos: o valor do Sangramento não é tipado (metade e arredondamento não têm campo em amountAttrs); só a duração e o status estão no nível.',
            'L62: o Sangramento causa dano no início do turno do inimigo; o Acerto Crítico automático não dispensa a rolagem de Acerto: regras sem campo.',
        ],
        levels: [
            { n: 1, line: 'L54', pdr: 3, critico: 'automatico', bonus: 0, sang: false, vit: false },
            { n: 2, line: 'L56', pdr: 3, critico: 'automatico', bonus: 0, sang: true, vit: false },
            { n: 3, line: 'L58', pdr: 3, critico: 'automatico', bonus: 1, sang: true, vit: false },
            { n: 4, line: 'L60', pdr: 3, critico: 'automatico', bonus: 1, sang: true, vit: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L52;L62`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', critical: l.critico, bonus: l.bonus },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                apply: [
                    ...(l.sang ? [status('sangramento', { duration: { turns: 2, until: '' }, condition: 'acerto' })] : []),
                    ...(l.vit ? [status('atordoado', { duration: { turns: 1, until: '' }, condition: 'falha-no-teste' })] : []),
                ],
                test: l.vit ? teste('VIT', CD_9_FOR, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }) : null,
                unresolved:
                    l.n === 4
                        ? ['L60: o VIT vale só se o ataque acertar: a ordem "caso acerte" entre acerto e teste não tem campo; o teste está no nível e o Atordoado depende de falha.']
                        : [],
            })
        ),
    }),
    /* 3ª Rasgue e Devore: Especial; recupera PDV igual ao dano; SAB CD 16/14 para ver o PDV restante; +5 m ou +2 Bloqueio no N4. */
    forma({
        ordinal: 3,
        itemKey: 'besta.3',
        name: 'Rasgue e Devore',
        nameJp: 'San no Kiba - Kuizaki',
        sheet: `${FILE}:L66-L82`,
        maneuver: ESPECIAL,
        unresolved: [
            'L74: recupera PDV igual ao dano causado: o valor depende do dano do golpe e não tem campo (gain é fixo).',
            'L76: o teste de SAB revela o PDV restante do inimigo, antes da técnica: informação sem campo.',
            'L80: no N4, +5 m de Deslocamento ou +2 em Bloqueio até o fim do próximo turno, à escolha: escolha entre bônus sem campo.',
            'L82: se o ataque fortalecido não finalizar o inimigo, a técnica não pode ser usada de novo no combate: limite condicional ao resultado sem campo.',
        ],
        levels: [
            { n: 1, line: 'L74', pdr: 1, teste: null, choice: [] },
            { n: 2, line: 'L76', pdr: 2, teste: CD_16, choice: [] },
            { n: 3, line: 'L78', pdr: 2, teste: CD_14, choice: [] },
            { n: 4, line: 'L80', pdr: 3, teste: CD_14, choice: ['+5 m de Deslocamento (L80)', '+2 em Bloqueio até o fim do próximo turno (L80)'] },
        ].map((l) =>
            nivel(l.n, `${l.line};L82`, 'recurso', {
                cost: { pdr: l.pdr },
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        gain: 0,
                        when: 'acerto',
                        condition: 'igual ao dano causado no próximo ataque bem-sucedido, Padrão ou técnica (L74)',
                    }),
                ],
                test: l.teste ? teste('SAB', l.teste, { who: 'self', onSuccess: 'nada', onFail: 'nada' }) : null,
                choice: l.choice,
            })
        ),
    }),
    /* 4ª Triture em Pedaços: Única; 1 a 2 Ataques Padrão adicionais; +2 em Acerto nos adicionais do N4. */
    forma({
        ordinal: 4,
        itemKey: 'besta.4',
        name: 'Triture em Pedaços',
        nameJp: 'Shi no Kiba - Kiri Komazaki',
        sheet: `${FILE}:L90-L104`,
        maneuver: UNICA,
        unresolved: [
            'L102: os ataques adicionais exigem rolagens próprias e não concedem novas Ações de Ataque: sem campo.',
            'L104: combinação com a 5ª Presa (ciclone por ataque adicional): sem campo de combinação entre Formas.',
            'L96: o ataque adicional do N2 vale após Ataque Padrão ou Técnica de Ataque, sem exigir a Ação de Ataque: gatilho sem campo.',
        ],
        levels: [
            { n: 1, line: 'L94', pdr: 2, extra: 1, bonus: 0 },
            { n: 2, line: 'L96', pdr: 2, extra: 1, bonus: 0 },
            { n: 3, line: 'L98', pdr: 3, extra: 2, bonus: 0 },
            { n: 4, line: 'L100', pdr: 4, extra: 2, bonus: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L102;L104`, 'ataque-extra', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', extraAttacks: l.extra },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                buff:
                    l.bonus > 0
                        ? [buff('acerto', l.bonus, { target: 'self', duration: 'ataque', condition: 'ataques adicionais desta Forma (L100)' })]
                        : [],
            })
        ),
    }),
    /* 5ª Executor Maluco: Ataque; ciclone de 5 m à frente e 3 m para cada lado; Esquiva CD 10 a 14 + DEX ou FOR; 2d10 a 6d10. */
    forma({
        ordinal: 5,
        itemKey: 'besta.5',
        name: 'Executor Maluco',
        nameJp: 'Go no Kiba - Kuruizaki',
        sheet: `${FILE}:L110-L132`,
        maneuver: ATAQUE,
        unresolved: [
            'L116: a área é de 3 m para cada lado e 5 m à frente: formato retangular, só o comprimento de 5 m é tipado (linha).',
            'L120-L128: a CD é 10 (N1), 12 (N3) e 14 (N4) + DEX ou FOR, à escolha do praticante: o atributo da CD é um dos dois, sem campo de escolha; tipado como DEX com a escolha em choice.',
            'L132: cada ciclone resolve-se à parte, com os testes de Esquiva dos aliados: sem campo de combinação.',
        ],
        levels: [
            { n: 1, line: 'L120', pdr: 2, dado: '2d10', base: 10, attrs: ['DEX'], tipo: 'Cortante', atributos: [] },
            { n: 2, line: 'L122', pdr: 3, dado: '3d10', base: 10, attrs: ['DEX'], tipo: 'Cortante', atributos: ['FOR'] },
            { n: 3, line: 'L124', pdr: 4, dado: '5d10', base: 12, attrs: ['DEX'], tipo: 'Cortante', atributos: ['FOR', 'DEX'] },
            { n: 4, line: 'L126', pdr: 4, dado: '6d10', base: 14, attrs: ['DEX'], tipo: 'Cortante', atributos: ['FOR', 'DEX'] },
        ].map((l) =>
            nivel(l.n, `${l.line};L118;L128;L132`, 'ataque-area', {
                cost: { pdr: l.pdr },
                attack: { roll: 'nenhum' },
                area: { shape: 'linha', radius: null, length: 5, maxTargets: null, includesAllies: true, turns: null },
                damage: [dmg(l.dado, { type: l.tipo, attrs: l.atributos, scope: 'area', when: 'falha-no-teste' })],
                test: teste('ESQUIVA', { base: l.base, attrs: l.attrs }, { who: 'alvo', onSuccess: 'nada', onFail: 'dano' }),
                choice: ['DEX', 'FOR'],
                unresolved:
                    l.n === 1
                        ? ['L120: "CD 10 + DEX ou FOR": a escolha de atributo tem uma só entrada em attrs; a escolha fica em choice (ver L128).']
                        : l.n === 2
                          ? ['L122: o tipo Cortante é herdado do N1 (a linha não repete o tipo).']
                          : [],
            })
        ),
    }),
    /* 6ª Presas Brutais: Única; N1 e N2 não são possíveis; N3 decapita alvo com 25 PDV ou menos; N4, 35 PDV; sinergia cura. */
    forma({
        ordinal: 6,
        itemKey: 'besta.6',
        name: 'Presas Brutais',
        nameJp: 'Roku no Kiba - Ranguigami',
        sheet: `${FILE}:L136-L156`,
        maneuver: UNICA,
        unresolved: [
            'L148: decapitar e finalizar o combate contra o inimigo com 25 PDV ou menos (N3), e 35 (N4): finalização e limite de PDV do alvo não têm campo.',
            'L152: o ataque deve atingir e o Mestre confirma o PDV do alvo: confirmação do Mestre sem campo.',
            'L154: Cura por Sinergia: ao finalizar, aliados de Respirações de sinergia recuperam FDV + CAR do praticante (tipado como recurso aliados-compativeis).',
            'L156: Respirações de Sinergia: Serpente, Lobo, Dragão e Raposa: lista de compatibilidade sem campo.',
        ],
        levels: [
            gap(1, 'L144'),
            gap(2, 'L146'),
            { n: 3, line: 'L148', pdr: 4 },
            { n: 4, line: 'L150', pdr: 5 },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L152;L154;L156`, 'texto', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                unresolved: [
                    `${l.line}: decapitação ao acertar (PDV do alvo até ${l.n === 3 ? 25 : 35}) e Cura por Sinergia (FDV + CAR aos aliados de sinergia, L154): ganho condicional à finalização e limite de PDV sem campo; texto transcrito, sem mecânica de executor.`,
                ],
            });
        }),
    }),
    /* 7ª Percepção Espacial: Ataque; custo fixo 5 PDR; detecção de Onis num raio de 2 km. Sem níveis na ficha. */
    forma({
        ordinal: 7,
        itemKey: 'besta.7',
        name: 'Percepção Espacial',
        nameJp: 'Shichi no Kiba - Kūkan Shikikaku',
        sheet: `${FILE}:L160-L176`,
        maneuver: ATAQUE,
        unresolved: [
            'L160-L176: a ficha não tem níveis: os quatro níveis têm o mesmo texto e o mesmo custo fixo de 5 PDR (L166).',
            'L172: áreas pouco povoadas detectam Onis automaticamente, sem teste de SAB ou INT: detecção não tem campo.',
            'L174: áreas muito povoadas exigem teste de SAB ou INT com +2: teste e bônus de detecção não têm campo.',
            'L176: a técnica revela posições, não habilidades: sem campo.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L166;L170;L172;L174;L176', 'texto', {
                cost: { pdr: 5 },
                unresolved: ['L172: detecção de Onis (áreas pouco e muito povoadas) não tem campo; texto transcrito, sem mecânica própria.'],
            })
        ),
    }),
    /* 8ª Investida Suína: Ataque; N1 não é possível; N2 +FDV no acerto; N3 Resistência; N4 VIT CD 8 + CAR + FOR do inimigo. */
    forma({
        ordinal: 8,
        itemKey: 'besta.8',
        name: 'Investida Suína',
        nameJp: 'Hachi no Kiba - Bakuretsu Mōshin',
        sheet: `${FILE}:L180-L200`,
        maneuver: ATAQUE,
        unresolved: [
            'L188: ignora as limitações usuais de distância da investida, conforme o cenário: alcance condicional sem campo.',
            'L190: o golpe é Ataque Padrão para efeitos de contato: sem campo de contato.',
            'L196: Resistência contra ataques do inimigo atingido até o início do próximo turno: tipo de defesa sem campo (não é RD tipada).',
            'L198: VIT contra CD 8 + CAR + FOR do inimigo atingido, remove Sangramento e Envenenamento de si em caso de sucesso: CD por atributo do alvo e remoção condicional não têm campo.',
            'L200: a Resistência do N3 vale só contra ataques do inimigo atingido: escopo sem campo.',
        ],
        levels: [
            gap(1, 'L192'),
            { n: 2, line: 'L194', pdr: 2, fdv: true },
            { n: 3, line: 'L196', pdr: 3, fdv: true },
            { n: 4, line: 'L198', pdr: 4, fdv: true },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L186;L188;L190;L200`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', attrs: l.fdv ? ['FDV'] : [] },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            });
        }),
    }),
    /* 9ª Flexibilidade da Fera, variação ofensiva: Ação Única; +1 em Acerto até o fim do turno; 1 PDR. Sem níveis na ficha. */
    forma({
        ordinal: 9,
        itemKey: 'besta.9.1',
        groupKey: 'besta.9',
        variantLabel: 'Variação Ofensiva',
        name: 'Flexibilidade da Fera',
        nameJp: 'Ku no Kiba - Shin Unerizaki',
        sheet: `${FILE}:L208-L216`,
        maneuver: UNICA,
        unresolved: [
            'L212-L216: a variação ofensiva não tem níveis na ficha: os quatro níveis têm o mesmo texto e o custo de 1 PDR (L216).',
            'L216: +1 em Acerto até o fim do turno: o bônus é tipado como buff de duração turno.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L216;L212;L214', 'utilidade', {
                cost: { pdr: 1 },
                buff: [buff('acerto', 1, { target: 'self', duration: 'turno', condition: 'até o final do turno (L216)' })],
            })
        ),
    }),
    /* 9ª Flexibilidade da Fera, variação defensiva: Reação; 2 PDR por Acerto Crítico anulado até o início do próximo turno. */
    forma({
        ordinal: 9,
        itemKey: 'besta.9.2',
        groupKey: 'besta.9',
        variantLabel: 'Variação Defensiva',
        name: 'Flexibilidade da Fera',
        nameJp: 'Ku no Kiba - Shin Unerizaki',
        sheet: `${FILE}:L218-L226`,
        maneuver: REACAO,
        unresolved: [
            'L218-L226: a variação defensiva não tem níveis na ficha: os quatro níveis têm o mesmo texto e o custo de 2 PDR por crítico anulado.',
            'L224: remove só o aumento de dano do crítico, sem anular o ataque: efeito parcial sem campo.',
            'L226: a ativação defensiva consome uma Reação: custo de ação sem campo.',
        ],
        levels: [1, 2, 3, 4].map((n) =>
            nivel(n, 'L222;L220;L224;L226', 'utilidade', {
                cost: { pdr: 2 },
                requires: [{ kind: 'ataque-recebido', value: 'Acerto Crítico recebido e anulado (L220); demais críticos fora do campo (L222)' }],
            })
        ),
    }),
    /* 10ª Presas Circulares: Especial; depois de Ataque Padrão, +1d6 a +4d6 Perfurante e +1 a +2 em Esquiva ou Bloqueio. */
    forma({
        ordinal: 10,
        itemKey: 'besta.10',
        name: 'Presas Circulares',
        nameJp: 'Jū no Kiba - Enten Senga',
        sheet: `${FILE}:L232-L250`,
        maneuver: ESPECIAL,
        unresolved: [
            'L238: a técnica é ativada após Ataque Padrão bem-sucedido e não concede outro ataque: pré-requisito e limite sem campo.',
            'L240: bônus defensivo de +1 em Esquiva ou Bloqueio, à escolha do praticante: escolha entre defesas tipada como Esquiva, com choice.',
            'L248: o dano adicional é sempre Perfurante, independentemente da arma (tipado como Perfurante).',
        ],
        levels: [
            { n: 1, line: 'L240', pdr: 2, dado: '1d6', defesa: 1 },
            { n: 2, line: 'L242', pdr: 2, dado: '2d6', defesa: 1 },
            { n: 3, line: 'L244', pdr: 3, dado: '3d6', defesa: 2 },
            { n: 4, line: 'L246', pdr: 3, dado: '4d6', defesa: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L238;L248;L250`, 'dano-proximo-ataque', {
                cost: { pdr: l.pdr },
                damage: [dmg(l.dado, { type: 'Perfurante', scope: 'proximo-ataque', when: 'acerto' })],
                buff: [
                    buff('esquiva', l.defesa, {
                        target: 'self',
                        duration: 'turno',
                        condition: 'até o início do próximo turno; ou Bloqueio no lugar, à escolha (L240)',
                    }),
                ],
                choice: ['Esquiva', 'Bloqueio'],
            })
        ),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
