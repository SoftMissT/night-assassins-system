/**
 * Respiração do Dragão, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Dragão.md (lote 3).
 *
 * Política de níveis (decisão deste lote, para o operador revisar): "mantém" e "mantém os efeitos anteriores" são explícitos
 * e copiam o nível anterior. "O bônus aumenta para…" substitui o valor anterior. O que o nível não repete e a ficha não manda
 * retirar é herdado, tipado e marcado em pendência com a linha.
 *
 * Dano "por Marca" e "por cada 2 Marcas" é dano por unidade: a unidade Marca não está em PER_UNITS. Não entra como dado
 * fixo; fica em pendência. O teste exclui esse padrão da comparação de dados. Marcas do Dragão é o recurso especial (passiva).
 *
 * `src` cita a linha do próprio nível e as linhas de regra dele. Nunca cita linha de dados ou de PDR de outro nível.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, perda, recurso, recursoPassiva, ganho, status, teste } from './base.mjs';

export const KEY = 'dragao';
export const FILE = 'Respiração do Dragão.md';

/** Linhas que não viram Item: front matter, introdução e identidade (títulos da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 29,
        kind: 'introducao',
        title: 'Introdução da Respiração do Dragão',
    },
    {
        from: 480,
        to: 492,
        kind: 'referencia',
        title: 'Identidade da Respiração do Dragão',
    },
]);

/** CD 10 + FDV do praticante (L58, L218, L355). */
const CD_10_FDV = { base: 10, attrs: ['FDV'], levelHalf: false };
/** CD 12 fixa (L93, L187). */
const CD_12 = { base: 12, attrs: [], levelHalf: false };

const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const PASSIVA_E_ESPECIAL = manobra('Passiva e Especial', 'and', ['passiva', 'especial']);

/** Nome do recurso especial (Marcas do Dragão), usado pelas Formas 1, 9. */
const MARCAS = 'Marcas do Dragão';

/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Marca do Dragão',
        sheet: `${FILE}:L38-L44`,
        kind: 'passiva',
        order: 1,
        src: 'L40;L42;L44;L72;L74;L76;L78;L80',
        resources: [
            recursoPassiva({
                name: MARCAS,
                unit: 'Marca',
                cap: 6,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            'um por acerto em Ataque Padrão ou técnica ofensiva da Respiração; uma por ação ofensiva, mesmo com vários ataques (L40, L42, L446)',
                    }),
                ],
                losses: [
                    perda('uso', 'consumidas pela ativação da 1ª Forma; as restantes permanecem no alvo (L62)'),
                    perda('combate', 'fim do combate ou alvo derrotado (L76)'),
                ],
                spends: [],
                tiers: [],
                recover: null,
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L44: até 6 Marcas em um único inimigo; para marcar outro alvo, abandona as anteriores: troca de alvo sem campo.',
            'L72-L78: as Marcas não causam dano por si, não se transferem entre inimigos e não geram Acerto Crítico na ativação: regras sem campo.',
            'L42: "uma Marca por ação ofensiva" não tem campo de ação ofensiva: o ganho usa o gatilho de acerto.',
        ],
    }),
    passiva({
        name: 'Aura de Smaug',
        sheet: `${FILE}:L105-L111`,
        kind: 'estado',
        order: 2,
        src: 'L107;L109;L111',
        states: [{ name: 'Aura de Smaug', effects: [] }],
        unresolved: [
            'L107: a aura fica ativa até o fim do próximo turno do praticante, mesmo se o teste de DEX falhar: duração sem campo.',
            'L109: a primeira rolagem de Acerto de Ataque Padrão com a Nichirin considera 19 ou 20 naturais como Acerto Crítico: margem de crítico por rolagem sem campo (critMin vale por Forma).',
            'L111: o ampliação de margem termina após essa rolagem: sem campo.',
        ],
    }),
    passiva({
        name: 'Ilusão de Voo',
        sheet: `${FILE}:L113-L127`,
        kind: 'estado',
        order: 3,
        src: 'L115;L117;L121;L123;L125;L127',
        states: [{ name: 'Ilusão de Voo', effects: [] }],
        unresolved: [
            'L115: movimento aéreo de curta duração com até 3 m do Deslocamento disponível: movimento de estado sem campo.',
            'L117: permanece até o fim do próximo turno, se o teste inicial passou: duração sem campo.',
            'L121: não é voo verdadeiro: regra sem campo.',
            'L123: os bônus de Acerto e Defesa não se acumulam com novas ativações: regra sem campo.',
            'L127: pode ser requisito da 8ª Forma (Estado Ativo): kind estado-ativo.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Dragão',
        sheet: `${FILE}:L442-L476`,
        kind: 'regra',
        order: 4,
        src: 'L444;L446;L450;L452;L454;L456;L472;L476',
        unresolved: [
            'L450: bônus de Acerto da própria Respiração não passam de +2 por rolagem, salvo exceção expressa: teto sem campo.',
            'L452: bônus de Bloqueio não passam de +3 por rolagem: teto sem campo.',
            'L454: Fortalecimento de Draco não aumenta FOR nem ultrapassa limites: regra sem campo.',
            'L456: Regeneração de Tiamat não recupera Dano de Ferida e não acumula: regra sem campo.',
            'L460 e L462: Perfurante (golpes) e Concussão (explosão das Marcas) são os tipos das Formas, sem regra extra.',
            'L476: Respirações com Sinergia (Besta, Sonhos, Lua) conforme o livro: lista não tem campo.',
        ],
    }),
];

