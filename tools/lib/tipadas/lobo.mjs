/**
 * Respiração do Lobo, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Lobo.md.
 * A ficha só detalha a 4ª Forma ("O Canto dos Lobos"). As 1ª, 2ª, 3ª, 5ª, 6ª, 7ª e 8ª são só citadas na seção
 * "Interação com as Formas", sem texto de nível: não há Item para elas (ver o relatório). O Lobo Cinzento é um familiar
 * com PDV e Mordida próprios: o que não cabe em campo fica em unresolved com a linha. O tempo de duração e os valores
 * do familiar por nível ficam em LORE/unresolved; nada é inventado.
 */
import { combo, dmg, forma, gap, manobra, nivel, passiva } from './base.mjs';
export const KEY = 'lobo';
export const FILE = 'Respiração do Lobo.md';
/** Linhas que não viram Item: introdução, progressão do familiar (tabela), interação com as Formas, regras e identidade. */
export const LORE = Object.freeze([
    { from: 1, to: 28, kind: 'frontmatter', title: 'Frontmatter e introdução do Lobo Cinzento' },
    { from: 29, to: 52, kind: 'progressao-familiar', title: 'Progressão do Lobo Cinzento (tabela do familiar)' },
    { from: 202, to: 234, kind: 'interacao-formas', title: 'Interação com as Formas da Respiração do Lobo (1ª, 2ª, 3ª, 5ª, 6ª, 7ª e 8ª Formas faltam na fonte)' },
    { from: 236, to: 258, kind: 'regras-familiar', title: 'Regras de Combate e Sobrevivência do familiar' },
    { from: 289, to: 297, kind: 'notas', title: 'Identidade do Familiar' },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Instinto de Caça',
        sheet: `${FILE}:L54-L66`,
        kind: 'passiva',
        order: 1,
        src: 'L58;L60;L62;L64;L66',
        effects: [
            { name: 'Faro e audição', note: '+2 em testes de SAB para rastrear odores, reconhecer indivíduos pelo cheiro e identificar vestígios (L60)' },
            { name: 'Nível 3', note: 'o bônus de SAB aumenta para +3 (L62)' },
            { name: 'Comunicação', note: 'o familiar comunica descobertas por rosnados, movimentos e sinais (L64)' },
        ],
        unresolved: ['L66: não revela inimigos invisíveis, não atravessa barreiras impermeáveis a odores e não substitui Percepção do Mestre: limites sem campo; o bônus de SAB não é atributo de buff do contrato.'],
    }),
    passiva({
        name: 'Marcação da Presa',
        sheet: `${FILE}:L70-L88`,
        kind: 'passiva',
        order: 2,
        src: 'L74;L76;L78;L80;L86;L88',
        effects: [
            { name: 'Presa Marcada', note: 'ao acertar uma Mordida, o inimigo recebe Presa Marcada até o fim do próximo turno do familiar; nova Mordida renova (L74-L80)' },
            { name: 'Rastro', note: '+2 em testes de SAB para seguir ou identificar os rastros da presa enquanto a condição durar (L78)' },
        ],
        unresolved: [
            'L84: somente uma Presa Marcada por familiar; marcar outro inimigo encerra a anterior: limite sem campo.',
            'L86: a condição não concede Acerto automático nem impede Furtividade: restrição sem campo.',
            'L88: a Marcação não causa dano adicional e é diferente das Marcas do Predador: informação sem campo.',
        ],
    }),
    passiva({
        name: 'Ações do Lobo Cinzento',
        sheet: `${FILE}:L92-L139`,
        kind: 'passiva',
        order: 3,
        src: 'L96;L100;L102;L110;L114;L117;L125;L131;L139',
        effects: [
            { name: 'Morder', note: 'Ataque contra inimigo adjacente, com a rolagem normal de Acerto e o dano do nível; se acertar, pode aplicar Marcação da Presa (L96-L100)' },
            { name: 'Cercar', note: 'Ataque substituído por manobra: próximo ataque de um aliado contra o alvo cercado recebe +1 em Acerto até o próximo turno do familiar (L102-L112)' },
            { name: 'Vigiar', note: 'Ataque substituído por manobra defensiva: aliado recebe +1 (Níveis 1 e 2) ou +2 (Níveis 3 e 4) em Esquiva ou Bloqueio (L117-L129)' },
            { name: 'Farejar', note: 'Ataque substituído por investigação: teste de SAB contra a dificuldade do Mestre; sucesso revela trilha ou odor (L131-L139)' },
        ],
        unresolved: [
            'L114: Cercar Nível 3: aliado a até 9 m do inimigo, não só adjacente: alcance sem campo.',
            'L115: Cercar Nível 4: se o ataque beneficiado acertar, o alvo também recebe Desequilibrado, uma vez por ativação: condição sem campo; não aplicado.',
            'L129: a duração de Vigiar vai até o início do próximo turno do familiar ou até a primeira Defesa: duração condicional sem campo.',
        ],
    }),
    passiva({
        name: 'Vínculo Inquebrável - Força da Matilha',
        sheet: `${FILE}:L186-L198`,
        kind: 'passiva',
        order: 4,
        src: 'L190;L192;L194;L196;L198',
        effects: [
            { name: 'Integrante permanente', note: 'o familiar recebe os bônus de característica da 1ª Forma (Força da Matilha) a até 9 m, sem ocupar vaga de aliado beneficiado (L192-L194)' },
            { name: 'Formas faltam na fonte', note: 'L202-L234: as demais 7 Formas (1ª, 2ª, 3ª, 5ª, 6ª, 7ª e 8ª) faltam na fonte (apenas citadas em Interação com as Formas, sem níveis nem custos).' },
        ],
        unresolved: ['L196: os bônus da 1ª Forma valem para os testes e efeitos da característica escolhida; as demais 7 Formas (1ª, 2ª, 3ª, 5ª, 6ª, 7ª e 8ª) faltam na fonte (L202-L234).'],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 4ª O Canto dos Lobos: Especial; convoca o Lobo Cinzento com 20, 36, 52 e 68 PDV e Mordida de 1d4 a 1d10 + 2. */
    forma({
        ordinal: 4,
        itemKey: 'lobo.4',
        name: 'O Canto dos Lobos',
        nameJp: 'Shi no Kata - Ōkami no Uta',
        sheet: `${FILE}:L260-L288`,
        maneuver: ESPECIAL,
        unresolved: ['L282: a ativação não restaura PDV de um lobo ferido, não cria outro lobo e começa a agir na rodada seguinte se a Iniciativa já passou: regras de ativação sem campo.'],
        levels: [
            [1, 'L270', 3, '1d4', 20],
            [2, 'L272', 3, '1d6', 36],
            [3, 'L274', 4, '1d8 + 1', 52],
            [4, 'L276', 5, '1d10 + 2', 68],
        ].map(([n, line, pdr, mordida, pdv]) =>
            nivel(n, `${line};L264;L266;L278;L280`, 'texto', {
                cost: { pdr },
                limits: { perCombat: 1 },
                unresolved: [
                    `${line}: Lobo Cinzento ativado com ${pdv} PDV e Mordida de ${mordida} (Perfurante): valores do familiar por nível, sem campo de companheiro.`,
                    ...(n === 3 ? ['L274: acesso às Presas Giratórias (técnica combinada): dependência de Nível 3 sem campo de requisito.'] : []),
                ],
            })
        ),
    }),
];
/* ------------------------------------------------------------------ combinações */
export const COMBOS = [
    /* Técnica Combinada - Presas Giratórias: sincroniza o praticante e o familiar; disponível a partir do Nível 3. */
    combo({
        name: 'Técnica Combinada - Presas Giratórias',
        order: 1,
        src: 'L147;L151',
        sheet: `${FILE}:L143-L183`,
        steps: [],
        fixedCost: 2,
        costUnit: 'PDR do praticante',
        limit: 'uma utilização por combate (L153)',
        requires: 'Nível 3 de Respiração; praticante e familiar a até 3 m; alvo atingido pelo praticante na rodada atual ou anterior (L159-L161)',
        levels: [
            gap(1, 'L147'),
            gap(2, 'L147'),
            nivel(3, 'L167;L151;L155;L165;L171', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', bonus: 1 },
                damage: [dmg('1d6', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
                unresolved: ['L171: teste de VIT do alvo contra CD 10 + FOR do familiar (falha: Desequilibrado): atributo do familiar sem campo; não aplicado.'],
            }),
            nivel(4, 'L169;L151;L155;L165;L171', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', bonus: 1 },
                damage: [dmg('1d8', { type: 'Perfurante', scope: 'alvo', when: 'acerto' })],
                unresolved: ['L171: teste de VIT do alvo contra CD 10 + FOR do familiar (falha: Desequilibrado): atributo do familiar sem campo; não aplicado.'],
            }),
        ],
        unresolved: [
            'L177: não substitui a ação de movimento e não concede ataque adicional ao praticante: restrições sem campo.',
            'L179: não ignora RD nem Resistências do alvo: restrição sem campo.',
        ],
    }),
];
