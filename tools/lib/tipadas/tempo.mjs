/**
 * Respiração do Tempo, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Tempo.md (fase 3b).
 * A Respiração tem 12 Horas (não Formas): cada uma é um Item de Forma com a manobra da ficha (1ª e 8ª são Passiva).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Custo de PDR vem da linha de custo
 * da ficha (nível, ou "Custo:" fixo da Hora). Contagem das 11 Horas (Sentença de Cronos) e Regras Gerais são passivas
 * do tipo regra. Relógio real (2ª e 7ª Horas) e a contagem por Hora ficam em `unresolved`: o contrato não lê relógio.
 */
import { buff, dmg, forma, gap, manobra, nivel, passiva, recurso, status, teste } from './base.mjs';
export const KEY = 'tempo';
export const FILE = 'Respiração do Tempo.md';
/** Linhas que não viram Item: frontmatter e introdução (título exato da ficha), e o rodapé. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 20,
        kind: 'frontmatter',
        title: 'Frontmatter e introdução da Respiração do Tempo',
    },
    {
        from: 364,
        to: 366,
        kind: 'notas',
        title: 'Rodapé da Respiração do Tempo',
    },
]);
const PASSIVA = manobra('Passiva', 'one', ['passiva']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const REACAO = manobra('Reação', 'one', ['reação']);
const MOVIMENTO = manobra('Movimento', 'one', ['movimento']);
const ESPECIAL = manobra('Especial', 'one', ['especial']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Contagem das 11 Horas para Sentença de Cronos',
        sheet: `${FILE}:L329-L343`,
        kind: 'regra',
        order: 1,
        src: 'L331;L333;L335;L337;L339;L341;L343',
        unresolved: [
            'L333: 1ª Hora (Tik Tak) conta como utilizada após o primeiro ataque bem-sucedido do praticante; não é preciso completar os quatro acertos da passiva.',
            'L335: 8ª Hora (Vício do Relógio) conta como utilizada ao iniciar o combate, desde que a mania permanente já esteja escolhida.',
            'L337: as demais Horas contam após a primeira ativação válida, independentemente de acertar o inimigo ou produzir o efeito máximo.',
            'L339: 4ª Hora: a ativação sem recuperação adicional também conta.',
            'L341: 5ª Hora: a defesa temporal contra um ataque comum também conta, mesmo sem aprisionar um Kekkijutsu.',
            'L343: a contagem reinicia a cada combate. Sentença de Cronos exige as 11 Horas anteriores no mesmo combate (L361), sem exceção de quantidade.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Tempo',
        sheet: `${FILE}:L347-L362`,
        kind: 'regra',
        order: 2,
        src: 'L349;L351;L353;L355;L357;L359;L361',
        unresolved: [
            'L349: relógio real é usado somente na 2ª e na 7ª Horas; o horário é registrado no instante da ativação.',
            'L351: Dano Sonoro segue a resistência por VIT do sistema.',
            'L353: Sangramento causa dano no início do turno, conforme sua duração.',
            'L355: Exaustão mantém os efeitos cumulativos normais, respeitando os limites da técnica.',
            'L357: nenhuma Forma concede Ação Única adicional.',
            'L359: recuperações não ultrapassam os valores máximos de PDV e PDR.',
        ],
    }),
];
/* ------------------------------------------------------------------ Horas (Formas) */
export const FORMAS = [
    /* 1ª Hora - Tik Tak: Passiva; a cada 4º acerto bem-sucedido, badalar com dano Sonoro; custo 0 PDR. */
    forma({
        ordinal: 1,
        itemKey: 'tempo.1',
        catalogId: 'tempo_01',
        name: 'Tik Tak',
        nameJp: 'Ichi no Jikan - Chikku Takku',
        sheet: `${FILE}:L22-L40`,
        maneuver: PASSIVA,
        unresolved: [
            'L38: após o quarto acerto a contagem recomeça; no máximo um acerto por turno conta para a progressão (contagem de acertos sem campo).',
            'L40: quando ativada, permite reposicionar-se até 3 m, uma vez por rodada, sem conceder Ação de Movimento adicional.',
            'L40: o Dano Sonoro permite resistência normal de VIT (sem teste tipado: a CD não é dada na ficha).',
        ],
        levels: [
            nivel(1, 'L29;L25;L27;L38;L40', 'texto', {
                unresolved: ['L29: +1d4 Sonoro no 4º acerto bem-sucedido; a contagem de acertos e a resistência de VIT ficam na Forma.'],
                cost: { pdr: 0 },
                damage: [dmg('1d4', { type: 'Sonoro', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L31;L25;L27;L38;L40', 'texto', {
                unresolved: ['L31: +2d4 Sonoro no 4º acerto bem-sucedido; contagem na Forma.'],
                cost: { pdr: 0 },
                damage: [dmg('2d4', { type: 'Sonoro', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L33;L25;L27;L38;L40', 'texto', {
                unresolved: ['L33: +3d4 Sonoro no 4º acerto bem-sucedido; contagem na Forma.'],
                cost: { pdr: 0 },
                damage: [dmg('3d4', { type: 'Sonoro', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L35;L25;L27;L38;L40', 'texto', {
                unresolved: ['L35: +4d4 Sonoro no 4º acerto bem-sucedido; contagem na Forma.'],
                cost: { pdr: 0 },
                damage: [dmg('4d4', { type: 'Sonoro', scope: 'alvo', when: 'acerto' })],
            }),
        ],
    }),
    /* 2ª Hora - Estação do Limbo: Completa; dois ataques; dado de atributo pelo último dígito do relógio (par DEX, ímpar FDV). */
    forma({
        ordinal: 2,
        itemKey: 'tempo.2',
        name: 'Estação do Limbo',
        nameJp: 'Ni no Jikan - Rinbo-eki',
        sheet: `${FILE}:L42-L65`,
        maneuver: COMPLETA,
        unresolved: [
            'L49-L52: o dano usa DEX se o último dígito dos minutos do relógio real for par, FDV se ímpar; o atributo é escolhido na ativação e não tem campo por paridade.',
            'L65: os dois golpes integram a mesma Ação Completa e não concedem ataques adicionais.',
        ],
        levels: [
            nivel(1, 'L54;L45;L47;L49;L52;L65', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 2, bonus: 1 },
                damage: [dmg('2d4', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L56;L45;L47;L49;L52;L65', 'ataque-multiplo', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', count: 2, bonus: 1 },
                damage: [dmg('2d6', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L58;L45;L47;L49;L52;L65', 'ataque-multiplo', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', count: 2, bonus: 2 },
                damage: [dmg('2d8', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L60;L45;L47;L49;L52;L63;L65', 'ataque-multiplo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', count: 2, bonus: 2 },
                damage: [dmg('2d8', { type: 'indefinido', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('desorientado', {
                        duration: { turns: 1, until: '' },
                        condition: 'dois-acertos-no-alvo',
                        test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'nada' }),
                    }),
                ],
                unresolved: [
                    'L63: se ambos acertarem o mesmo inimigo, ele realiza VIT contra CD 10 + DEX; falha aplica Desorientado por 1 turno (o teste está no status).',
                ],
            }),
        ],
    }),
    /* 3ª Hora - Fora de Frequência: Ataque; −2 em Acerto; dano adicional por atributos com limite máximo. */
    forma({
        ordinal: 3,
        itemKey: 'tempo.3',
        name: 'Fora de Frequência',
        nameJp: "San no Jikan - Shūhasū Han'i-gai",
        sheet: `${FILE}:L67-L87`,
        maneuver: ATAQUE,
        unresolved: [
            'L76-L82: o limite (máximo 4, 6, 8 e 10) aplica-se só ao dano adicional desta Forma; o campo de limite de dano não existe no contrato.',
            'L87: acertos críticos seguem as regras normais e não duplicam efeitos de contato.',
        ],
        levels: [
            nivel(1, 'L76;L70;L72;L74;L85;L87', 'ataque', {
                cost: { pdr: 2 },
                attack: { roll: 'acerto', bonus: -2 },
                damage: [dmg('', { attrs: ['DEX'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(2, 'L78;L70;L72;L74;L85;L87', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', bonus: -2 },
                damage: [dmg('', { attrs: ['DEX', 'FDV'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(3, 'L80;L70;L72;L74;L85;L87', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', bonus: -2 },
                damage: [dmg('', { attrs: ['DEX', 'FDV', 'FOR'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
            nivel(4, 'L82;L70;L72;L74;L85;L87', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', bonus: -2 },
                damage: [dmg('', { attrs: ['DEX', 'FDV', 'FOR', 'INT'], type: 'da-arma', scope: 'alvo', when: 'acerto', weapon: { mode: 'soma', multiplier: 1, attrsBefore: [] } })],
            }),
        ],
    }),
    /* 4ª Hora - Aquilo que nos Difere!: Única; 2 PDR; recupera PDR e, com Respiração de Recuperação recente, PDV e PDR. */
    forma({
        ordinal: 4,
        itemKey: 'tempo.4',
        name: 'Aquilo que nos Difere!',
        nameJp: 'Shi no Jikan - Watashitachi no Chigai wa Nanidesu ka!',
        sheet: `${FILE}:L89-L113`,
        maneuver: UNICA,
        unresolved: [
            'L94: limite de uma vez por combate.',
            'L98: ao ativar, recupera 1 PDR (a base vale sempre).',
            'L100: a parte extra exige Respiração de Recuperação com sucesso neste turno ou no anterior.',
            'L111: a recuperação respeita os máximos de PDV e PDR.',
            'L113: sem Respiração de Recuperação a ativação é permitida e concede só o primeiro PDR; a técnica segue utilizável para preparar a Sentença de Cronos.',
        ],
        levels: [
            nivel(1, 'L102;L93;L98;L100;L111;L113', 'recurso', {
                cost: { pdr: 2 },
                limits: { perCombat: 1 },
                resource: [
                    recurso('PDR', { target: 'self', gain: 1, when: 'uso', condition: 'base ao ativar (L98)' }),
                    recurso('PDV', {
                        target: 'self',
                        dice: '1d4',
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                    recurso('PDR', {
                        target: 'self',
                        gain: 1,
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                ],
            }),
            nivel(2, 'L104;L93;L98;L100;L111;L113', 'recurso', {
                cost: { pdr: 2 },
                limits: { perCombat: 1 },
                resource: [
                    recurso('PDR', { target: 'self', gain: 1, when: 'uso', condition: 'base ao ativar (L98)' }),
                    recurso('PDV', {
                        target: 'self',
                        dice: '1d4',
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                    recurso('PDR', {
                        target: 'self',
                        gain: 2,
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                ],
            }),
            nivel(3, 'L106;L93;L98;L100;L111;L113', 'recurso', {
                cost: { pdr: 2 },
                limits: { perCombat: 1 },
                resource: [
                    recurso('PDR', { target: 'self', gain: 1, when: 'uso', condition: 'base ao ativar (L98)' }),
                    recurso('PDV', {
                        target: 'self',
                        dice: '1d4',
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                    recurso('PDR', {
                        target: 'self',
                        gain: 3,
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                ],
            }),
            nivel(4, 'L108;L93;L98;L100;L111;L113', 'recurso', {
                cost: { pdr: 2 },
                limits: { perCombat: 1 },
                resource: [
                    recurso('PDR', { target: 'self', gain: 1, when: 'uso', condition: 'base ao ativar (L98)' }),
                    recurso('PDV', {
                        target: 'self',
                        dice: '1d4',
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                    recurso('PDR', {
                        target: 'self',
                        gain: 4,
                        when: 'uso',
                        condition: 'com Respiração de Recuperação com sucesso neste ou no turno anterior (L100)',
                    }),
                ],
            }),
        ],
    }),
    /* 5ª Hora - Efeito Borboleta: Reação; +2 defensivo; armazena parte do Kekkijutsu e devolve no início do próximo turno. */
    forma({
        ordinal: 5,
        itemKey: 'tempo.5',
        name: 'Efeito Borboleta',
        nameJp: 'Go no Jikan - Batafurai Kōka',
        sheet: `${FILE}:L115-L141`,
        maneuver: REACAO,
        unresolved: [
            'L122: contra ataque comum, +2 em Esquiva ou Bloqueio.',
            'L124-L126: contra Kekkijutsu, mesmo bônus; se a defesa for bem-sucedida, armazena parte da energia, devolvida no início do próximo turno se o praticante ficar a até 12 m.',
            'L137: o conjurador pode realizar a defesa normalmente permitida contra o dano devolvido.',
            'L139: não devolve condições, efeitos permanentes nem a totalidade do Kekkijutsu.',
            'L141: devolver um Kekkijutsu reduz em 2 PDR o custo da próxima Sentença de Cronos neste combate (sem acúmulo).',
        ],
        levels: [
            nivel(1, 'L128;L118;L120;L122;L124;L126;L137;L139', 'reacao-bloqueio', {
                cost: { pdr: 4 },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' }), buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
                damage: [dmg('1d6', { type: 'indefinido', scope: 'alvo', when: 'inicio-do-turno' })],
            }),
            nivel(2, 'L130;L118;L120;L122;L124;L126;L137;L139', 'reacao-bloqueio', {
                cost: { pdr: 4 },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' }), buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
                damage: [dmg('2d6', { type: 'indefinido', scope: 'alvo', when: 'inicio-do-turno' })],
            }),
            nivel(3, 'L132;L118;L120;L122;L124;L126;L137;L139', 'reacao-bloqueio', {
                cost: { pdr: 5 },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' }), buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
                damage: [dmg('3d6', { type: 'indefinido', scope: 'alvo', when: 'inicio-do-turno' })],
                range: { m: 3, target: 'aliado' },
                unresolved: ['L132: pode proteger um aliado a até 3 m.'],
            }),
            nivel(4, 'L134;L118;L120;L122;L124;L126;L137;L139', 'reacao-bloqueio', {
                cost: { pdr: 6 },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' }), buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
                damage: [dmg('4d6', { type: 'indefinido', scope: 'alvo', when: 'inicio-do-turno' })],
                range: { m: 6, target: 'aliado' },
                unresolved: ['L134: pode proteger um aliado a até 6 m.'],
            }),
        ],
    }),
    /* 6ª Hora - Fim de Temporada: Especial; amplifica o Ataque Padrão; VIT CD 10 + FDV; empurra 1,5 a 6 m em falha. */
    forma({
        ordinal: 6,
        itemKey: 'tempo.6',
        name: 'Fim de Temporada',
        nameJp: 'Roku no Jikan - Shīzun no Owari',
        sheet: `${FILE}:L143-L165`,
        maneuver: ESPECIAL,
        unresolved: [
            'L148: amplifica o próximo Ataque Padrão do turno, produzindo um impacto que pode afastar o inimigo.',
            'L163: uma resistência bem-sucedida impede o empurrão e a recuperação dos aliados.',
            'L165: a recuperação só pode ocorrer uma vez por combate para cada aliado.',
        ],
        levels: [
            nivel(1, 'L154;L148;L150;L152;L163', 'ataque-teste-alvo', {
                cost: { pdr: 2 },
                attack: { roll: 'nenhum' },
                push: 1.5,
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada' }),
            }),
            nivel(2, 'L156;L148;L150;L152;L163', 'ataque-teste-alvo', {
                cost: { pdr: 3 },
                attack: { roll: 'nenhum' },
                push: 3,
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada' }),
            }),
            nivel(3, 'L158;L148;L150;L152;L163;L165', 'ataque-teste-alvo', {
                cost: { pdr: 4 },
                attack: { roll: 'nenhum' },
                push: 4.5,
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 1,
                        when: 'falha-no-teste',
                        condition: 'um aliado libertado do alcance corpo a corpo (L158), uma vez por combate',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada' }),
            }),
            nivel(4, 'L160;L148;L150;L152;L163;L165', 'ataque-teste-alvo', {
                cost: { pdr: 4 },
                attack: { roll: 'nenhum' },
                push: 6,
                resource: [
                    recurso('PDR', {
                        target: 'aliado',
                        gain: 1,
                        when: 'falha-no-teste',
                        condition: 'até dois aliados libertados, 1 PDR cada, uma vez por combate (L160)',
                    }),
                ],
                test: teste('VIT', { base: 10, attrs: ['FDV'] }, { onSuccess: 'evita', onFail: 'nada' }),
            }),
        ],
    }),
    /* 7ª Hora - Atrasado: Especial; 3 PDR; bônus pelo relógio real no próximo Acerto e penalidade na defesa. */
    forma({
        ordinal: 7,
        itemKey: 'tempo.7',
        name: 'Atrasado',
        nameJp: 'Shichi no Jikan - Osoi',
        sheet: `${FILE}:L167-L190`,
        maneuver: ESPECIAL,
        unresolved: [
            'L171: custo fixo de 3 PDR para as quatro intensidades (a linha de custo é a mesma).',
            'L175-L183: o bônus vem do relógio real: último dígito dos minutos (máx. +2 no Nível 1; máx. +3, +4 e +5 nos Níveis 2 a 4); o contrato não lê o relógio.',
            'L186: recebe o valor no próximo Acerto neste turno; sofre penalidade equivalente na próxima Esquiva ou Bloqueio até o final do turno seguinte.',
            'L188: o horário é registrado na ativação; mudanças posteriores do relógio não alteram o bônus.',
            'L190: não pode acumular duas ativações da técnica.',
        ],
        levels: [
            nivel(1, 'L177;L171;L175;L186;L188;L190', 'texto', {
                unresolved: ['L177: bônus pelo relógio real (último dígito dos minutos, máx. +2); o contrato não lê relógio.'],
                cost: { pdr: 3 },
            }),
            nivel(2, 'L179;L171;L175;L186;L188;L190', 'texto', {
                unresolved: ['L179: dígito dos minutos ou primeiro dígito da hora, máx. +3; relógio sem campo.'],
                cost: { pdr: 3 },
            }),
            nivel(3, 'L181;L171;L175;L186;L188;L190', 'texto', {
                unresolved: ['L181: mesma escolha, máx. +4; relógio sem campo.'],
                cost: { pdr: 3 },
            }),
            nivel(4, 'L183;L171;L175;L186;L188;L190', 'texto', {
                unresolved: ['L183: mesma escolha, máx. +5; relógio sem campo.'],
                cost: { pdr: 3 },
            }),
        ],
    }),
    /* 8ª Hora - Vício do Relógio: Passiva; escolha permanente de uma mania; Níveis 3 e 4 podem gastar 2 PDR. */
    forma({
        ordinal: 8,
        itemKey: 'tempo.8',
        catalogId: 'tempo_08',
        name: 'Vício do Relógio',
        nameJp: 'Hachi no Jikan - Tokei Chūdoku',
        sheet: `${FILE}:L192-L220`,
        maneuver: PASSIVA,
        unresolved: [
            'L197: o praticante escolhe permanentemente uma das três manias; a escolha não pode ser substituída durante a campanha.',
            'L201-L203: Preferência por Pares: nos Níveis 1 e 2, uma vez por rodada, +1 em Esquiva com resultado natural ímpar; nos Níveis 3 e 4, gastar 2 PDR para +3.',
            'L208-L210: Preferência por Ímpares: nos Níveis 1 e 2, uma vez por rodada, +1 em teste de INT ou SAB com resultado natural par; nos Níveis 3 e 4, gastar 2 PDR para +3.',
            'L215-L217: Ver Horas Iguais: ao obter 11 natural em d20, repetir uma vez (Níveis 1 e 2); nos Níveis 3 e 4, após a repetição, gastar 2 PDR para repetir mais uma vez com o último resultado.',
            'L220: a mania não pode ser substituída por outra durante a campanha.',
        ],
        levels: [
            nivel(1, 'L208;L201;L197;L199;L213;L215;L220', 'texto', {
                unresolved: ['L201: manias Pares, Ímpares e Ver Horas Iguais (escolha permanente) e limites por rodada; sem campo de mania.'],
                choice: ['Preferência por Números Pares', 'Preferência por Números Ímpares', 'Ver Horas Iguais'],
            }),
            nivel(2, 'L208;L201;L197;L199;L213;L215;L220', 'texto', {
                unresolved: ['L201: manias e limites por rodada (Níveis 1 e 2); sem campo de mania.'],
                choice: ['Preferência por Números Pares', 'Preferência por Números Ímpares', 'Ver Horas Iguais'],
            }),
            nivel(3, 'L203;L197;L199;L210;L213;L217;L220', 'texto', {
                // L203 e L217: gastar 2 PDR é opcional, na rolagem. Modelado como custo opcional (não debitado na execução).
                cost: { pdr: 2, pdrCondition: 'opcional' },
                choice: ['Preferência por Números Pares', 'Preferência por Números Ímpares', 'Ver Horas Iguais'],
                unresolved: ['L203: gastar 2 PDR para receber +3 em vez de +1 (opcional, na rolagem): o gasto é escolhido na rolagem, não automatizado.'],
            }),
            nivel(4, 'L203;L197;L199;L210;L213;L217;L220', 'texto', {
                cost: { pdr: 2, pdrCondition: 'opcional' },
                choice: ['Preferência por Números Pares', 'Preferência por Números Ímpares', 'Ver Horas Iguais'],
                unresolved: ['L203: gastar 2 PDR para +3 em vez de +1; em Ver Horas Iguais, mais uma repetição por 2 PDR (L217): gasto opcional na rolagem, não automatizado.'],
            }),
        ],
    }),
    /* 9ª Hora - Ponteiro Quebrado: Ataque; corpo a corpo; sequência de golpes sem limite fixo; o primeiro erro encerra. */
    forma({
        ordinal: 9,
        itemKey: 'tempo.9',
        name: 'Ponteiro Quebrado',
        nameJp: 'Ku no Jikan - Kowareta Pointā',
        sheet: `${FILE}:L222-L250`,
        maneuver: ATAQUE,
        unresolved: [
            'L227: requisito de estar corpo a corpo com o inimigo.',
            'L231: cada ataque exige nova rolagem de Acerto; o primeiro não tem penalidade, o segundo −1, o terceiro −2, e assim por diante.',
            'L233: o primeiro erro encerra a técnica; não há limite fixo de ataques (a contagem de golpes não tem campo).',
            'L244: o Sangramento é aplicado só pelo primeiro golpe bem-sucedido da sequência.',
            'L248: a Exaustão e o Sangramento não se acumulam por golpes adicionais.',
            'L250: o custo é pago uma única vez na ativação.',
        ],
        levels: [
            nivel(1, 'L235;L225;L227;L231;L233;L250', 'ataque', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', perAttackRoll: true },
                damage: [dmg('', { attrs: ['DEX', 'CAR'], type: 'da-arma', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L237;L225;L227;L231;L233;L244;L250', 'ataque', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', perAttackRoll: true },
                damage: [dmg('', { attrs: ['DEX', 'CAR'], type: 'da-arma', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('sangramento', {
                        duration: { turns: 3, until: '' },
                        amountAttrs: ['FOR'],
                        condition: 'acerto',
                        once: true,
                    }),
                ],
            }),
            nivel(3, 'L239;L225;L227;L231;L233;L244;L246;L248;L250', 'ataque', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', perAttackRoll: true },
                damage: [dmg('', { attrs: ['DEX', 'CAR'], type: 'da-arma', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('sangramento', {
                        duration: { turns: 3, until: '' },
                        amountAttrs: ['FOR'],
                        condition: 'acerto',
                        once: true,
                    }),
                    status('exaustao', {
                        once: true,
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                    }),
                ],
            }),
            nivel(4, 'L241;L225;L227;L231;L233;L244;L246;L248;L250', 'ataque', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', perAttackRoll: true },
                damage: [dmg('', { attrs: ['DEX', 'CAR', 'FDV'], type: 'da-arma', scope: 'alvo', when: 'acerto' })],
                apply: [
                    status('sangramento', {
                        duration: { turns: 3, until: '' },
                        amountAttrs: ['FOR'],
                        condition: 'acerto',
                        once: true,
                    }),
                    status('exaustao', {
                        once: true,
                        duration: { turns: null, until: '' },
                        condition: 'acerto',
                        test: teste('VIT', { base: 10, attrs: ['DEX'] }, { onSuccess: 'evita', onFail: 'status' }),
                    }),
                ],
            }),
        ],
    }),
    /* 10ª Hora - Giro Contrário: Reação; +1 a +4 em Esquiva ou Bloqueio; declarada antes da rolagem inimiga. */
    forma({
        ordinal: 10,
        itemKey: 'tempo.10',
        name: 'Giro Contrário',
        nameJp: 'Jū no Jikan - Kauntāsupin',
        sheet: `${FILE}:L252-L270`,
        maneuver: REACAO,
        unresolved: [
            'L268: deve ser declarada antes da rolagem de Acerto inimiga.',
            'L270: afeta apenas um ataque e consome a Reação normal da rodada.',
        ],
        levels: [
            nivel(1, 'L259;L255;L257;L268;L270', 'reacao-bloqueio', {
                cost: { pdr: 1 },
                buff: [buff('bloqueio', 1, { target: 'self', duration: 'reacao' }), buff('esquiva', 1, { target: 'self', duration: 'reacao' })],
            }),
            nivel(2, 'L261;L255;L257;L268;L270', 'reacao-bloqueio', {
                cost: { pdr: 2 },
                buff: [buff('bloqueio', 2, { target: 'self', duration: 'reacao' }), buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
            }),
            nivel(3, 'L263;L255;L257;L268;L270', 'reacao-bloqueio', {
                cost: { pdr: 3 },
                buff: [buff('bloqueio', 3, { target: 'self', duration: 'reacao' }), buff('esquiva', 3, { target: 'self', duration: 'reacao' })],
            }),
            nivel(4, 'L265;L255;L257;L268;L270', 'reacao-bloqueio', {
                cost: { pdr: 4 },
                buff: [buff('bloqueio', 4, { target: 'self', duration: 'reacao' }), buff('esquiva', 4, { target: 'self', duration: 'reacao' })],
            }),
        ],
    }),
    /* 11ª Hora - Translocação de Kairós: Movimento; Nível 1 indisponível; deslocamento de 5/10/15 m sem Ataque de Oportunidade. */
    forma({
        ordinal: 11,
        itemKey: 'tempo.11',
        name: 'Translocação de Kairós',
        nameJp: "Jū Ichi no Jikan - Kairosu Ten-za",
        sheet: `${FILE}:L272-L288`,
        maneuver: MOVIMENTO,
        unresolved: [
            'L288: a técnica não atravessa obstáculos sólidos, não concede teletransporte verdadeiro e não cria ações adicionais.',
        ],
        levels: [
            gap(1, 'L279;L275;L277'),
            nivel(2, 'L281;L275;L277;L288', 'texto', {
                unresolved: ['L281: +5 m de deslocamento e sem Ataque de Oportunidade provocado pelo movimento (o deslocamento está em `move`; a utilidade não tem buff nem recurso).'],
                cost: { pdr: 3 },
                move: { distance: 5, noOA: true },
            }),
            nivel(3, 'L283;L275;L277;L288', 'utilidade', {
                cost: { pdr: 4 },
                move: { distance: 10, noOA: true },
                buff: [buff('esquiva', 1, { target: 'self', duration: 'turno', turns: 1 })],
            }),
            nivel(4, 'L285;L275;L277;L288', 'utilidade', {
                cost: { pdr: 5 },
                move: { distance: 15, noOA: true },
                buff: [buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 1 })],
            }),
        ],
    }),
    /* 12ª Hora - Sentença de Cronos: Completa; requer Nível 2 e as 11 Horas no combate; bônus defensivos e de acerto. */
    forma({
        ordinal: 12,
        itemKey: 'tempo.12',
        name: 'Sentença de Cronos',
        nameJp: 'Jū Ni no Jikan - Kuronosu no Senkoku',
        sheet: `${FILE}:L290-L325`,
        maneuver: COMPLETA,
        unresolved: [
            'L298: para ativá-la, precisa ter usado as outras 11 Horas ao menos uma vez no mesmo combate (requisito de recurso `horas-usadas`, ver recursos-tempo.md).',
            'L311-L317 (Projeção do Tempo): gastar a Ação Especial e 2 PDR para compartilhar bônus defensivos com aliado a até 9 m; FDV CD 12; sucesso dá o bônus até o final do próximo turno do aliado; duas projeções por ativação.',
            'L319-L323 (Sinergia com a Luz): durante a ativação, um aliado da Respiração da Luz pode gastar 5 PDR para +1 em Esquiva e Acerto por 3 turnos; um aliado por ativação.',
            'L325: não pode ser usada de novo antes de um Descanso Longo.',
        ],
        levels: [
            gap(1, 'L300;L293;L294;L298'),
            nivel(2, 'L302;L293;L294;L298;L317', 'utilidade', {
                cost: { pdr: 10 },
                buff: [
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 3 }),
                ],
                requires: [
                    { kind: 'nivel-respiracao', value: '2' },
                    { kind: 'recurso-minimo', value: 'horas-usadas:11' },
                ],
            }),
            nivel(3, 'L304;L293;L294;L298;L317', 'utilidade', {
                cost: { pdr: 12 },
                buff: [
                    buff('esquiva', 2, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('bloqueio', 2, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('acerto', 2, { target: 'self', duration: 'turno', turns: 3 }),
                ],
                requires: [
                    { kind: 'nivel-respiracao', value: '2' },
                    { kind: 'recurso-minimo', value: 'horas-usadas:11' },
                ],
            }),
            nivel(4, 'L306;L293;L294;L298;L317', 'utilidade', {
                cost: { pdr: 16 },
                buff: [
                    buff('esquiva', 3, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('bloqueio', 3, { target: 'self', duration: 'turno', turns: 3 }),
                    buff('acerto', 3, { target: 'self', duration: 'turno', turns: 3 }),
                ],
                requires: [
                    { kind: 'nivel-respiracao', value: '2' },
                    { kind: 'recurso-minimo', value: 'horas-usadas:11' },
                ],
                unresolved: ['L306: Vantagem em uma rolagem de Acerto ou Defesa durante a duração (sem campo de Vantagem por rolagem escolhida).'],
            }),
        ],
    }),
];
export const COMBOS = [];
