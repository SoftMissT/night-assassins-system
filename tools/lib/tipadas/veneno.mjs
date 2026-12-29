/**
 * Respiração do Veneno, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Veneno.md (lote 5).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. As Doses de Contaminação são contador no inimigo (recurso da passiva Artista do Venefício, com o mesmo
 * nome em cada Forma que as aplica). O dado "por Dose" da 9ª Forma (1d8, 1d10, 2d8) usa `perUnit: { unit: 'dose' }`.
 * Tipos oficiais de DAMAGE_TYPES usados onde a fonte nomeia o tipo (Envenenamento, Ácido, Perfurante, Concussão).
 * A fonte está marcada como "proposta experimental, pendente de aprovação" (frontmatter, L15): este lote transcreve a
 * proposta e registra o aviso na passiva de regras gerais.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, patamar, perda, recurso, recursoPassiva, ganho, status, teste } from './base.mjs';

export const KEY = 'veneno';
export const FILE = 'Respiração do Veneno.md';
/** Nome do recurso de Doses: o mesmo na passiva, nos gastos e nos ganhos das Formas. */
const DOSES = 'Doses de Contaminação';
/** Linhas que não viram Item: frontmatter (1-23) e introdução com a estrutura das técnicas (25-35). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 35,
        kind: 'introducao',
        title: 'Frontmatter e introdução da Respiração do Veneno',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const UNICA = manobra('Única', 'one', ['única']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Reservatório Venefício',
        sheet: 'L37-L51',
        kind: 'regra',
        order: 1,
        src: 'L39;L41;L43;L45;L47;L49;L51',
        unresolved: [
            'L39: equipamento de três câmaras (Inoculação, Dispersão, Condensação) e concentrado fictício da Corporação; a Respiração transforma o concentrado, sem criar substância do nada.',
            'L47: o concentrado das Formas comuns está incluído no custo de PDR de cada técnica; não é segunda reserva de PDR, de cargas ou de Doses. Venenos externos e antídotos são itens próprios.',
            'L49: se todas as câmaras forem destruídas, não há novos efeitos de veneno material até um reservatório funcional; Doses e áreas existentes persistem (dependência sem campo).',
            'L51: nuvens, líquidos e espinhos interagem com o cenário e podem afetar aliados; o praticante ignora as próprias toxinas (Imunidade Alta), mas aliados não ganham imunidade.',
        ],
    }),
    passiva({
        name: 'Arsenal de Venenos - Fórmulas do Reservatório',
        sheet: 'L53-L107',
        kind: 'passiva',
        order: 2,
        src: 'L55;L57;L59;L63;L65;L67;L71;L73;L75;L77;L79;L81;L83;L85;L91;L93;L95;L97;L99;L103;L105;L107',
        unresolved: [
            'L63-L67: uma Fórmula Ativa por turno, escolhida no início do turno, sem custo de ação; só um Efeito de Fórmula por rodada; a mesma Fórmula renova a duração e não soma penalidades.',
            'L67: teste padrão de VIT (CD 10 + CAR) quando a Fórmula exigir resistência e não indicar outro; imunidade a Envenenamento ignora efeitos dependentes da toxina.',
            'L73 (Fulminante): +1d8 de Dano de Envenenamento (N1 e N2) ou +2d8 (N3 e N4) em acerto direto; tipo do dano indefinido.',
            'L75 (Debilitante): em falha de VIT, −2 em testes de FOR até o início do próximo turno do alvo.',
            'L77 (Hemorrágico): Sangramento de 1d6 (N1 e N2) ou 2d6 (N3 e N4) por 2 turnos após o próximo acerto direto.',
            'L79 (Neurotoxina Paralisante): em falha de VIT, −3 m de deslocamento; no N3 e N4, também impede Reação (sem Paralisia completa).',
            'L81 (Alucinógeno): em falha de VIT, −2 em Acerto e Percepção; no N3 e N4, Desorientado por 1 turno.',
            'L83 (Corrosivo): +1d6 (N1 e N2) ou +2d6 (N3 e N4) de Dano Ácido no primeiro acerto direto da rodada; reduz em 1 a RD do alvo.',
            'L85 (Miasma Ofuscante): exclusiva de áreas inaláveis; em falha de VIT, −2 no próximo Acerto baseado em visão.',
            'L91-L99 (Glicínia, cartuchos reais de inventário): Toxina de Glicínia (Regeneração −1d6 ou −2d6 por 2 turnos), Paralisante (Nível 2+, 5 Doses antes do golpe), Disruptora (Nível 3+, +2 PDK no próximo Kekkijutsu), Bomba de Glicínia e Dose Letal (não liberada).',
            'L103-L107: relação com as Formas (1ª a 10ª), especialização Usuário de Veneno (fontes separadas) e origem alquímica da fonte "Crônicas do Sol" (CDs e custos são propostas).',
        ],
    }),
    passiva({
        name: 'Artista do Venefício',
        sheet: 'L109-L163',
        kind: 'passiva',
        order: 3,
        src: 'L117;L119;L120;L121;L123;L127;L129;L130;L131;L132;L134;L138;L140;L141;L142;L143;L145;L149;L153;L157;L161;L163',
        resources: [
            recursoPassiva({
                name: DOSES,
                unit: 'Dose',
                cap: null,
                gains: [
                    ganho('acerto', 1, {
                        condition:
                            '1 Dose por ataque direto com a arma conectada que acerta e causa dano; Formas indicam Doses adicionais (L127)',
                    }),
                ],
                losses: [
                    perda(
                        'turno',
                        'as Doses expiram após 3 turnos do alvo sem novas aplicações (L134, L357)'
                    ),
                ],
                tiers: [
                    patamar(1, {
                        note: 'Toxina da Respiração: 1d6 + CAR + 1d4 por Dose no N1 (L140); 2d6 no N2; 2d8 no N3; 2d10 no N4 (L140-L143)',
                    }),
                ],
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L129-L132: máximo de Doses por inimigo conforme o Nível de Respiração do praticante (6, 8, 10 e 12): teto sem campo por nível no recurso.',
            'L138-L145: Toxina da Respiração é uma fonte recorrente por praticante em cada alvo; o dano é rolado uma vez no início do turno do alvo e não gera Doses.',
            'L119-L121 (Manipulação Venefícia): escolha no início do turno entre Inoculação Concentrada (+1 Dose), Arrasto Tóxico (move nuvem da 3ª ou 8ª Forma em até 3 m) e Condensação Afiada (+1d8 Perfurante no N1 e N2, +2d8 no N3 e N4).',
            'L123: Arrasto Tóxico não se aplica a nuvem da 10ª Forma; a manipulação não atravessa paredes.',
            'L149 (Presas Oportunistas): +1d8 de Dano de Envenenamento por cada 3 Doses que o alvo possuía antes do ataque, até 4d8, uma vez por turno.',
            'L153 (Intuição Maliciosa): crítico direto aplica +2 Doses e 1d8 + CAR de Dano de Envenenamento imediato, uma vez por ação.',
            'L157 (Imunidade Alta): 50% menos Dano de Envenenamento, 75% a partir do Nível 3; não sofre as próprias nuvens.',
            'L161 (Tratamento): remoção por VIT (CD 10 + CAR): sucesso remove até 4 Doses; falha remove 2.',
            'L163: Doses não são instâncias do Veneno do Usuário (especialização de Exterminador); o limite de três instâncias do Rank S continua.',
        ],
    }),
    passiva({
        name: 'Ninja Assassino',
        sheet: 'L195-L197',
        kind: 'passiva',
        order: 4,
        src: 'L197',
        unresolved: [
            'L197: uma vez por turno, após usar Ação de Movimento antes do ataque, recebe 1 PDR temporário até o fim do turno; não acumula consigo mesmo e desaparece se não for gasto (PDR temporário sem campo).',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Veneno',
        sheet: 'L345-L363',
        kind: 'regra',
        order: 5,
        src: 'L15;L347;L349;L351;L353;L355;L357;L359;L361;L363',
        effects: [
            {
                name: 'Proposta experimental',
                note: 'L15: status no frontmatter — proposta experimental, pendente de aprovação.',
            },
        ],
        unresolved: [
            'L15: Proposta experimental, pendente de aprovação (frontmatter).',
            'L347: CAR regula as toxinas; DEX influencia Formas móveis e de precisão; o Reservatório é obrigatório para novas manifestações tóxicas.',
            'L349: armas à distância têm o mesmo acesso às Formas; só a 5ª Forma fragmenta um disparo em cinco ataques; nenhuma Forma dá munição infinita.',
            'L351: ordem de efeitos: golpe, dano e crítico; depois Dose, Intuição Maliciosa e Presas Oportunistas (que consultam só as Doses anteriores ao golpe); o dano periódico acontece só no início do turno do alvo.',
            'L353: a Respiração e a classe usam fontes separadas do Veneno do Usuário; o Rank S mantém o máximo de três instâncias.',
            'L355: Imunidade a Envenenamento impede Doses e danos de veneno, não necessariamente Perfurante, Concussão ou Ácido.',
            'L359: Fórmulas Comuns sem custo extra; Fórmulas Especiais de Glicínia exigem cartucho real; nenhuma fórmula substitui a Toxina.',
            'L361: até duas áreas persistentes entre a 3ª, a 8ª e a 10ª Formas; uma criatura sofre no máximo um dano ambiental dessas áreas por rodada.',
            'L363: métodos de injeção, inalação e contato são inspiração conceitual da fonte "Crônicas do Sol" (não integram a Respiração).',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Nuvem Tóxica: Especial; 2 turnos; primeiro acerto direto recebe +2d6 a +4d8 de dano de Envenenamento; 2 a 4 PDR. */
    forma({
        ordinal: 1,
        itemKey: 'veneno.1',
        catalogId: 'veneno_02',
        name: 'Nuvem Tóxica',
        nameJp: 'Ichi no Kata - Yudokuna Kumo',
        sheet: `${FILE}:L165-L178`,
        maneuver: ESPECIAL,
        levels: [
            ['L173', 2, '2d6', []],
            ['L174', 2, '3d6', ['CAR']],
            ['L175', 3, '3d8', ['CAR']],
            ['L176', 4, '4d8', ['CAR', 'DEX']],
        ].map(([line, pdr, die, attrs], i) =>
            nivel(i + 1, `${line};L171;L178`, 'dano-proximo-ataque', {
                cost: {
                    pdr,
                },
                damage: [
                    dmg(die, {
                        type: 'Envenenamento',
                        attrs,
                        scope: 'proximo-ataque',
                        when: 'acerto',
                    }),
                ],
                unresolved:
                    i === 0
                        ? [
                              'L173: "+2d6 + metade de CAR, arredondada para cima" (metade de atributo sem campo no dano).',
                          ]
                        : i === 2
                          ? [
                                'L175: "+ metade de DEX, arredondada para cima" (metade de atributo sem campo no dano; só CAR está tipado).',
                            ]
                          : [],
            })
        ),
        unresolved: [
            'L171: a névoa dura 2 turnos, incluindo a ativação; o primeiro ataque direto bem-sucedido de cada ação recebe o dano adicional (duração em turnos do usuário sem campo).',
            'L178: o efeito ocorre uma vez por ação, mesmo com vários disparos ou cortes; aplica as Doses normais do acerto e não concede ataques adicionais.',
        ],
    }),
    /* 2ª Espinhos Entrelaçados: Única; acerto com Restrição de Movimentos; 3d8 a 7d8 + DEX Perfurante; 2 a 3 Doses; 3 a 5 PDR. */
    forma({
        ordinal: 2,
        itemKey: 'veneno.2',
        catalogId: 'veneno_03',
        name: 'Espinhos Entrelaçados',
        nameJp: 'Ni no Kata - Karamiatta Toge',
        sheet: `${FILE}:L180-L193`,
        maneuver: UNICA,
        levels: [
            ['L188', 3, '3d8', []],
            ['L189', 3, '4d8', []],
            ['L190', 4, '5d8', ['−2 no primeiro teste para escapar (L190)']],
            ['L191', 5, '7d8', ['−2 em Esquiva contra o próximo ataque enquanto preso (L191)']],
        ].map(([line, pdr, die, extras], i) =>
            nivel(i + 1, `${line};L184;L186;L193`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'esquiva',
                },
                damage: [
                    dmg(die, {
                        type: 'Perfurante',
                        attrs: ['DEX'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                apply: [
                    status('restricao', {
                        duration: {
                            turns: 2,
                            until: '',
                        },
                        condition: 'acerto',
                    }),
                ],
                resource: [
                    recurso(DOSES, {
                        target: 'inimigo',
                        gain: i < 2 ? 2 : 3,
                        when: 'acerto',
                    }),
                ],
                unresolved: [
                    `${line}: Doses de Contaminação por acerto (${i < 2 ? 2 : 3} no total, no recurso acima)${extras.length ? `; ${extras[0]}` : ''}.`,
                ],
            })
        ),
        unresolved: [
            'L186: o teste de Acerto é normal, contra Esquiva, sem Bloqueio; com arma à distância, um disparo se fragmenta e consome uma munição (regra de Defesa sem campo).',
            'L193: para escapar, o alvo gasta a Ação de Movimento e testa FOR (CD 12 + DEX do praticante); a restrição termina no máximo ao fim do segundo turno do alvo.',
        ],
    }),
    /* 3ª Bomba de Gás: Ataque (+2 de bônus; crítico com 18 a 20 natural); 4d8 a 8d10 + DEX de Concussão; nuvem de 1,5 m; 2 a 5 PDR. */
    forma({
        ordinal: 3,
        itemKey: 'veneno.3',
        catalogId: 'veneno_04',
        name: 'Bomba de Gás',
        nameJp: 'San no Kata - Gasuponpu',
        sheet: `${FILE}:L199-L223`,
        maneuver: ATAQUE,
        levels: [
            ['L207', 2, '4d8'],
            ['L208', 3, '5d8'],
            ['L209', 4, '6d10'],
            ['L210', 5, '8d10'],
        ].map(([line, pdr, die], i) =>
            nivel(i + 1, `${line};L203;L205`, 'ataque', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'acerto',
                    vs: 'defesa',
                    bonus: 2,
                    critMin: 18,
                },
                damage: [
                    dmg(die, {
                        type: 'Concussão',
                        attrs: ['DEX'],
                        scope: 'alvo',
                        when: 'acerto',
                    }),
                ],
                resource: [
                    recurso(DOSES, {
                        target: 'inimigo',
                        gain: 2,
                        when: 'acerto',
                    }),
                ],
                unresolved: [
                    'Doses: 2 Doses no total ao criar a nuvem (L205), no recurso acima; a nuvem em si não tem campo.',
                ],
            })
        ),
        unresolved: [
            'L205: rolagem normal de Acerto com +2 de bônus contra um inimigo no alcance; cria nuvem tóxica de 1,5 m de raio no ponto atingido; a Defesa é a padrão (a ficha não diz outra).',
            'L212: a nuvem dura até o início do próximo turno do praticante, obscurece a visão e causa 1d6 de Envenenamento (2d6 no Nível 4) ao entrar ou iniciar o turno nela, uma vez por rodada; sem Doses; o praticante é protegido pela Imunidade Alta.',
            'L216-L223: Crítico Especial com 18, 19 ou 20 natural que acerta (critMin 18 acima): dobra o dano e rola 1d4 (1: metade do deslocamento; 2: Cegueira Parcial; 3: sem recuperar PDV; 4: VIT CD 10 + CAR ou Paralisado). Aliado de Flores, Insetos ou Serpente faz Furtividade com Vantagem (L223).',
        ],
    }),
    /* 4ª Infecção: Especial; próximo ataque direto infecta por 4 turnos com 4 + CAR a 10 + CAR de Envenenamento e 2d6 a 4d6 extras por turno; 4 a 5 PDR. */
    forma({
        ordinal: 4,
        itemKey: 'veneno.4',
        catalogId: 'veneno_05',
        name: 'Infecção',
        nameJp: 'Shi no Kata - Densen',
        sheet: `${FILE}:L225-L238`,
        maneuver: ESPECIAL,
        levels: [
            ['L233', 4, null, 0],
            ['L234', 4, '2d6', 2],
            ['L235', 5, '3d6', 3],
            ['L236', 5, '4d6', 4],
        ].map(([line, pdr, die, nivelExtra], i) =>
            nivel(i + 1, `${line};L231;L238`, 'status-no-alvo', {
                cost: {
                    pdr,
                },
                attack: {
                    roll: 'nenhum',
                    vs: 'nenhum',
                },
                apply: [
                    status('envenenado', {
                        dice: die ?? '',
                        flat: 4,
                        amountAttrs: ['CAR'],
                        perTurn: true,
                        duration: {
                            turns: 4,
                            until: '',
                        },
                        condition: 'acerto',
                        recover:
                            'VIT (CD 12 + CAR) ao fim de cada turno, depois do dano: sucesso encerra a Infecção (L238)',
                    }),
                ],
                unresolved: [
                    `${line}: o dano sobe a cada turno (4 + CAR, 6 + CAR, 8 + CAR, 10 + CAR); o campo de valor fixo guarda só o primeiro turno (4)${nivelExtra ? `; a partir do N${i + 1} soma +${nivelExtra}d6 por turno (campo de dado por turno no status)` : ''}.`,
                ],
            })
        ),
        unresolved: [
            'L231: a infecção se manifesta no próximo ataque direto bem-sucedido até o fim do turno seguinte, e causa dano por 4 turnos do alvo sem nova ação ou PDR.',
            'L238: uma nova aplicação renova o efeito e não cria uma segunda Infecção; a tentativa de encerrar com VIT (CD 12 + CAR) fica em recover do status.',
        ],
    }),
    /* 5ª Estocada Venenosa: Completa; cinco estocadas, uma Dose por acerto; 1d8 a 1d12 + DEX Perfurante; N1 não é possível; 4 a 6 PDR. */
    forma({
        ordinal: 5,
        itemKey: 'veneno.5',
        catalogId: 'veneno_06',
        name: 'Estocada Venenosa',
        nameJp: 'Go no Kata - Poizunsurasuto',
        sheet: `${FILE}:L240-L253`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L248'),
            ...[
                ['L249', 4, '1d8'],
                ['L250', 5, '1d10'],
                ['L251', 6, '1d12'],
            ].map(([line, pdr, die], i) =>
                nivel(i + 2, `${line};L244;L246;L253`, 'ataque-multiplo', {
                    cost: {
                        pdr,
                    },
                    attack: {
                        roll: 'acerto',
                        vs: 'defesa',
                        count: 5,
                        perAttackRoll: true,
                    },
                    damage: [
                        dmg(die, {
                            type: 'Perfurante',
                            attrs: ['DEX'],
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                    ],
                    resource: [
                        recurso(DOSES, {
                            target: 'inimigo',
                            gain: 1,
                            when: 'acerto',
                        }),
                    ],
                    apply:
                        i === 2
                            ? [
                                  status('desorientado', {
                                      duration: {
                                          turns: 1,
                                          until: '',
                                      },
                                      condition: 'falha-no-teste',
                                      test: teste(
                                          'VIT',
                                          {
                                              base: 10,
                                              attrs: ['CAR'],
                                          },
                                          {
                                              onSuccess: 'nada',
                                              onFail: 'status',
                                              once: 'nenhum',
                                              who: 'alvo',
                                          }
                                      ),
                                  }),
                              ]
                            : [],
                    unresolved:
                        i === 2
                            ? [
                                  'L251: a Desorientação só vale se pelo menos três golpes causarem dano (condição por contagem de acertos sem campo).',
                              ]
                            : [],
                })
            ),
        ],
        unresolved: [
            'L246: cinco estocadas, cada uma com rolagem de Acerto contra a Defesa; à distância, um projétil se divide em cinco agulhas com uma munição; cada acerto que causa dano aplica 1 Dose, até cinco (gain 1 por acerto no recurso).',
            'L253: os dados substituem o dano normal da arma (não se somam a cada golpe); o bônus de Presas Oportunistas acontece só uma vez na Forma.',
        ],
    }),
    /* 6ª Arte Corrosiva: Ataque (Esquiva, sem Bloqueio); 4d10 a 7d10 + CAR de Ácido; Corroído, Cegueira Parcial; N1 não é possível; 4 a 6 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'veneno.6',
        catalogId: 'veneno_07',
        name: 'Arte Corrosiva',
        nameJp: 'Roku no Kata - Fushoku-sei Ato',
        sheet: `${FILE}:L255-L268`,
        maneuver: ATAQUE,
        levels: [
            gap(1, 'L263'),
            ...[
                ['L264', 4, '4d10', '1d6', 2, 2],
                ['L265', 5, '5d10', '2d6', 3, 2],
                ['L266', 6, '7d10', '3d6', 4, 3],
            ].map(([line, pdr, die, corroido, cegueira, doses], i) =>
                nivel(i + 2, `${line};L261`, 'ataque', {
                    cost: {
                        pdr,
                    },
                    attack: {
                        roll: 'acerto',
                        vs: 'esquiva',
                    },
                    damage: [
                        dmg(die, {
                            type: 'Ácido',
                            attrs: ['CAR'],
                            scope: 'alvo',
                            when: 'acerto',
                        }),
                    ],
                    apply: [
                        status('corroido', {
                            dice: corroido,
                            perTurn: true,
                            duration: {
                                turns: 2,
                                until: '',
                            },
                            condition: 'acerto',
                        }),
                        status('cegueira_parcial', {
                            duration: {
                                turns: cegueira,
                                until: '',
                            },
                            condition: 'acerto',
                        }),
                    ],
                    resource: [
                        recurso(DOSES, {
                            target: 'inimigo',
                            gain: doses,
                            when: 'acerto',
                        }),
                    ],
                    unresolved: [
                        `${line}: ${i === 0 ? '' : 'dano adicional imediato igual à soma dos valores médios por turno dos venenos ativos sobre o alvo antes do golpe (arredondado para cima), sem campo; '}Doses no recurso acima${i === 2 ? ' (3 no N4); após o golpe, pode ficar Furtivo se a nuvem interromper a linha de visão' : ''}.`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L261: lâmina ou projétil de ácido que perfura defesas; cada acerto de Ácido reduz em 1 uma RD ativa do alvo (redução de RD sem campo).',
            'L268: o dano extra por venenos é calculado uma vez por uso (sem consumir venenos, não multiplicado por crítico); Corroído dura dois turnos e é por turno; reaplicar acrescenta +1d6 ao dano recorrente até 6d6 e renova a duração (acúmulo de dado sem campo).',
        ],
    }),
    /* 7ª Presas do Sofrimento: Completa; exige ataque no turno anterior; Esquiva CD 13 + DEX; 6d10 a 12d12 + CAR; Infecção Profunda; 6 a 8 PDR. */
    forma({
        ordinal: 7,
        itemKey: 'veneno.7',
        catalogId: 'veneno_08',
        name: 'Presas do Sofrimento',
        nameJp: 'Shichi no Kata - Kurushimi no Kiba',
        sheet: `${FILE}:L270-L289`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L280'),
            ...[
                ['L281', 6, '6d10', '3d8'],
                ['L282', 7, '8d10', '6d6'],
                ['L283', 8, '12d12', '8d8'],
            ].map(([line, pdr, die, infeccao], i) =>
                nivel(i + 2, `${line};L274;L276;L278`, 'ataque', {
                    cost: {
                        pdr,
                    },
                    requires: [
                        {
                            kind: 'forma-anterior',
                            value: 'ataque direto ou técnica ofensiva no inimigo no turno anterior (L276)',
                        },
                    ],
                    attack: {
                        roll: 'nenhum',
                    },
                    damage: [
                        dmg(die, {
                            type: 'Perfurante',
                            attrs: ['CAR'],
                            scope: 'alvo',
                            when: 'falha-no-teste',
                        }),
                    ],
                    apply: [
                        status('envenenado', {
                            dice: infeccao,
                            perTurn: true,
                            amountAttrs: ['CAR'],
                            duration: {
                                turns: 3,
                                until: '',
                            },
                            condition: 'falha-no-teste',
                        }),
                    ],
                    test: teste(
                        'ESQUIVA',
                        {
                            base: 13,
                            attrs: ['DEX'],
                        },
                        {
                            onSuccess: 'evita',
                            onFail: 'dano-e-status',
                            once: 'nenhum',
                            who: 'alvo',
                        }
                    ),
                    resource: [
                        recurso(DOSES, {
                            target: 'inimigo',
                            gain: 3,
                            when: 'falha-no-teste',
                        }),
                    ],
                    unresolved: [
                        `${line}: Infecção Profunda substitui a Infecção comum da 4ª Forma deste praticante (L285, L278); as 3 Doses estão no recurso acima.`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L278: o alvo faz Esquiva (CD 13 + DEX do usuário); em falha, recebe o dano direto, 3 Doses e Infecção Profunda por 3 turnos; em sucesso evita todos os efeitos.',
            'L285: se o alvo tinha 6 ou mais Doses antes da execução, recebe +1d10 Perfurante por cada 2 Doses, até +6d10 no Nível 4; dados por Dose sem campo (exceção de dados por unidade).',
            'L287-L289 (Bônus Pós-Uso): deslocamento dobrado por 3 turnos; uma vez por rodada, Reação e 2 PDR para testar 1d20 + DEX + CAR contra um Kekkijutsu de Ação de Ataque que tenha Acerto e seja direcionado ao praticante.',
        ],
    }),
    /* 8ª Cortina da Serpente: Especial; cortina de veneno de 4,5 a 12 m por 2 turnos; 1d6 a 4d6 de Envenenamento por exposição; N3 e N4 com VIT CD 10 + CAR; 3 a 6 PDR. */
    forma({
        ordinal: 8,
        itemKey: 'veneno.8',
        catalogId: '',
        name: 'Cortina da Serpente',
        nameJp: 'Hachi no Kata - Dokuhebi no Tobari',
        sheet: `${FILE}:L292-L307`,
        maneuver: ESPECIAL,
        levels: [
            ['L302', 3, 4.5, '1d6', false],
            ['L303', 4, 6, '2d6', false],
            ['L304', 5, 9, '3d6', true],
            ['L305', 6, 12, '4d6', true],
        ].map(([line, pdr, comprimento, die, comTeste], i) =>
            nivel(i + 1, `${line};L298;L300;L307`, 'ataque-area', {
                cost: {
                    pdr,
                },
                area: {
                    shape: 'linha',
                    radius: null,
                    length: comprimento,
                    maxTargets: null,
                    includesAllies: true,
                    turns: 2,
                },
                damage: [
                    dmg(die, {
                        type: 'Envenenamento',
                        scope: 'area',
                        when: 'inicio-do-turno',
                    }),
                ],
                test: comTeste
                    ? teste(
                          'VIT',
                          {
                              base: 10,
                              attrs: ['CAR'],
                          },
                          {
                              onSuccess: 'nada',
                              onFail: 'nada',
                              once: 'nenhum',
                              who: 'alvo',
                          }
                      )
                    : null,
                buff: comTeste
                    ? [
                          buff('deslocamento', -1.5, {
                              target: 'alvo',
                              duration: 'turno',
                              when: 'falha-no-teste',
                              condition: 'perde 1,5 m de deslocamento no próximo turno (L304-L305)',
                          }),
                      ]
                    : [],
                unresolved: [
                    `${line}: exposição ao entrar ou iniciar o turno na cortina, uma vez por rodada${i === 3 ? '; pode criar um corredor livre de veneno de 1,5 m de largura' : ''}.`,
                ],
            })
        ),
        unresolved: [
            'L298: 1,5 m de largura e cerca de 2,5 m de altura; dura 2 turnos do usuário (contando o da criação); pode seguir em linha reta ou em curva simples sem atravessar paredes.',
            'L300: quem entra ou inicia o turno na cortina sofre o dano, uma vez por rodada; a cortina não aplica Doses; ataques que atravessam sofrem −2 em Acerto quando dependem de visão, sem Cobertura Total.',
            'L307: aliados que atravessam fora de um corredor seguro são atingidos; vento intenso pode encerrá-la; até duas áreas persistentes (3ª, 8ª e 10ª) ao mesmo tempo.',
        ],
    }),
    /* 9ª Ruptura Hemotóxica: Única; consome até 2 a 8 Doses; 2d10 a 4d10 + CAR de Envenenamento; metade no acerto de VIT; Desorientado (N3 e N4); 3 a 8 PDR. */
    forma({
        ordinal: 9,
        itemKey: 'veneno.9',
        catalogId: '',
        name: 'Ruptura Hemotóxica',
        nameJp: 'Ku no Kata - Ketsudoku Hairetsu',
        sheet: `${FILE}:L309-L322`,
        maneuver: UNICA,
        levels: [
            ['L317', 3, '2d10', '1d8', 2],
            ['L318', 4, '3d10', '1d8', 4],
            ['L319', 6, '4d10', '1d10', 6],
            ['L320', 8, '4d10', '2d8', 8],
        ].map(([line, pdr, die, doseDie, doses], i) =>
            nivel(i + 1, `${line};L313;L315;L322`, 'ataque', {
                cost: {
                    pdr,
                },
                damage: [
                    dmg(die, {
                        type: 'Envenenamento',
                        attrs: ['CAR'],
                        scope: 'alvo',
                        when: 'sempre',
                    }),
                    dmg(doseDie, {
                        type: 'Envenenamento',
                        scope: 'alvo',
                        when: 'sempre',
                        perUnit: {
                            unit: 'dose',
                            attr: '',
                            min: 0,
                            max: doses,
                        },
                    }),
                ],
                test: teste(
                    'VIT',
                    {
                        base: 10,
                        attrs: ['CAR'],
                    },
                    {
                        onSuccess: 'metade',
                        onFail: i < 2 ? 'dano' : 'dano-e-status',
                        once: 'nenhum',
                        who: 'alvo',
                    }
                ),
                resource: [
                    recurso(DOSES, {
                        target: 'inimigo',
                        spend: doses,
                        when: 'uso',
                        condition: `consome até ${doses} Doses antes do dano (L317-L320)`,
                    }),
                ],
                apply:
                    i >= 2
                        ? [
                              status('desorientado', {
                                  duration: {
                                      turns: 1,
                                      until: '',
                                  },
                                  condition: 'falha-no-teste',
                              }),
                          ]
                        : [],
                unresolved:
                    i === 3
                        ? [
                              `${line}: com 6 ou mais Doses consumidas, reduz em 50% a cura e a regeneração do alvo até o início do próximo turno dele (sem campo de redução de cura).`,
                          ]
                        : [],
            })
        ),
        unresolved: [
            'L315: só é possível ativar se o alvo tiver pelo menos 2 Doses; alvo a até 12 m e visível; em sucesso no VIT (CD 10 + CAR), recebe metade do dano; as Doses escolhidas são consumidas do mesmo jeito.',
            'L322: a redução de cura não se soma a Corta-Cura (vale a maior); Doses não consumidas continuam causando dano periódico; não pode ser ativada contra alvo imune à Toxina da Respiração.',
        ],
    }),
    /* 10ª Domínio da Morte Venenosa: Completa; uma vez por combate; área de 4,5 a 6 m; 6d10 a 9d10 + CAR; 2 a 3 Doses; exposição de 2d8 a 3d8; 8 a 10 PDR. */
    forma({
        ordinal: 10,
        itemKey: 'veneno.10',
        catalogId: '',
        name: 'Domínio da Morte Venenosa',
        nameJp: 'Jū no Kata - Dokudoku no Ryōiki',
        sheet: `${FILE}:L324-L343`,
        maneuver: COMPLETA,
        levels: [
            gap(1, 'L334'),
            gap(2, 'L335'),
            ...[
                ['L336', 8, 4.5, 2, '6d10', '2d8', 2],
                ['L337', 10, 6, 3, '9d10', '3d8', 3],
            ].map(([line, pdr, raio, turnos, die, exposicao, doses], i) =>
                nivel(i + 3, `${line};L328;L330;L332;L339;L341`, 'ataque-area', {
                    cost: {
                        pdr,
                    },
                    area: {
                        shape: 'circulo',
                        radius: raio,
                        length: null,
                        maxTargets: null,
                        includesAllies: true,
                        turns: turnos,
                    },
                    damage: [
                        dmg(die, {
                            type: 'Envenenamento',
                            attrs: ['CAR'],
                            scope: 'area',
                            when: 'sempre',
                        }),
                        dmg(exposicao, {
                            type: 'Envenenamento',
                            scope: 'area',
                            when: 'inicio-do-turno',
                        }),
                    ],
                    test: teste(
                        'VIT',
                        {
                            base: 12,
                            attrs: ['CAR'],
                        },
                        {
                            onSuccess: 'metade',
                            onFail: 'dano',
                            once: 'por-execucao',
                            who: 'alvo',
                        }
                    ),
                    resource: [
                        recurso(DOSES, {
                            target: 'inimigo',
                            gain: doses,
                            when: 'falha-no-teste',
                        }),
                    ],
                    limits: {
                        perCombat: 1,
                    },
                    unresolved: [
                        `${line}: em falha, ${doses} Doses por alvo (no recurso acima); exposição de ${exposicao} uma vez por rodada, ao entrar ou iniciar o turno na área.`,
                    ],
                })
            ),
        ],
        unresolved: [
            'L330: uma vez por combate (limite tipado no nível).',
            'L332: libera as três câmaras e cria zona de névoa, gotas e espinhos; não atravessa Cobertura Total; o efeito inicial é resolvido por VIT (CD 12 + CAR).',
            'L339: a exposição ocorre quando a criatura entra ou inicia o turno na área; não gera Doses extras; não ocorre só porque a área foi criada sob o alvo.',
            'L341: até dois corredores de 1,5 m livres da nuvem, que não protegem quem sai deles e não impedem o uso por inimigos; o usuário ignora as próprias toxinas (Imunidade Alta).',
            'L343: não altera a especialização Veneno do Usuário, não remove imunidade a Envenenamento e não impede automaticamente um Oni de usar Kekkijutsu.',
        ],
    }),
];
/* ------------------------------------------------------------------ combinações (sem combinações na ficha) */
export const COMBOS = Object.freeze([]);