/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª A Gula de Falcor: Passiva e Especial; consome 3 a 6 Marcas (dano por Marca não tipado); VIT CD 10 + FDV, metade. */
    forma({
        ordinal: 1,
        itemKey: 'dragao.1',
        name: 'A Gula de Falcor',
        nameJp: 'Ichi no Kata - Farukōru no Ōkui',
        sheet: `${FILE}:L30-L80`,
        maneuver: PASSIVA_E_ESPECIAL,
        unresolved: [
            'L50-L56: "consome até N Marcas" do alvo: o executor gasta só recursos do próprio usuário (gasto de recurso do alvo não é executado), e spend é fixo: spend fica 0 e o consumo vai para pendência de integração.',
            'L56: se consumir pelo menos 4 Marcas, acrescenta FDV ao dano total: condição de quantidade sem campo (sem o FDV tipado, para não somar sem a condição).',
            'L58: o alvo deve estar a até 9 m: alcance tipado em range.',
            'L66: consumir pelo menos 3 Marcas de uma vez concede +3 m de Deslocamento até o fim do turno: condição de quantidade sem campo; tipado como buff.',
        ],
        levels: [
            { n: 1, line: 'L50', pdr: 2, die: '1d4', max: 3 },
            { n: 2, line: 'L52', pdr: 3, die: '1d4', max: 4 },
            { n: 3, line: 'L54', pdr: 4, die: '1d6', max: 5 },
            { n: 4, line: 'L56', pdr: 5, die: '1d6', max: 6 },
        ].map((l) =>
            nivel(l.n, `${l.line};L58;L60;L62;L66`, 'recurso', {
                cost: { pdr: l.pdr },
                range: { m: 9, target: 'inimigo' },
                damage: [
                    dmg(l.die, {
                        type: 'Concussão',
                        scope: 'alvo',
                        when: 'sempre',
                        perUnit: { unit: 'marca', attr: '', min: 1, max: l.max },
                    }),
                ],
                resource: [
                    recurso(MARCAS, {
                        target: 'inimigo',
                        spend: 0,
                        when: 'uso',
                        condition: `consome até ${l.max} Marcas do alvo (máximo; L${l.line.slice(1)}); gasto do alvo não é executado (pendência)`,
                    }),
                ],
                test: teste('VIT', CD_10_FDV, { who: 'alvo', onSuccess: 'metade', onFail: 'nada' }),
                buff: [
                    buff('deslocamento', 3, {
                        target: 'self',
                        duration: 'turno',
                        condition: 'ao consumir pelo menos 3 Marcas de uma vez (L66)',
                    }),
                ],
            })
        ),
    }),
    /* 2ª A Avareza de Smaug: Única; teste de DEX CD 12 para a Ilusão de Voo; +1 a +2 em Acerto; +1 Esquiva ou Bloqueio. */
    forma({
        ordinal: 2,
        itemKey: 'dragao.2',
        name: 'A Avareza de Smaug',
        nameJp: 'Ni no Kata - Sumaugu no Yoku',
        sheet: `${FILE}:L85-L127`,
        maneuver: UNICA,
        unresolved: [
            'L95: o sucesso concede o estado Ilusão de Voo (passiva própria, sem status): aplicação do estado não tem campo em apply.',
            'L103: no N4, +1 em Bloqueio pode substituir o bônus de Esquiva, à escolha: escolha entre bônus sem campo (tipado como Esquiva).',
            'L109: 19 ou 20 naturais na primeira rolagem de Acerto da Aura: margem de crítico por rolagem sem campo.',
        ],
        levels: [
            { n: 1, line: 'L97', pdr: 2, acerto: 1, esquiva: 0 },
            { n: 2, line: 'L99', pdr: 3, acerto: 1, esquiva: 1 },
            { n: 3, line: 'L101', pdr: 3, acerto: 2, esquiva: 1 },
            { n: 4, line: 'L103', pdr: 4, acerto: 2, esquiva: 1 },
        ].map((l) =>
            nivel(l.n, `${l.line};L93;L95;L107;L115;L117`, 'utilidade', {
                cost: { pdr: l.pdr },
                test: teste('DEX', CD_12, { who: 'self', onSuccess: 'nada', onFail: 'nada' }),
                buff: [
                    buff('acerto', l.acerto, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'substitui',
                        condition: 'durante a Ilusão de Voo',
                    }),
                    ...(l.esquiva > 0
                        ? [
                              buff('esquiva', l.esquiva, {
                                  target: 'self',
                                  duration: 'turno',
                                  condition: 'durante a Ilusão de Voo',
                              }),
                          ]
                        : []),
                ],
            })
        ),
    }),
    /* 3ª A Luxúria de Draco: Única; +1 a +3 em FOR; +1 a +4 de dano no primeiro corpo a corpo do turno; 2 turnos. */
    forma({
        ordinal: 3,
        itemKey: 'dragao.3',
        name: 'A Luxúria de Draco',
        nameJp: 'San no Kata - Dorakozurasuto',
        sheet: `${FILE}:L132-L160`,
        maneuver: UNICA,
        unresolved: [
            'L154: o bônus de dano vale uma vez por turno e não se multiplica pelo número de ataques: limite por turno sem campo.',
            'L160: o fortalecimento não passa dos limites normais de atributos: regra sem campo.',
        ],
        levels: [
            { n: 1, line: 'L140', pdr: 2, forca: 1, dano: 1, substitui: false },
            { n: 2, line: 'L142', pdr: 3, forca: 2, dano: 2, substitui: true },
            { n: 3, line: 'L144', pdr: 4, forca: 3, dano: 3, substitui: true },
            { n: 4, line: 'L146', pdr: 5, forca: 3, dano: 4, substitui: true },
        ].map((l) =>
            nivel(l.n, `${l.line};L148;L150;L154;L156;L158`, 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('FOR', l.forca, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: l.substitui ? 'substitui' : 'soma',
                        condition: 'testes de FOR (L140, L142, L144, L146)',
                    }),
                    buff('dano-arma', l.dano, {
                        target: 'self',
                        duration: 'turno',
                        turns: 2,
                        stacking: l.substitui ? 'substitui' : 'soma',
                        condition: 'primeiro ataque corpo a corpo bem-sucedido de cada turno (L140)',
                    }),
                ],
            })
        ),
    }),
    /* 4ª A Ira de Tiamat: Ataque; golpe normal; se acertar, Regeneração de 1d4 a 1d6 + PDV por turno por 2 turnos; 4 a 5 PDR. */
    forma({
        ordinal: 4,
        itemKey: 'dragao.4',
        name: 'A Ira de Tiamat',
        nameJp: 'Shi no Kata - Tiamato no Ikari',
        sheet: `${FILE}:L165-L203`,
        maneuver: ATAQUE,
        unresolved: [
            'L177: "ao final de cada um dos próximos 2 turnos": duração de recuperação por turno sem campo.',
            'L183: VIT no máximo +3 na recuperação do N4: teto por atributo sem campo (attrs sem teto).',
            'L187-L191: o Impulso de Tiamat dá Ilusão de Voo a quem passa no DEX CD 12, sem bônus de Acerto ou Defesa: estado sem campo em apply.',
            'L201: não recupera Dano de Ferida: regra sem campo.',
            'L197: limite de uma ativação de Regeneração de Tiamat por combate: é limite da Regeneração, não da Forma; sem campo (removido do nível).',
        ],
        levels: [
            { n: 1, line: 'L177', pdr: 4, dado: '1d4', mais: 0, attrs: [] },
            { n: 2, line: 'L179', pdr: 4, dado: '1d4', mais: 1, attrs: [] },
            { n: 3, line: 'L181', pdr: 5, dado: '1d6', mais: 1, attrs: [] },
            { n: 4, line: 'L183', pdr: 5, dado: '1d6', mais: 0, attrs: ['VIT'] },
        ].map((l) =>
            nivel(l.n, `${l.line};L173;L175;L187;L189;L191;L195;L197;L199;L201;L203`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                damage: [dmg('', { type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
                test: teste('DEX', CD_12, { who: 'self', onSuccess: 'nada', onFail: 'nada' }),
                resource: [
                    recurso('PDV', {
                        target: 'self',
                        dice: l.dado,
                        attrs: l.attrs,
                        gain: l.mais,
                        when: 'acerto',
                        condition: 'Regeneração de Tiamat: se o ataque acertar; uma ativação por combate (L195, L197)',
                    }),
                ],
            })
        ),
    }),
    /* 5ª A Preguiça de Mushu: Especial; alvo a até 9 m faz DEX CD 10 + FDV; Desequilibrado ou Desorientado; PDR perdido no N3 e N4. */
    forma({
        ordinal: 5,
        itemKey: 'dragao.5',
        name: 'A Preguiça de Mushu',
        nameJp: 'Go no Kata - Mushū no Namakemono',
        sheet: `${FILE}:L208-L244`,
        maneuver: ESPECIAL,
        unresolved: [
            'L242: cada inimigo sofre o efeito com sucesso uma única vez por combate: limite por alvo e combate sem campo.',
            'L244: ativações repetidas não acumulam penalidades nem perda de PDR: regra sem campo.',
            'L236: a técnica não causa dano direto e não aplica Exaustão automaticamente: regras sem campo.',
        ],
        levels: [
            { n: 1, line: 'L222', pdr: 3, status: 'desequilibrado', perda: 0 },
            { n: 2, line: 'L224', pdr: 4, status: 'desorientado', perda: 0 },
            { n: 3, line: 'L226', pdr: 5, status: 'desorientado', perda: 1 },
            { n: 4, line: 'L228', pdr: 6, status: 'desorientado', perda: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L216;L218;L230;L232;L236;L238;L240;L242`, 'status-no-alvo', {
                cost: { pdr: l.pdr },
                range: { m: 9, target: 'inimigo' },
                test: teste('DEX', CD_10_FDV, { who: 'alvo', onSuccess: 'evita', onFail: 'status' }),
                apply: [
                    l.status === 'desequilibrado'
                        ? status('desequilibrado', { condition: 'falha-no-teste' })
                        : status('desorientado', { condition: 'falha-no-teste', duration: { turns: 1, until: '' } }),
                ],
                resource: l.perda
                    ? [
                          recurso('PDR', {
                              target: 'inimigo',
                              spend: l.perda,
                              when: 'falha-no-teste',
                              condition: `alvo perde ${l.perda === 1 ? '1 PDR' : 'até 2 PDR'}, caso possua; não reduz abaixo de zero (L${l.line.slice(1)})`,
                          }),
                      ]
                    : [],
            })
        ),
    }),
    /* 6ª A Inveja de Rhaegal: Reação; alvo a até 6 m que errou; Acerto; 1d4 a 4d4 + FDV Fogo; +1 a +2 em Acerto no N3 e N4. */
    forma({
        ordinal: 6,
        itemKey: 'dragao.6',
        name: 'A Inveja de Rhaegal',
        nameJp: 'Roku no Kata - Raigaru no Netamochi',
        sheet: `${FILE}:L249-L279`,
        maneuver: REACAO,
        unresolved: [
            'L271: a Reação deve ser declarada depois do erro do inimigo: gatilho de reação sem campo.',
            'L279: uma utilização por rodada, respeitando a Reação disponível: limite tipado em limits.perRound.',
            'L277: Dano de Fogo não aplica Sangramento nem Em Chamas automaticamente: regra sem campo.',
        ],
        levels: [
            { n: 1, line: 'L261', pdr: 3, die: '1d4', acerto: 0 },
            { n: 2, line: 'L263', pdr: 3, die: '2d4', acerto: 0 },
            { n: 3, line: 'L265', pdr: 4, die: '3d4', acerto: 1 },
            { n: 4, line: 'L267', pdr: 5, die: '4d4', acerto: 2 },
        ].map((l) =>
            nivel(l.n, `${l.line};L259;L271;L273;L275;L277;L279`, 'reacao-contra-ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                range: { m: 6, target: 'inimigo' },
                damage: [dmg(l.die, { type: 'Fogo', attrs: ['FDV'], scope: 'alvo', when: 'acerto' })],
                buff: l.acerto > 0 ? [buff('acerto', l.acerto, { target: 'self', duration: 'ataque', condition: 'ataque desta Forma' })] : [],
                limits: { perRound: 1 },
            })
        ),
    }),
    /* 7ª A Vaidade de Drogon: Única; N1 não é possível; +2 e +3 em Bloqueio; N4 reduz 3 do primeiro ataque físico. */
    forma({
        ordinal: 7,
        itemKey: 'dragao.7',
        name: 'A Vaidade de Drogon',
        nameJp: 'Shichi no Kata - Dorogon no Kyoei Kokoro',
        sheet: `${FILE}:L284-L316`,
        maneuver: UNICA,
        unresolved: [
            'L300: duração até o fim do próximo turno do praticante: duração sem campo.',
            'L304: a redução de dano do N4 ocorre após Acerto e Defesa, uma vez por ativação: ordem e limite sem campo.',
            'L306: a redução vale só contra dano físico que permita redução; não vale contra Dano Verdadeiro, Dano de Ferida ou efeitos que ignorem RD (L314): exceções sem campo.',
            'L310: o bônus de Bloqueio não acumula com novas ativações: limite sem campo.',
            'L312: não permite Bloquear ataques que normalmente impedem a Defesa: regra sem campo.',
            'L316: não concede imunidade a ataques: sem campo.',
        ],
        levels: [
            gap(1, 'L292'),
            { n: 2, line: 'L294', pdr: 4, bloq: 2, rd: 0 },
            { n: 3, line: 'L296', pdr: 5, bloq: 3, rd: 0 },
            { n: 4, line: 'L298', pdr: 6, bloq: 3, rd: 3 },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L300;L304;L306;L310;L312;L314;L316`, 'utilidade', {
                cost: { pdr: l.pdr },
                buff: [
                    buff('bloqueio', l.bloq, {
                        target: 'self',
                        duration: 'turno',
                        stacking: 'substitui',
                        condition: 'enquanto a técnica estiver ativa',
                    }),
                    ...(l.rd > 0
                        ? [
                              buff('rd', l.rd, {
                                  target: 'self',
                                  duration: 'proximo-ataque',
                                  condition: 'primeiro ataque físico que o atingir, com dano que permita redução (L298, L306)',
                              }),
                          ]
                        : []),
                ],
            });
        }),
    }),
    /* 8ª O Brilho do Último Dia: Completa; requisito Nível 3 e Ilusão de Voo ativa; dois momentos com rolagem própria. */
    forma({
        ordinal: 8,
        itemKey: 'dragao.8',
        name: 'O Brilho do Último Dia',
        nameJp: 'Hachi no Kata - Saigo no Hi no Kagayaki',
        sheet: `${FILE}:L321-L375`,
        maneuver: COMPLETA,
        unresolved: [
            'L343: o tipo do golpe inicial é Cortante ou Perfurante à escolha do praticante: tipo "indefinido" até a escolha, com choice.',
            'L355: o VIT do segundo momento só vale se o segundo ataque acertar: condição de acerto do segundo momento sem campo no teste.',
            'L367: a técnica consome o estado Ilusão de Voo após a execução: consumo de estado sem campo.',
            'L369: não concede novos turnos ou ações: regra sem campo.',
            'L371: Sangramentos da própria Respiração não acumulam dados: regra sem campo.',
        ],
        levels: [
            gap(1, 'L335'),
            gap(2, 'L337'),
            { n: 3, line: 'L343', pdr: 8, golpe: '5d8', segundo: '2d6', sang: '1d4', turnos: 2, tipo: 'indefinido' },
            { n: 4, line: 'L345', pdr: 10, golpe: '7d8', segundo: '3d6', sang: '1d6', turnos: 2, tipo: 'indefinido' },
        ].map((l) => {
            if (l.gap) return l;
            const segundoLinha = l.n === 3 ? 'L355' : 'L357';
            return nivel(l.n, `${l.line};L347;${segundoLinha};L375`, 'ataque-multiplo', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto', count: 2, perAttackRoll: true },
                requires: [
                    { kind: 'nivel-respiracao', value: '3' },
                    { kind: 'estado-ativo', value: 'Ilusão de Voo (L327)' },
                ],
                damage: [
                    dmg(l.golpe, { type: l.tipo, scope: 'alvo', when: 'primeiro-golpe' }),
                    dmg(l.segundo, { type: 'Perfurante', scope: 'alvo', when: 'demais-golpes' }),
                ],
                test: teste('VIT', CD_10_FDV, { who: 'alvo', onSuccess: 'nada', onFail: 'status' }),
                apply: [status('sangramento', { dice: l.sang, duration: { turns: l.turnos, until: '' }, condition: 'falha-no-teste' })],
                limits: { perCombat: 1 },
                choice: ['Cortante (L343)', 'Perfurante (L343)'],
                unresolved: [],
            });
        }),
    }),
    /* 9ª A Dança Final dos Dragões: Completa; requisitos: 3 Marcas, dano ou Bloqueio no combate, Nível 3; 4d8 a 6d8 + FOR Cortante. */
    forma({
        ordinal: 9,
        itemKey: 'dragao.9',
        name: 'A Dança Final dos Dragões',
        nameJp: 'Ku no Kata - Ryūbu no Owari',
        sheet: `${FILE}:L380-L437`,
        maneuver: COMPLETA,
        unresolved: [
            'L409-L411: +1d8 para cada 2 Marcas consumidas (até +2d8 no N3 e +3d8 no N4): tipado com perUnit "marca" e teto em dados (2/3); degrau de 2 Marcas por dado sem campo dedicado.',
            'L415: +1 em Acerto se o alvo estiver Desequilibrado: condição tipada como buff com a condição escrita.',
            'L421: todas as Marcas do alvo são consumidas ao declarar: gasto do alvo não é executado pelo executor (só gasta recursos do próprio usuário); pendência de integração.',
            'L423: se errar, Marcas e PDR gastos não são recuperados: regra sem campo.',
            'L427-L435: não ignora Resistências nem Imunidades; não causa Dano Verdadeiro; não multiplica dano recebido; não concede ataques: regras sem campo.',
            'L429: a RD ignorada é limitada aos valores indicados: ignorar parte da RD não tem campo no dano.',
        ],
        levels: [
            gap(1, 'L405'),
            gap(2, 'L407'),
            { n: 3, line: 'L409', pdr: 9, golpe: '4d8', maxBonus: 2, ignora: 2 },
            { n: 4, line: 'L411', pdr: 11, golpe: '6d8', maxBonus: 3, ignora: 3 },
        ].map((l) => {
            if (l.gap) return l;
            return nivel(l.n, `${l.line};L396;L398;L400;L415;L421;L423;L425;L429`, 'ataque', {
                cost: { pdr: l.pdr },
                attack: { roll: 'acerto' },
                requires: [
                    { kind: 'recurso-minimo', value: `${MARCAS}: 3 no alvo (L396)` },
                    { kind: 'ataque-recebido', value: 'dano sofrido ou Bloqueio bem-sucedido no combate (L398)' },
                    { kind: 'nivel-respiracao', value: '3' },
                ],
                damage: [
                    dmg(l.golpe, { type: 'Cortante', attrs: ['FOR'], scope: 'alvo', when: 'acerto' }),
                    dmg('1d8', {
                        type: 'Cortante',
                        scope: 'alvo',
                        when: 'acerto',
                        perUnit: { unit: 'marca', attr: '', min: 1, max: l.maxBonus },
                    }),
                ],
                buff: [buff('acerto', 1, { target: 'self', duration: 'ataque', condition: 'se o alvo estiver Desequilibrado no momento da execução (L415)' })],
                resource: [recurso(MARCAS, { target: 'inimigo', when: 'uso', condition: 'todas as Marcas do alvo são consumidas ao declarar (L421); gasto do alvo não é executado (pendência)' })],
                limits: { perCombat: 1 },
            });
        }),
    }),
];

/** Sem combinações de Formas na ficha: lista vazia, mas exportada (buildTyped exige). */
export const COMBOS = Object.freeze([]);
