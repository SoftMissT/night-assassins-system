/**
 * Respiração da Raposa, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração da Raposa.md.
 * Véus (recurso de 0 a 9, ganho máximo de 2 por rodada) ficam na passiva; a Nona Cauda é estado e a Finalização é
 * técnica (passiva), com o dano em unresolved. Modalidades (3ª, 7ª e 8ª) são Itens próprios com o mesmo groupKey.
 * Status próprios (Véus, Nona Cauda) não estão em statuses.mjs: não entram em `apply`.
 */
import { buff, dmg, extra, forma, ganho, gap, manobra, nivel, passiva, patamar, recurso, recursoPassiva, status, teste } from './base.mjs';
export const KEY = 'raposa';
export const FILE = 'Respiração da Raposa.md';
/** Linhas que não viram Item: frontmatter/introdução, regras gerais da respiração e a identidade. */
export const LORE = Object.freeze([
    { from: 1, to: 26, kind: 'frontmatter', title: 'Frontmatter e introdução da Respiração da Raposa' },
    { from: 541, to: 565, kind: 'regras-gerais', title: 'Regras Gerais da Respiração da Raposa' },
    { from: 567, to: 577, kind: 'notas', title: 'Identidade da Respiração da Raposa' },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const REACAO = manobra('Reação', 'one', ['reação']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const MOVIMENTO = manobra('Movimento', 'one', ['movimento']);
const PASSIVA_UNICA = manobra('Passiva & Única', 'and', ['passiva', 'única']);
const nivelReq = (n, linha) => ({ kind: 'nivel-respiracao', value: `Nível ${n} de Respiração (${linha})` });
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Olhos Escarlates',
        sheet: `${FILE}:L28-L45`,
        kind: 'passiva',
        order: 1,
        src: 'L32;L36;L38;L40;L43;L45',
        effects: [
            { name: 'Percepção visual', note: '+2 em testes de SAB ou INT de Percepção visual (L36)' },
            { name: 'Surpresa', note: 'não pode ser surpreendido por ataques físicos (L40)' },
        ],
        states: [
            {
                name: 'Sensibilidade à Luz',
                effects: [buff('acerto', -1, { target: 'self', duration: 'combate', condition: 'Ataques Padrão e Técnicas de Ataque (L45)' })],
            },
        ],
        unresolved: ['L38: +1 no PDR Máximo desde o Nível 1: bônus de máximo de PDR sem campo.'],
    }),
    passiva({
        name: 'Véus da Raposa',
        sheet: `${FILE}:L49-L106`,
        kind: 'passiva',
        order: 2,
        src: 'L53;L57;L59;L65;L67;L69;L71;L73;L76;L78;L80',
        resources: [
            recursoPassiva({
                name: 'Véus',
                unit: 'Véu',
                cap: 9,
                gains: [
                    ganho('esquiva', 2, { condition: 'Esquiva perfeita que evita completamente um ataque (L65)' }),
                    ganho('uso', 1, { condition: 'aplicar Distraído ou Desorientado a um inimigo (L67)' }),
                    ganho('bloqueio', 1, { condition: 'Reação defensiva com sucesso (L69)' }),
                    ganho('dano-sofrido', 1, { condition: 'impedir efetivamente que um aliado receba dano (L71)' }),
                    ganho('uso', 1, { condition: 'recuperar PDV de um aliado por meio de uma Forma (L73)' }),
                ],
                tiers: [
                    patamar(1, { buff: [buff('esquiva', 1, { target: 'self', duration: 'combate', stacking: 'soma', condition: '+1 em Esquiva por Véu, máximo +3 (L88)' })] }),
                    patamar(4, {
                        buff: [
                            buff('esquiva', 3, { target: 'self', duration: 'combate', stacking: 'substitui', condition: 'Caudas Enganadoras: mantém +3 em Esquiva (L92)' }),
                            buff('acerto', 1, { target: 'self', duration: 'combate', stacking: 'soma', condition: '+1 em Acerto por Véu acima de 3, máximo +3 (L92)' }),
                        ],
                        note: 'uma vez por rodada, o inimigo que errar pode ficar Distraído até o início do próximo turno dele (L94)',
                    }),
                    patamar(7, {
                        buff: [buff('vantagem-acerto', 1, { target: 'self', duration: 'turno', condition: 'primeiro Ataque Padrão ou Técnica de Ataque de cada turno (L100)' })],
                        note: 'Caudas Ilusórias: Desorientado aplicado pelo praticante dura 2 turnos (L102)',
                    }),
                    patamar(9, { note: 'Nona Cauda: no Nível 4, pode consumir os 9 Véus para ativar o estado (L106)' }),
                ],
                clearsAt: 'combate',
            }),
        ],
        unresolved: [
            'L76: até 2 Véus por rodada: limite por rodada sem campo no recurso.',
            'L78: a mesma ocorrência não concede Véus por vários requisitos; a Esquiva perfeita concede 2: regra de exclusividade sem campo.',
            'L80: Véus desaparecem ao fim do combate: tipado em clearsAt.',
        ],
    }),
    passiva({
        name: 'Nona Cauda',
        sheet: `${FILE}:L108-L133`,
        kind: 'estado',
        order: 3,
        src: 'L114;L116;L118;L120;L122;L124;L129;L131;L133',
        effects: [
            { name: 'Requisito', note: 'Nível 4 de Respiração e 9 Véus acumulados; consome todos os Véus (L114, L129)' },
            { name: 'Finalização', note: 'enquanto ativo, pode executar A Última Mentira é a Verdade (L126)' },
        ],
        states: [
            {
                name: 'Nona Cauda',
                effects: [buff('vantagem-acerto', 1, { target: 'self', duration: 'turno', turnsAttr: 'FDV', condition: 'Ataques Padrão e Técnicas de Ataque do praticante (L124); duração de FDV turnos (L118)' })],
            },
        ],
        unresolved: [
            'L118: duração de FDV turnos, máximo de 3: duração por atributo com teto sem campo.',
            'L122: ataques contra o praticante recebem Desvantagem: efeito sobre o atacante sem campo.',
            'L129: uma ativação por combate; não recebe novos Véus durante a duração (L131): limites sem campo.',
            'L133: se sofrer dano de fonte que impeça Esquiva, o estado termina: condição sem campo.',
        ],
    }),
    passiva({
        name: 'Finalização Especial - A Última Mentira é a Verdade',
        sheet: `${FILE}:L135-L151`,
        kind: 'tecnica',
        order: 4,
        src: 'L139;L141;L145;L147;L149;L151',
        effects: [
            { name: 'Ataque com Vantagem', note: 'Nível 4, 6 PDR: Vantagem no Acerto; se acertar, valor máximo dos dados da arma mais 6d10 Cortante e FDV (L145)' },
            { name: 'Restrição de Reações', note: 'alvo Distraído ou Desorientado não usa Reações defensivas contra a finalização; demais Defesas seguem as regras (L147)' },
            { name: 'Encerramento', note: 'o estado Nona Cauda termina e o praticante recebe 1 Ponto de Exaustão (L149)' },
        ],
        unresolved: [
            'L141: requisito de Nona Cauda ativa: sem campo de requisito de estado.',
            'L145: 6d10 Cortante e FDV e o máximo dos dados da arma: dano da finalização não transcrito como campo de dano em passiva.',
            'L151: a finalização pertence à passiva Nona Cauda e não substitui a 9ª Forma oficial: observação sem campo.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª Cauda da Primavera: Ataque; Exaustão em até 2 a 3 inimigos por 3 turnos (desaparece em 3 turnos). */
    forma({
        ordinal: 1,
        itemKey: 'raposa.1',
        name: 'Cauda da Primavera',
        nameJp: 'Ichi no Kata - Tobimushi',
        sheet: `${FILE}:L155-L177`,
        maneuver: ATAQUE,
        unresolved: [
            'L173: Manifestação Gumiho: consome 1 Véu para aplicar Distraído a um dos alvos atingidos: custo em Véus sem campo.',
            'L177: Exaustão aplicada por esta Forma desaparece após 3 turnos (exceção à regra geral): tipado em duration.',
        ],
        levels: [
            [1, 'L163', 1, 1, 2, 'Exaustão 1 em até 2 inimigos (L163).'],
            [2, 'L165', 2, 1, 2, 'Exaustão 1 em até 2 inimigos e remove 1 Exaustão dos aliados alcançados (L165).'],
            [3, 'L167', 3, 2, 2, 'Exaustão 2 em até 2 inimigos; remove 1 Exaustão dos aliados e encerra Sangramento e Envenenamento deles (L167).'],
            [4, 'L169', 4, 2, 3, 'Exaustão 2 em até 3 inimigos; remove 2 Exaustão dos aliados e encerra Sangramento e Envenenamento deles (L169).'],
        ].map(([n, line, pdr, exaust, alvos, nota]) =>
            nivel(n, `${line};L161;L171;L177`, 'status-no-alvo', {
                cost: { pdr },
                area: { shape: 'cone', radius: null, length: null, maxTargets: alvos, includesAllies: true, turns: null },
                apply: [status('exaustao', { flat: exaust, duration: { turns: 3, until: '' }, condition: 'sempre', stacking: 'soma' })],
                unresolved: [`${line}: ${nota} Remoção nos aliados sem campo de alvo; cone sem dimensões na ficha.`],
            })
        ),
    }),
    /* 2ª Cauda Solar: Especial; recupera PDV do praticante e de 1 a 2 aliados (dentro ou fora de combate). */
    forma({
        ordinal: 2,
        itemKey: 'raposa.2',
        name: 'Cauda Solar',
        nameJp: 'Ni no Kata - Sōrātēru',
        sheet: `${FILE}:L181-L207`,
        maneuver: ESPECIAL,
        unresolved: [
            'L189: a técnica pode ser usada dentro ou fora de combate: sem campo de contexto.',
            'L199: Manifestação Kitsune (1 Véu, 1,5 m sem Ataque de Oportunidade ao aliado curado): custo em Véus sem campo.',
            'L207: a recuperação não ultrapassa o PDV Máximo nem restaura perdas por Dano de Ferida: limite sem campo.',
        ],
        levels: [
            [1, 'L191', 2, '1d4', 0, 1],
            [2, 'L193', 2, '1d4', 2, 1],
            [3, 'L195', 3, '1d4', 2, 1, ['FDV']],
            [4, 'L197', 3, '1d4', 2, 2, ['FDV']],
        ].map(([n, line, pdr, dado, bonus, alvos, attrs = []]) =>
            nivel(n, `${line};L187;L189;L207`, 'recurso', {
                cost: { pdr },
                resource: [
                    recurso('PDV', { target: 'self', dice: dado, attrs, gain: bonus, when: 'uso' }),
                    recurso('PDV', { target: 'aliado', dice: dado, attrs, gain: bonus, when: 'uso' }),
                ],
                unresolved: [`${line}: recupera ${dado}${attrs.length ? ' + FDV' : ''}${bonus ? ' + ' + bonus : ''} de PDV do praticante e de até ${alvos} aliado(s) (${line}): quantidade de aliados sem campo.`],
            })
        ),
    }),
    /* 3ª Cauda do Outono: Reação; duas modalidades (Devorar o Kekkijutsu e Cauda que Varre o Rastro); Nível 2 de Respiração. */
    forma({
        ordinal: 3,
        itemKey: 'raposa.3.1',
        groupKey: 'raposa.3',
        variantLabel: 'Modalidade 1 - Devorar o Kekkijutsu',
        name: 'Cauda do Outono',
        nameJp: 'San no Kata - Aki no Shippo',
        sheet: `${FILE}:L211-L237`,
        maneuver: REACAO,
        unresolved: ['L235: Proteção Pessoal: pode usar em si mesmo pagando +1 PDR: custo extra sem campo.', 'L237: não funciona contra Kekkijutsus de múltiplos alvos ou de área: restrição sem campo.'],
        levels: [
            gap(1, 'L227'),
            ...[
                [2, 'L229', 3],
                [3, 'L231', 3],
                [4, 'L233', 3],
            ].map(([n, line, pdr]) =>
                nivel(n, `${line};L223;L225;L237`, 'texto', {
                    cost: { pdr },
                    requires: [nivelReq(2, 'L217')],
                    unresolved: [`${line}: anula um Kekkijutsu de alvo único direcionado ao aliado protegido: efeito de anulação de Kekkijutsu sem campo.`],
                })
            ),
        ],
    }),
    forma({
        ordinal: 3,
        itemKey: 'raposa.3.2',
        groupKey: 'raposa.3',
        variantLabel: 'Modalidade 2 - Cauda que Varre o Rastro',
        name: 'Cauda do Outono',
        nameJp: 'San no Kata - Aki no Shippo',
        sheet: `${FILE}:L239-L257`,
        maneuver: REACAO,
        unresolved: [
            'L251: protege o praticante ou um aliado a até 3 m: escolha de alvo sem campo.',
            'L253: se a Esquiva for bem-sucedida, consome 1 Véu para deslocar o protegido 1,5 m sem Ataque de Oportunidade: custo e deslocamento sem campo.',
            'L255: a imagem residual pode deixar o agressor Distraído até o início do próximo turno dele: efeito sem campo.',
            'L257: as modalidades são alternativas e consomem uma única Reação: restrição sem campo.',
        ],
        levels: [
            gap(1, 'L243'),
            ...[
                [2, 'L245', 3, 2],
                [3, 'L247', 3, 3],
                [4, 'L249', 3, 4],
            ].map(([n, line, pdr, val]) =>
                nivel(n, `${line};L241;L255;L257`, 'utilidade', {
                    cost: { pdr },
                    requires: [nivelReq(2, 'L217')],
                    buff: [buff('esquiva', val, { target: 'self', duration: 'reacao', condition: `+${val} em uma rolagem de Esquiva contra ataque físico (${line})` })],
                })
            ),
        ],
    }),
    /* 4ª Cauda Lunar: Passiva & Única; +2 a +6 em PDV e PDR Máximos de um aliado protegido. */
    forma({
        ordinal: 4,
        itemKey: 'raposa.4',
        name: 'Cauda Lunar',
        nameJp: 'Shi no Kata - Tsuki no O',
        sheet: `${FILE}:L261-L293`,
        maneuver: PASSIVA_UNICA,
        unresolved: [
            'L281: Manifestação Gumiho (1 Véu por rodada): −2 no Acerto do ataque contra o aliado protegido, sem consumir Reação: custo em Véus sem campo.',
            'L289: somente um aliado protegido por vez; L291: transferir exige Ação Única e pagar de novo o custo do nível: regras sem campo.',
            'L293: os bônus ampliam os máximos de PDV e PDR, sem recuperar pontos perdidos: bônus de máximo sem campo.',
        ],
        levels: [
            [1, 'L271', 2, '+2'],
            [2, 'L273', 3, '+3'],
            [3, 'L275', 4, '+5'],
            [4, 'L277', 5, '+6; o aliado também se torna elegível para a 9ª Forma'],
        ].map(([n, line, pdr, nota]) =>
            nivel(n, `${line};L269;L287`, 'texto', {
                cost: { pdr },
                unresolved: [`${line}: ${nota} em PDV e PDR Máximos do aliado protegido: bônus de máximo sem campo.`],
            })
        ),
    }),
    /* 5ª Cauda do Inverno: Completa; anula o próximo ataque físico contra o praticante ou o aliado; +2 ou Vantagem no Acerto. */
    forma({
        ordinal: 5,
        itemKey: 'raposa.5',
        name: 'Cauda do Inverno',
        nameJp: 'Go no Kata - Fuyu no Shippo',
        sheet: `${FILE}:L297-L327`,
        maneuver: COMPLETA,
        unresolved: [
            'L317: Manifestação Gumiho (2 Véus): imagem residual deixa o agressor Distraído: custo em Véus sem campo.',
            'L325: o escudo é compartilhado: quando um ataque é anulado, a proteção acaba para os dois: sem campo.',
            'L327: não anula Kekkijutsus, mesmo os de ataque físico ou à distância: restrição sem campo.',
        ],
        levels: [
            [1, 'L307', 3, null, 0],
            [2, 'L309', 3, 'acerto', 2],
            [3, 'L311', 4, 'vantagem-acerto', 1],
            [4, 'L313', 4, 'vantagem-acerto', 1],
        ].map(([n, line, pdr, stat, val]) =>
            nivel(n, `${line};L305;L315;L323`, 'utilidade', {
                cost: { pdr },
                buff: [
                    buff('anulacao-ataque', 1, { target: 'aliado', duration: 'proximo-ataque', condition: 'próximo ataque físico que atingir o praticante ou o aliado protegido (L307)' }),
                    ...(stat ? [buff(stat, val, { target: 'aliado', duration: 'proximo-ataque', condition: 'um dos dois, no próximo Ataque Padrão ou Técnica de Ataque' })] : []),
                ],
                unresolved: n === 4 ? [`${line}: o aliado protegido também se torna elegível para a 9ª Forma: sem campo.`] : [],
            })
        ),
    }),
    /* 6ª Cauda da Sacerdotisa: Movimento; +1 uso adicional da Respiração da Recuperação por combate; custo fixo de 1 PDR. */
    forma({
        ordinal: 6,
        itemKey: 'raposa.6',
        name: 'Cauda da Sacerdotisa',
        nameJp: 'Roku no Kata - Miko no Shippo',
        sheet: `${FILE}:L331-L361`,
        maneuver: MOVIMENTO,
        unresolved: [
            'L337: requisito de ter usado a Respiração da Recuperação no combate atual: sem campo de requisito de Respiração.',
            'L353: limite por combate igual à metade da FDV, arredondada para cima: limite por atributo sem campo.',
            'L355: a Forma consome a Ação de Movimento e não substitui os requisitos da Recuperação: observação sem campo.',
            'L361: o uso adicional bem-sucedido concede 1 Véu: ganho sem campo.',
        ],
        levels: [
            gap(1, 'L343'),
            ...[
                [2, 'L345'],
                [3, 'L347'],
                [4, 'L349'],
            ].map(([n, line]) =>
                nivel(n, `${line};L339;L353;L361`, 'texto', {
                    cost: { pdr: 1 },
                    requires: [nivelReq(2, 'L337')],
                    unresolved: [`${line}: concede uma utilização adicional da Respiração da Recuperação (+1 por combate): limite de utilizações sem campo.`],
                })
            ),
        ],
    }),
    /* 7ª Cauda do Profeta: Ataque; duas modalidades (Fúria das Sete Caudas e Raposa de Nove Sombras). */
    forma({
        ordinal: 7,
        itemKey: 'raposa.7.1',
        groupKey: 'raposa.7',
        variantLabel: 'Modalidade 1 - Fúria das Sete Caudas',
        name: 'Cauda do Profeta',
        nameJp: 'Shichi no Kata - Yogen-sha no Shippo',
        sheet: `${FILE}:L365-L401`,
        maneuver: ATAQUE,
        unresolved: [
            'L371: duração de 3 turnos, uma rolagem de Acerto por turno, com FDV somado: duração por turnos sem campo.',
            'L381: dano por turno sem tipo na ficha (fica como indefinido); o dano repete a cada turno da duração.',
            'L393: se o inimigo usar Bloqueio, o praticante recebe Vantagem no Acerto: condição sem campo.',
            'L397: risco aos aliados corpo a corpo, resolvido pelo Mestre: sem campo.',
            'L399: consumir 2 Véus na ativação para impedir o ataque aos aliados: custo em Véus sem campo.',
            'L401: custo pós-uso de 1 Ponto de Exaustão ao encerrar: sem campo.',
        ],
        levels: [
            gap(1, 'L379'),
            nivel(2, 'L381;L373;L387;L389;L391;L395', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', attrs: ['FDV'] },
                damage: [dmg('6d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [status('restricao', { condition: 'acerto', duration: { turns: 1, until: '' } })],
            }),
            nivel(3, 'L383;L373;L387;L389;L391;L395', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', attrs: ['FDV'] },
                damage: [dmg('9d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [status('restricao', { condition: 'acerto', duration: { turns: 1, until: '' } })],
            }),
            nivel(4, 'L385;L373;L387;L389;L391;L395', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', attrs: ['FDV'] },
                damage: [dmg('12d10', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [status('restricao', { condition: 'acerto', duration: { turns: 1, until: '' } })],
            }),
        ],
    }),
    forma({
        ordinal: 7,
        itemKey: 'raposa.7.2',
        groupKey: 'raposa.7',
        variantLabel: 'Modalidade 2 - Raposa de Nove Sombras',
        name: 'Cauda do Profeta',
        nameJp: 'Shichi no Kata - Yogen-sha no Shippo',
        sheet: `${FILE}:L403-L427`,
        maneuver: manobra('Completa', 'one', ['completa']),
        unresolved: [
            'L411: consome 3 Véus para criar duas imagens: custo em Véus tipado como extra de recurso.',
            'L417: as imagens não causam dano e confundem a identificação; desaparecem ao fim da duração: efeito de ilusão sem campo.',
            'L419: inimigo que tentar atacar faz teste de INT contra CD 10 + INT; falha: ataca uma imagem; uma vez por turno do inimigo: teste de defesa sem campo de execução.',
        ],
        levels: [
            gap(1, 'L413'),
            gap(2, 'L414'),
            nivel(3, 'L415;L409;L411;L427', 'texto', {
                cost: { pdr: 6, extras: [extra('recurso', 3, 'uso', 'Véus')] },
                requires: [nivelReq(3, 'L409'), { kind: 'recurso-minimo', value: '6 Véus (L409)' }],
                unresolved: ['L415: cria duas imagens durante 2 turnos: duração de imagens sem campo.'],
            }),
            nivel(4, 'L416;L409;L411;L427', 'texto', {
                cost: { pdr: 6, extras: [extra('recurso', 3, 'uso', 'Véus')] },
                requires: [nivelReq(3, 'L409'), { kind: 'recurso-minimo', value: '6 Véus (L409)' }],
                unresolved: ['L416: cria duas imagens durante 3 turnos: duração de imagens sem campo.'],
            }),
        ],
    }),
    /* 8ª Cauda dos Espíritos: Ataque; duas modalidades (Vínculo Espiritual e A Gumiho que Devorou Nove Corações). */
    forma({
        ordinal: 8,
        itemKey: 'raposa.8.1',
        groupKey: 'raposa.8',
        variantLabel: 'Modalidade 1 - Vínculo Espiritual',
        name: 'Cauda dos Espíritos',
        nameJp: 'Hachi no Kata - Seirei no Shippo',
        sheet: `${FILE}:L431-L455`,
        maneuver: ATAQUE,
        unresolved: [
            'L451: um único Vínculo por vez; remover ou transferir exige usar a técnica de novo: limite sem campo.',
            'L455: os benefícios não se acumulam com outras ativações da mesma Forma: sem campo de acúmulo.',
        ],
        levels: [
            [1, 'L443', 1, 1, 1],
            [2, 'L445', 1, 2, 1],
            [3, 'L447', 2, 2, 2],
            [4, 'L449', 2, 2, 2],
        ].map(([n, line, pdr, acerto, dano]) =>
            nivel(n, `${line};L441;L451;L455`, 'utilidade', {
                cost: { pdr },
                buff: [
                    buff('acerto', acerto, { target: 'self', duration: 'combate', condition: `Vínculo Espiritual com um aliado (${line})` }),
                    buff('acerto', acerto, { target: 'aliado', duration: 'combate', condition: `Vínculo Espiritual com o praticante (${line})` }),
                    buff('dano-final', dano, { target: 'self', duration: 'combate', condition: `+${dano} de dano em cada ataque bem-sucedido (${line})` }),
                    buff('dano-final', dano, { target: 'aliado', duration: 'combate', condition: `+${dano} de dano em cada ataque bem-sucedido (${line})` }),
                ],
                unresolved: n === 4 ? ['L449: +1 em testes de resistência contra técnicas de CD fixa que não permitem Esquiva ou Bloqueio: condição sem campo.'] : [],
            })
        ),
    }),
    forma({
        ordinal: 8,
        itemKey: 'raposa.8.2',
        groupKey: 'raposa.8',
        variantLabel: 'Modalidade 2 - A Gumiho que Devorou Nove Corações',
        name: 'Cauda dos Espíritos',
        nameJp: 'Hachi no Kata - Seirei no Shippo',
        sheet: `${FILE}:L457-L487`,
        maneuver: ATAQUE,
        unresolved: [
            'L467: três ataques ilusórios com uma rolagem de Acerto e uma rolagem total de dano: execução sem campo.',
            'L483: se o inimigo já estiver Distraído ou Desorientado, Confuso é automático: condição sem campo.',
            'L485: Confuso segue as regras normais do status (rolagem de 1d4 no início do turno): regra do status.',
            'L487: esta modalidade não cria nem transfere o Vínculo Espiritual: observação sem campo.',
        ],
        levels: [
            gap(1, 'L469'),
            gap(2, 'L471'),
            nivel(3, 'L473;L463;L465;L477;L479;L481', 'ataque', {
                cost: { pdr: 5, extras: [extra('recurso', 3, 'uso', 'Véus')] },
                attack: { roll: 'acerto' },
                damage: [dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('confuso', { test: teste('FDV', { base: 10, attrs: ['INT'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' }), condition: 'acerto', duration: { turns: 1, until: '' } })],
                requires: [nivelReq(3, 'L463'), { kind: 'recurso-minimo', value: '7 Véus (L463)' }],
            }),
            nivel(4, 'L475;L463;L465;L477;L479;L481', 'ataque', {
                cost: { pdr: 6, extras: [extra('recurso', 3, 'uso', 'Véus')] },
                attack: { roll: 'acerto' },
                damage: [dmg('2d12', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('confuso', { test: teste('FDV', { base: 10, attrs: ['INT'] }, { onFail: 'status', once: 'nenhum', who: 'alvo' }), condition: 'acerto', duration: { turns: 1, until: '' } })],
                requires: [nivelReq(3, 'L463'), { kind: 'recurso-minimo', value: '7 Véus (L463)' }],
            }),
        ],
    }),
    /* 9ª O Canto Final da Raposa: Completa; custo fixo de 5 PDR; Nível 4; ressuscita um aliado e o praticante morre. */
    forma({
        ordinal: 9,
        itemKey: 'raposa.9',
        name: 'O Canto Final da Raposa',
        nameJp: 'Ku no Kata - Kitsune no Saigo no Uta',
        sheet: `${FILE}:L491-L537`,
        maneuver: COMPLETA,
        unresolved: [
            'L505: condições de uso: aliado com a 4ª ou 5ª Forma no Nível 4 no mesmo combate, caído com 0 PDV ou morto, e praticante ao lado: condições sem campo de requisito.',
            'L527: o aliado recebe PDV e PDR até o máximo e +3 em todas as rolagens até o fim do combate: efeito de restauração sem campo.',
            'L533: consequência irreversível: o praticante morre imediatamente após concluir a técnica; sem testes de morte.',
        ],
        levels: [
            gap(1, 'L520'),
            gap(2, 'L521'),
            gap(3, 'L522'),
            nivel(4, 'L523;L497;L499;L535;L537', 'texto', {
                cost: { pdr: 5 },
                requires: [nivelReq(4, 'L497'), { kind: 'estado-ativo', value: 'aliado caído com 0 PDV ou morto, que recebeu a 4ª ou 5ª Forma no Nível 4 (L505-L511)' }],
                unresolved: ['L523: o praticante sacrifica a própria vida para ressuscitar o aliado escolhido: efeito de morte e ressurreição sem campo.'],
            }),
        ],
    }),
];
/* ------------------------------------------------------------------ combinações */
export const COMBOS = [];
