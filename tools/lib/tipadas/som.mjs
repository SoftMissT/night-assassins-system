/**
 * Respiração do Som, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Som.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. A Partitura Musical (BPM) é a passiva com recurso; Antecipação, Estrondo, Requiem, Sinfonia Explosiva
 * e O Canto dos Pássaros não têm 4 níveis, então viram passivas do tipo técnica com custo e dano em `unresolved`.
 * Tomorrowland não tem número na ficha: é combo com 4 níveis e sem passos. A Surdez Parcial própria do praticante
 * (6º Estilo) e o status Ressoando não têm campo no catálogo: ficam em `unresolved`.
 */
import {
    buff,
    combo,
    dmg,
    extra,
    forma,
    ganho,
    gap,
    manobra,
    nivel,
    passiva,
    patamar,
    perda,
    recurso,
    recursoPassiva,
    status,
    teste,
} from './base.mjs';
export const KEY = 'som';
export const FILE = 'Respiração do Som.md';
/** Linhas que não viram Item: frontmatter e introdução, e o rodapé (título exato da ficha). */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 22,
        kind: 'frontmatter',
        title: 'Frontmatter e introdução da Respiração do Som',
    },
    {
        from: 403,
        to: 405,
        kind: 'notas',
        title: 'Rodapé da Respiração do Som',
    },
]);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
const REACAO = manobra('Reação', 'one', ['reação']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Partitura Musical',
        nameJp: 'Fumen',
        sheet: `${FILE}:L24-L119`,
        kind: 'recurso',
        order: 1,
        src: 'L28;L30;L34;L53;L57;L59;L61;L62;L63;L64;L65;L67;L69',
        resources: [
            recursoPassiva({
                name: 'BPM',
                unit: 'BPM',
                cap: 200,
                gains: [
                    ganho('turno', 5, { condition: 'no início de cada turno (L36)' }),
                    ganho('acerto', 10, {
                        condition: 'ao acertar pelo menos um ataque ou Forma, uma vez por turno (L38)',
                    }),
                    ganho('esquiva', 15, {
                        condition: 'ao Esquivar com sucesso, uma vez por rodada (L40)',
                    }),
                    ganho('bloqueio', 15, {
                        condition: 'ao Bloquear com sucesso, uma vez por rodada (L40)',
                    }),
                    ganho('bloqueio', 20, {
                        condition:
                            'Defesa Sonora: Estrondo com sucesso, substituindo os +15 da defesa comum (L42; ver Estrondo)',
                    }),
                    ganho('acerto-critico', 50, {
                        condition: 'ao realizar um Acerto Crítico, uma vez por rodada (L44)',
                    }),
                ],
                losses: [
                    perda('dano-direto-no-pdv', 'sempre que sofrer dano diretamente no PDV (L46)', 15),
                    perda('erro-de-ataque', 'ao errar um ataque, uma vez por turno (L48)', 30),
                    perda('atordoamento-ou-inconsciencia', 'BPM zerado (L51)', null),
                ],
                tiers: [
                    patamar(0, {
                        buff: [
                            buff('esquiva', 1, { target: 'self', duration: 'enquanto-acumulo' }),
                            buff('bloqueio', 1, { target: 'self', duration: 'enquanto-acumulo' }),
                        ],
                        note: 'Aquecimento (0-49 BPM), L61: +1 em Esquiva e Bloqueio.',
                    }),
                    patamar(50, {
                        buff: [
                            buff('acerto', 2, {
                                target: 'self',
                                duration: 'turno',
                                condition: 'primeiro Acerto de cada turno',
                            }),
                        ],
                        damage: [
                            dmg('1d6', {
                                type: 'Trovejante',
                                scope: 'alvo',
                                when: 'acerto',
                                trigger: null,
                            }),
                        ],
                        note: 'Ritmo Constante (50-99), L62: +2 no primeiro Acerto de cada turno; +1d6 Trovejante no primeiro ataque bem-sucedido do turno.',
                    }),
                    patamar(100, {
                        buff: [buff('deslocamento', 3, { target: 'self', duration: 'enquanto-acumulo' })],
                        note: 'Nightcore (100-149), L63: +3 m de deslocamento; um Ataque Padrão adicional na Ação de Ataque, uma vez por turno, com −2 em Acerto e metade do dano: o ataque adicional não é tipado.',
                    }),
                    patamar(150, {
                        buff: [
                            buff('rd', 3, {
                                target: 'self',
                                duration: 'enquanto-acumulo',
                                condition: 'contra dano físico (L64)',
                            }),
                        ],
                        note: 'Sinfonia Perfeita (150-199), L64: RD 3 contra dano físico; uma vez por rodada pode anular a Vantagem de um ataque dirigido contra si (sem campo).',
                    }),
                    patamar(200, {
                        buff: [
                            buff('acerto', 3, {
                                target: 'self',
                                duration: 'turno',
                                stacking: 'substitui',
                                condition: 'primeiro Acerto de cada turno; substitui o +2 (L65)',
                            }),
                        ],
                        note: 'A Partitura (200 BPM), L65: o bônus do primeiro Acerto passa de +2 para +3 e desbloqueia Tomorrowland.',
                    }),
                ],
                clearsAt: '',
            }),
        ],
        unresolved: [
            'L28: requisito de possuir a Habilidade Especial Audição Aguçada ou Audição Sobrenatural: sem campo de requisito de passiva.',
            'L34: BPM máximo 200 (cap do recurso).',
            'L51: Atordoamento ou Inconsciência zera o BPM: o zeramento não tem `clearsAt` próprio (só combate ou descanso); a perda está em `losses`.',
            'L53: BPM nunca fica negativo, não substitui PDR e não é acumulado por ataques adicionais gerados pela própria Partitura.',
            'L67: o ataque adicional de Nightcore não aplica efeitos de contato adicionais nem gera BPM; não funciona com Ações Completas nem com ataques concedidos por Reação.',
            'L69: os benefícios mudam imediatamente quando o BPM aumenta ou diminui.',
            'L383: BPM é recurso exclusivo da Partitura e não pode ultrapassar 200 (cap).',
        ],
    }),
    passiva({
        name: 'Ouvido Absoluto',
        sheet: `${FILE}:L71-L75`,
        kind: 'passiva',
        order: 2,
        src: 'L73;L75',
        unresolved: [
            'L73: identifica a direção de movimentos e sons em até 9 m, mediante teste de SAB quando necessário: alcance e teste sem campo.',
            'L75: não detecta criaturas perfeitamente silenciosas nem elimina as regras de Furtividade.',
        ],
    }),
    passiva({
        name: 'Antecipação Cinestésica',
        sheet: `${FILE}:L77-L84`,
        kind: 'tecnica',
        order: 3,
        src: 'L79;L80;L82;L84',
        unresolved: [
            'L79: Tipo de Manobra: Reação. L80: Custo 2 PDR (custo de técnica sem campo em passiva).',
            'L82: uma vez por rodada, ao ser atacado por inimigo que o percebe, pode realizar SAB contra o Acerto do agressor.',
            'L84: em sucesso, +2 na Defesa contra aquele ataque; não concede Reação adicional.',
        ],
    }),
    passiva({
        name: 'Defesa Sonora: Estrondo',
        sheet: `${FILE}:L86-L93`,
        kind: 'tecnica',
        order: 4,
        src: 'L88;L89;L91;L93',
        unresolved: [
            'L88: Tipo de Manobra: Reação. L89: Custo 15 BPM.',
            'L91: recebe +3 em Esquiva ou Bloqueio contra um ataque.',
            'L93: se a defesa for bem-sucedida, o atacante a até 3 m sofre 1d6 de Dano Sonoro, resistível normalmente, e o praticante recupera 20 BPM após resolver o custo e a defesa.',
        ],
    }),
    passiva({
        name: 'Requiem: O Grande Final',
        sheet: `${FILE}:L95-L106`,
        kind: 'tecnica',
        order: 5,
        src: 'L97;L98;L100;L102;L104;L106',
        limits: { perCombat: 1 },
        unresolved: [
            'L97: Tipo de Manobra: Especial. L98: Custo 35 BPM.',
            'L100: o próximo ataque contra um único alvo neste turno considera dois de seus dados de dano como resultados máximos (sem campo de dados máximos).',
            'L102: não funciona com ataques em área nem com Tomorrowland.',
            'L104 (Bis): se derrotar o alvo com o ataque, recupera 15 BPM.',
            'L106: uma utilização por combate.',
        ],
    }),
    passiva({
        name: 'Sinfonia Explosiva',
        sheet: `${FILE}:L108-L119`,
        kind: 'tecnica',
        order: 6,
        src: 'L110;L111;L113;L115;L117;L119',
        unresolved: [
            'L110: Tipo de Manobra: Ataque. L111: Custo 40 BPM.',
            'L113: explosão em cone de 4,5 m (sem campo de área para passiva).',
            'L115: 2d8 de Concussão + 2d6 de Dano Sonoro.',
            'L117: o componente de Concussão exige Acerto contra a Defesa de cada alvo; o Sonoro é resistido por VIT, com metade em sucesso.',
            'L119: quem falhar na resistência sonora também recebe Desequilibrado.',
        ],
    }),
    passiva({
        name: 'O Canto dos Pássaros',
        sheet: `${FILE}:L272-L282`,
        kind: 'tecnica',
        order: 7,
        src: 'L274;L275;L276;L278;L280;L282',
        limits: { perCombat: 1 },
        unresolved: [
            'L274: Tipo de Manobra: Reação. L275: Custo 4 PDR (custo de técnica sem campo em passiva).',
            'L276: uma vez por combate.',
            'L278: ao receber técnica ou Kekkijutsu que permita defesa normal, pode ganhar +3 em Esquiva ou Bloqueio contra ela; em sucesso, evita os efeitos normalmente anulados pela defesa.',
            'L282: não anula ataques inevitáveis nem efeitos que não permitam Esquiva ou Bloqueio.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Som',
        sheet: `${FILE}:L381-L401`,
        kind: 'regra',
        order: 8,
        src: 'L383;L385;L387;L389;L391;L393;L395;L397;L399;L401',
        unresolved: [
            'L385: bônus repetidos da mesma técnica não se acumulam.',
            'L387: Dano Trovejante não pode ser reduzido, mas pode ser anulado por técnicas que anulem o ataque.',
            'L389: Dano Sonoro não pode ser Esquivado ou Bloqueado; VIT contra CD 10 + DEX + FDV reduz à metade.',
            'L391: Concussão é dano físico comum.',
            'L393: Desorientado: −2 em Ataques e impossibilidade de usar Reações por 1 turno.',
            'L395: Desequilibrado: −2 na próxima Defesa.',
            'L397: Surdez Parcial aplica as penalidades auditivas do sistema, com a duração específica da 6ª Forma.',
            'L399: nenhuma técnica permite Ações Únicas adicionais.',
            'L401: as bombinhas da 4ª Forma estão no custo; o sistema de Cargas de Makimoto de `Som.md` não foi incorporado.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1º Rugido: Única; bônus no próximo Ataque Padrão do turno; Concussão + Trovejante; VIT CD 10 + DEX ou FOR. */
    forma({
        ordinal: 1,
        itemKey: 'som.1',
        name: 'Rugido',
        nameJp: 'Ichi no Kata - Todoroki',
        sheet: `${FILE}:L123-L144`,
        maneuver: UNICA,
        unresolved: [
            'L140: o alvo realiza VIT contra CD 10 + DEX ou FOR do praticante: a CD tipada usa DEX; a alternativa FOR fica sem campo.',
            'L144: o efeito não causa Atordoamento.',
        ],
        levels: [
            nivel(1, 'L131;L127;L129;L140;L142;L144', 'dano-proximo-ataque', {
                cost: { pdr: 2 },
                damage: [
                    dmg('1d4', { type: 'Concussão', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('', { flat: 2, type: 'Trovejante', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                apply: [
                    status('desequilibrado', {
                        duration: { turns: null, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
                unresolved: [
                    'L131: o bônus se aplica ao próximo Ataque Padrão realizado no mesmo turno: duração de escopo sem campo.',
                    'L142: falha aplica Desequilibrado nos Níveis 1 e 2; a duração do status não está na ficha (L395 não dá turnos).',
                ],
            }),
            nivel(2, 'L133;L127;L129;L140;L142;L144', 'dano-proximo-ataque', {
                cost: { pdr: 3 },
                damage: [
                    dmg('1d6', { type: 'Concussão', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('', { flat: 3, type: 'Trovejante', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                apply: [
                    status('desequilibrado', {
                        duration: { turns: null, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
                unresolved: [
                    'L133: o bônus se aplica ao próximo Ataque Padrão do mesmo turno: duração sem campo.',
                    'L140: alternativa FOR na CD sem campo.',
                ],
            }),
            nivel(3, 'L135;L127;L129;L140;L142;L144', 'dano-proximo-ataque', {
                cost: { pdr: 4 },
                damage: [
                    dmg('2d4', { type: 'Concussão', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('', { flat: 4, type: 'Trovejante', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                apply: [
                    status('desorientado', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
                unresolved: [
                    'L135: o bônus se aplica ao próximo Ataque Padrão do mesmo turno: duração sem campo.',
                    'L142: falha aplica Desorientado nos Níveis 3 e 4 (1 turno, conforme L393).',
                ],
            }),
            nivel(4, 'L137;L127;L129;L140;L142;L144', 'dano-proximo-ataque', {
                cost: { pdr: 5 },
                damage: [
                    dmg('2d6', { type: 'Concussão', scope: 'proximo-ataque', when: 'acerto' }),
                    dmg('', { flat: 5, type: 'Trovejante', scope: 'proximo-ataque', when: 'acerto' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                apply: [
                    status('desorientado', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
                unresolved: [
                    'L137: o bônus se aplica ao próximo Ataque Padrão do mesmo turno: duração sem campo.',
                    'L140: alternativa FOR na CD sem campo.',
                ],
            }),
        ],
    }),
    /* 2º Silêncio: Especial; +1 a +3 em Acerto, Esquiva e Bloqueio; 2 a 3 turnos; não pode ser reativada enquanto ativa. */
    forma({
        ordinal: 2,
        itemKey: 'som.2',
        name: 'Silêncio',
        nameJp: 'Ni no Kata - Chinmoku',
        sheet: `${FILE}:L146-L167`,
        maneuver: ESPECIAL,
        unresolved: [
            'L165: não pode ser reativada enquanto estiver ativa.',
            'L167: o Silêncio não anula o Dano Sonoro nem impede a execução de outras Formas.',
        ],
        levels: [
            nivel(1, 'L154;L150;L152;L163;L165;L167', 'utilidade', {
                cost: { pdr: 2 },
                buff: [
                    buff('acerto', 1, { target: 'self', duration: 'turno', turns: 2 }),
                    buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 2 }),
                    buff('bloqueio', 1, { target: 'self', duration: 'turno', turns: 2 }),
                ],
            }),
            nivel(2, 'L156;L150;L152;L163;L165;L167', 'utilidade', {
                cost: { pdr: 3 },
                buff: [
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 2 }),
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 2 }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 2 }),
                ],
            }),
            nivel(3, 'L158;L150;L152;L163;L165;L167', 'utilidade', {
                cost: { pdr: 4 },
                buff: [
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 3 }),
                ],
            }),
            nivel(4, 'L160;L150;L152;L163;L165;L167', 'utilidade', {
                cost: { pdr: 5 },
                buff: [
                    buff('acerto', 3, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('bloqueio', 3, { target: 'self', duration: 'turno', turns: 3 }),
                ],
            }),
        ],
    }),
    /* 3º Resquício Sonoro: Única; 2 a 5 clones; ataque direcionado pode ir ao clone; clone destruído causa dano Sonoro. */
    forma({
        ordinal: 3,
        itemKey: 'som.3',
        name: 'Resquício Sonoro',
        nameJp: 'San no Kata - Saundoremunanto',
        sheet: `${FILE}:L169-L197`,
        maneuver: UNICA,
        unresolved: [
            'L177-L183: a quantidade de clones (2, 3, 4 e 5) não tem campo no contrato.',
            'L186: duração de 3 turnos, incluindo a ativação, ou até todos os clones desaparecerem.',
            'L188-L192: uma vez por rodada, ao ser alvo de ataque direcionado, rola 1d6: 1-3 o ataque segue contra o praticante; 4-6 um clone recebe o ataque e desaparece.',
            'L195: o dano do clone destruído (1d4; 2d4 no Nível 4) permite VIT normal; o gatilho (clone destruído) não tem campo de trigger.',
            'L197: os clones não atacam, não funcionam contra ataques em área e não se acumulam com outra ativação.',
        ],
        levels: [
            nivel(1, 'L177;L173;L175;L186;L197', 'texto', {
                cost: { pdr: 3 },
                unresolved: ['L195: um clone destruído causa 1d4 de Dano Sonoro ao atacante a até 3 m (gatilho e resistência de VIT sem campo).'],
            }),
            nivel(2, 'L179;L173;L175;L186;L197', 'texto', {
                cost: { pdr: 4 },
                unresolved: ['L195: um clone destruído causa 1d4 de Dano Sonoro ao atacante a até 3 m (gatilho sem campo).'],
            }),
            nivel(3, 'L181;L173;L175;L186;L197', 'texto', {
                cost: { pdr: 5 },
                unresolved: ['L195: um clone destruído causa 1d4 de Dano Sonoro ao atacante a até 3 m (gatilho sem campo).'],
            }),
            nivel(4, 'L183;L173;L175;L186;L197', 'texto', {
                cost: { pdr: 6 },
                unresolved: ['L195: no Nível 4, um clone destruído causa 2d4 de Dano Sonoro ao atacante a até 3 m (gatilho sem campo).'],
            }),
        ],
    }),
    /* 4º Cortes Ressonantes Incessantes: Reação; +2 a +5 Bloqueio; contra-ataque com Concussão + Sonoro. */
    forma({
        ordinal: 4,
        itemKey: 'som.4',
        name: 'Cortes Ressonantes Incessantes',
        nameJp: 'Shi no Kata - Kyōzan Muken',
        sheet: `${FILE}:L199-L224`,
        maneuver: REACAO,
        unresolved: [
            'L216: se Bloquear com sucesso, realiza um contra-ataque explosivo contra o agressor a até 3 m.',
            'L218: a Concussão exige uma rolagem de Acerto; o Dano Sonoro exige VIT contra CD 10 + DEX + FDV, metade em sucesso.',
            'L220: no Nível 3, pode usar o Bloqueio para proteger um aliado a até 1,5 m (sem campo).',
            'L224: uma execução permite somente uma detonação; não concede Reações adicionais.',
        ],
        levels: [
            nivel(1, 'L207;L203;L205;L216;L218;L224', 'reacao-bloqueio-contra-ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' })],
                damage: [
                    dmg('1d4', { type: 'Concussão', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                    dmg('1d4', { type: 'Sonoro', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(2, 'L209;L203;L205;L216;L218;L224', 'reacao-bloqueio-contra-ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                buff: [buff('bloqueio', 3, { target: 'self', duration: 'reacao' })],
                damage: [
                    dmg('1d6', { type: 'Concussão', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                    dmg('1d4', { type: 'Sonoro', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(3, 'L211;L203;L205;L216;L218;L220;L224', 'reacao-bloqueio-contra-ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                buff: [buff('bloqueio', 4, { target: 'self', duration: 'reacao' })],
                damage: [
                    dmg('1d8', { type: 'Concussão', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                    dmg('1d6', { type: 'Sonoro', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(4, 'L213;L203;L205;L216;L218;L222;L224', 'reacao-bloqueio-contra-ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                buff: [buff('bloqueio', 5, { target: 'self', duration: 'reacao' })],
                damage: [
                    dmg('2d6', { type: 'Concussão', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                    dmg('1d6', { type: 'Sonoro', scope: 'contra-ataque', when: 'bloqueio-sucesso' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
                apply: [
                    status('desorientado', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
            }),
        ],
    }),
    /* 5º Sinfonia das Cordas Estridentes: Especial; até 3 inimigos a até 9 m; uma vez por turno. */
    forma({
        ordinal: 5,
        itemKey: 'som.5',
        name: 'Sinfonia das Cordas Estridentes',
        nameJp: 'Go no Kata - Meigen Sōsō',
        sheet: `${FILE}:L226-L247`,
        maneuver: ESPECIAL,
        unresolved: [
            'L232: explosões sonoras contra até três inimigos a até 9 m: alvos múltiplos sem área tipada.',
            'L234-L240: o ataque Cortante adicional vale para um dos alvos escolhidos; a escolha do alvo não tem campo.',
            'L243: cada alvo realiza VIT contra CD 10 + DEX + FDV para reduzir o Dano Sonoro à metade.',
            'L245: o componente Cortante exige uma rolagem de Acerto contra um dos alvos escolhidos.',
            'L247: não pode ser repetida usando Ação de Movimento ou Ataque.',
        ],
        levels: [
            nivel(1, 'L234;L230;L232;L243;L245;L247', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto' },
                range: { m: 9, target: 'inimigo' },
                limits: { perTurn: 1 },
                damage: [dmg('2d6', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }), dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
                unresolved: ['L232: até três inimigos a até 9 m, com Sonoro por alvo; o Cortante vai a um alvo escolhido (alvos múltiplos sem campo).'],
            }),
            nivel(2, 'L236;L230;L232;L243;L245;L247', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                range: { m: 9, target: 'inimigo' },
                limits: { perTurn: 1 },
                damage: [dmg('2d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }), dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
                unresolved: ['L232: até três inimigos a até 9 m; o Cortante vai a um alvo escolhido (alvos múltiplos sem campo).'],
            }),
            nivel(3, 'L238;L230;L232;L243;L245;L247', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                range: { m: 9, target: 'inimigo' },
                limits: { perTurn: 1 },
                damage: [dmg('3d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }), dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
                unresolved: ['L232: até três inimigos a até 9 m; o Cortante vai a um alvo escolhido (alvos múltiplos sem campo).'],
            }),
            nivel(4, 'L240;L230;L232;L243;L245;L247', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                range: { m: 9, target: 'inimigo' },
                limits: { perTurn: 1 },
                damage: [dmg('4d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }), dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
                unresolved: ['L232: até três inimigos a até 9 m; o Cortante vai a um alvo escolhido (alvos múltiplos sem campo).'],
            }),
        ],
    }),
    /* 6º Sinfonia Imortal: Completa; Cortante com Acerto + Sonoro com VIT CD 10 + DEX + FDV; falha aplica Surdez Parcial. */
    forma({
        ordinal: 6,
        itemKey: 'som.6',
        name: 'Sinfonia Imortal',
        nameJp: 'Roku no Kata - Dedari Symphony',
        sheet: `${FILE}:L249-L270`,
        maneuver: COMPLETA,
        unresolved: [
            'L266: o ataque Cortante exige Acerto contra um único alvo; o Dano Sonoro exige VIT contra CD 10 + DEX + FDV, metade em sucesso.',
            'L268: o praticante também sofre Surdez Parcial devido à intensidade da técnica: efeito sobre o próprio sem campo.',
            'L270: a Surdez Parcial desta Forma dura um turno, sem impedir métodos normais de remoção antecipada.',
        ],
        levels: [
            nivel(1, 'L257;L253;L255;L266;L268;L270', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto' },
                damage: [
                    dmg('2d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('3d6', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'status' }),
                apply: [
                    status('surdez_parcial', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
            }),
            nivel(2, 'L259;L253;L255;L266;L268;L270', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                damage: [
                    dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('4d6', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'status' }),
                apply: [
                    status('surdez_parcial', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
            }),
            nivel(3, 'L261;L253;L255;L266;L268;L270', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [
                    dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('5d6', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'status' }),
                apply: [
                    status('surdez_parcial', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
            }),
            nivel(4, 'L263;L253;L255;L266;L268;L270', 'ataque', {
                cost: { pdr: 8 },
                attack: { roll: 'acerto' },
                damage: [
                    dmg('4d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('6d6', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'status' }),
                apply: [
                    status('surdez_parcial', {
                        duration: { turns: 1, until: '' },
                        condition: 'falha-vit',
                    }),
                ],
            }),
        ],
    }),
    /* 7º Sete Batidas Concêntricas: Ataque; Nível 1 indisponível; Nível 3 e 4 com VIT CD 10 + DEX ou Desequilibrado. */
    forma({
        ordinal: 7,
        itemKey: 'som.7',
        name: 'Sete Batidas Concêntricas',
        nameJp: 'Shichi no Kata - Shichion-ren',
        sheet: `${FILE}:L284-L305`,
        maneuver: ATAQUE,
        unresolved: [
            'L301: os sete movimentos são resolvidos como um único ataque.',
            'L305: Acerto Crítico com esta Forma concede +10 BPM adicionais, além do ganho normal da Partitura (ganho fora do campo de recurso desta Forma).',
        ],
        levels: [
            gap(1, 'L292;L288;L290'),
            nivel(2, 'L294;L288;L290;L301;L305', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto' },
                damage: [dmg('3d8', { attrs: ['DEX'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L296;L288;L290;L301;L303;L305', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto' },
                damage: [dmg('4d8', { attrs: ['DEX'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('desequilibrado', {
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                    }),
                ],
            }),
            nivel(4, 'L298;L288;L290;L301;L303;L305', 'ataque', {
                cost: { pdr: 7 },
                attack: { roll: 'acerto' },
                damage: [dmg('5d8', { attrs: ['DEX'], type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('desequilibrado', {
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                    }),
                ],
            }),
        ],
    }),
    /* 8º Rajada Final do Drop Sonoro: Completa; requer Nível 4 de Respiração e 100 BPM; só o Nível 4 tem dano. */
    forma({
        ordinal: 8,
        itemKey: 'som.8',
        name: 'Rajada Final do Drop Sonoro',
        nameJp: 'Hachi no Kata - Onkyō Rakka Kesshō',
        sheet: `${FILE}:L307-L327`,
        maneuver: COMPLETA,
        requiredBreathingLevel: 4,
        unresolved: [
            'L313: requisitos: Nível 4 de Respiração e pelo menos 100 BPM (requisito de recurso e de nível, sem campo para os dois juntos).',
            'L321: o alvo sofre Ressoando e recebe 1d4 de Dano Sonoro no início do próximo turno, resistível normalmente: o status Ressoando não existe no catálogo.',
            'L323: a técnica não provoca Atordoamento automático.',
            'L327: uma utilização por combate.',
        ],
        uncertain: [
            'L317: a ficha não diz quando ocorre o Dano Trovejante (2d10); assumido junto ao Acerto do golpe, conferir.',
        ],
        levels: [
            gap(1, 'L313;L315'),
            gap(2, 'L313;L315'),
            gap(3, 'L313;L315'),
            nivel(4, 'L317;L313;L315;L319;L323;L325;L327', 'ataque', {
                cost: {
                    pdr: 9,
                    extras: [extra('recurso', 50, 'uso', 'BPM'), extra('exaustao', 1, 'apos-execucao')],
                },
                attack: { roll: 'acerto' },
                limits: { perCombat: 1 },
                damage: [
                    dmg('3d10', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('2d10', { type: 'Trovejante', scope: 'alvo', when: 'acerto' }),
                ],
            }),
        ],
    }),
];
/* ------------------------------------------------------------------ combos */
export const COMBOS = [
    /* Técnica Final da Partitura - Tomorrowland: Completa; requer 200 BPM (todos); 6 golpes + explosão; 1 por combate. */
    combo({
        name: 'Técnica Final da Partitura - Tomorrowland',
        order: 1,
        sheet: `${FILE}:L331-L377`,
        src: 'L331;L333;L335;L337;L339',
        steps: [],
        fixedCost: null,
        costUnit: 'BPM (todos os 200 acumulados)',
        limit: 'uma utilização por combate',
        requires: 'Alcançar 200 BPM',
        finisher: 'Tomorrowland',
        limits: { perCombat: 1 },
        unresolved: [
            'L333: Tipo de Manobra: Completa; L335: requisito de 200 BPM; L337: custo de todos os 200 BPM acumulados.',
            'L343: cada golpe exige uma rolagem de Acerto independente contra um único inimigo; não existem críticos automáticos (L354).',
            'L371: a explosão ocorre mesmo que alguns golpes anteriores errem (modelado com `when` sempre).',
            'L373: após a execução, BPM zerado e 2 níveis de Exaustão (o custo em BPM está em `extras`; a Exaustão de 2 níveis não tem campo de quantidade no pós-execução).',
            'L377: os benefícios da Partitura permanecem válidos durante a resolução e encerram ao final da técnica (sem campo).',
        ],
        levels: [
            nivel(1, 'L345;L339;L341;L343;L354;L356;L358;L360;L369;L371;L373;L375', 'ataque-multiplo', {
                cost: { extras: [extra('recurso', 200, 'uso', 'BPM', { all: true }), extra('exaustao', 2, 'apos-execucao')] },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true },
                damage: [
                    dmg('1d4', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('2d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(2, 'L347;L339;L341;L343;L354;L356;L358;L362;L369;L371;L373;L375', 'ataque-multiplo', {
                cost: { extras: [extra('recurso', 200, 'uso', 'BPM', { all: true }), extra('exaustao', 2, 'apos-execucao')] },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true },
                damage: [
                    dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('3d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(3, 'L349;L339;L341;L343;L354;L356;L358;L364;L369;L371;L373;L375', 'ataque-multiplo', {
                cost: { extras: [extra('recurso', 200, 'uso', 'BPM', { all: true }), extra('exaustao', 2, 'apos-execucao')] },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true },
                damage: [
                    dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('4d8', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
            nivel(4, 'L351;L339;L341;L343;L354;L356;L358;L366;L369;L371;L373;L375', 'ataque-multiplo', {
                cost: { extras: [extra('recurso', 200, 'uso', 'BPM', { all: true }), extra('exaustao', 2, 'apos-execucao')] },
                attack: { roll: 'acerto', count: 6, perAttackRoll: true },
                damage: [
                    dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' }),
                    dmg('4d10', { type: 'Sonoro', scope: 'alvo', when: 'sempre' }),
                ],
                test: teste('VIT', { base: 10, attrs: ['DEX', 'FDV'] }, { onSuccess: 'metade', onFail: 'nada' }),
            }),
        ],
    }),
];
