/**
 * Respiração do Eclipse, transcrita a partir de plans/docs-sistema/03 - Respirações/Respiração do Eclipse.md (fase 3b).
 * Cada nível traz `src` (linhas da ficha; a primeira é a linha do próprio nível). Dados e PDR só entram nas linhas do
 * próprio nível. União Solar-Lunar amplifica técnica de aliado (escolha por nível: `texto` com `choice`). O Eclipse
 * Verdadeiro tem duas Variações (Lunar e Solar), cada uma um Item próprio com o mesmo groupKey. A Transformação
 * Demoníaca é evento excepcional autorizado pelo Mestre: passiva do tipo regra, sem mecânica automática.
 */
import { buff, dmg, forma, manobra, nivel, passiva, status, teste } from './base.mjs';
export const KEY = 'eclipse';
export const FILE = 'Respiração do Eclipse.md';
/** Linhas que não viram Item: frontmatter, introdução e poema (título exato da ficha), e o fecho da Respiração. */
export const LORE = Object.freeze([
    {
        from: 1,
        to: 38,
        kind: 'frontmatter',
        title: 'Frontmatter, introdução, poema e estrutura da Respiração do Eclipse',
    },
    {
        from: 527,
        to: 539,
        kind: 'notas',
        title: 'Identidade da Respiração do Eclipse',
    },
]);
const REACAO = manobra('Reação', 'one', ['reação']);
const ATAQUE = manobra('Ataque', 'one', ['ataque']);
const UNICA = manobra('Única', 'one', ['única']);
const COMPLETA = manobra('Completa', 'one', ['completa']);
/* ------------------------------------------------------------------ passivas */
export const PASSIVAS = [
    passiva({
        name: 'Conceptáculo Penumbral',
        sheet: `${FILE}:L133-L175`,
        kind: 'passiva',
        order: 1,
        src: 'L135;L137;L141;L143;L147;L151;L155;L161;L165;L167;L169;L171;L173;L175',
        unresolved: [
            'L137: uma vez por utilização da Luz e Sombra, escolhe um aliado a até 9 m cuja Respiração pertença a uma árvore; esse aliado recebe o benefício da árvore.',
            'L143 (Água, Corrente Harmônica): +2 m de Deslocamento até o final do próximo turno do aliado.',
            'L147 (Chamas, Brasas do Crepúsculo): +2 pontos temporários de Esquentar Arma, se usar essa mecânica; somem ao final do próximo turno.',
            'L151 (Pedra, Guarda da Penumbra): +1 na próxima rolagem de Bloqueio até o final do próximo turno.',
            'L155 (Trovão, Descarga Crepuscular): pode pagar 2 PDR adicionais para +1d4 Trovejante ao próximo ataque bem-sucedido, até o final do próximo turno; aplica-se só após o acerto.',
            'L161 (Vento, Corte da Lua Oculta): o próximo ataque bem-sucedido do aliado pode aplicar Sangramento de 1d4 por 1 turno.',
            'L165-L175: um aliado por utilização da Luz e Sombra; uma vez por rodada por aliado; sem acúmulo do mesmo efeito; sem ações adicionais; não altera a árvore; não gera acúmulos que a técnica não geraria.',
        ],
    }),
    passiva({
        name: 'Transformação Demoníaca (evento excepcional)',
        sheet: `${FILE}:L440-L469`,
        kind: 'regra',
        order: 2,
        src: 'L442;L444;L446;L452;L454;L456;L458;L460;L462;L464;L467;L469',
        unresolved: [
            'L442-L444: não é efeito automático da técnica; depende de autorização expressa do Mestre.',
            'L446: se o praticante for reduzido a 0 PDV durante o Eclipse Solar, o Mestre pode autorizar um evento excepcional.',
            'L452-L464: condições: estar sob o Eclipse Solar ao chegar a 0 PDV; a tentativa não substitui os testes de morte; não concede poderes, regeneração ou ações de Oni de graça; regras de Transformação Demoníaca da campanha valem; se não houver capacidade definida, o Mestre define os requisitos antes; se negada, vale a queda a 0 PDV normal.',
            'L467: limite de uma manifestação excepcional por personagem, por combate; quem já tem Transformação Demoníaca segue as regras próprias dela.',
        ],
    }),
    passiva({
        name: 'Regras Gerais da Respiração do Eclipse',
        sheet: `${FILE}:L473-L525`,
        kind: 'regra',
        order: 3,
        src: 'L477;L479;L481;L483;L485;L489;L491;L493;L495;L499;L501;L503;L507;L509;L511;L515;L517;L519;L521;L523;L525',
        unresolved: [
            'L477-L485: a União Solar-Lunar e o Pseudo-Anoitecer usam a Reação; Luz e Sombra usa Ação de Ataque; Eclipse Escaldante usa Ação Única; Eclipse Verdadeiro usa Ação Completa só na ativação; nenhuma Forma concede Ação Única adicional.',
            'L489-L495: dados adicionais de amplificação valem uma vez por efeito; ampliar uma técnica não concede novos efeitos de contato, Marcas, Sangramentos ou status; Acertos Críticos não geram ataques adicionais.',
            'L499: bônus de Acerto ou Defesa da própria Respiração não passam de +2 na mesma rolagem, salvo quando a Forma disser outro valor.',
            'L501-L503: uma União Solar-Lunar não amplia outra, nem o Eclipse Verdadeiro; ativações repetidas não acumulam bônus.',
            'L507-L511: Supressão (impede Kekkijutsus) é diferente da condição Suprimido; Eclipse Escaldante aplica Supressão.',
            'L515-L525: o Eclipse Verdadeiro dura três turnos do praticante (incluindo a ativação); as fases avançam no início de cada turno; somente um Eclipse ativo por praticante; não gera luz solar verdadeira.',
        ],
    }),
];
/* ------------------------------------------------------------------ Formas */
export const FORMAS = [
    /* 1ª União Solar-Lunar: Reação; amplifica um efeito de técnica de aliado a até 9 m; a escolha é por nível. */
    forma({
        ordinal: 1,
        itemKey: 'eclipse.1',
        name: 'União Solar-Lunar',
        nameJp: 'Ichi no Kata - Jitsugetsu Ittai',
        sheet: `${FILE}:L42-L96`,
        maneuver: REACAO,
        unresolved: [
            'L54: a amplificação é declarada antes da rolagem correspondente; o aliado paga o custo da própria técnica, o praticante paga só o da União.',
            'L72-L78: dano e cura adicionais valem para um só alvo; o bônus de Acerto ou Defesa vale uma vez; o prolongamento não funciona com Atordoamento, Supressão, Paralisia, Silenciado ou efeitos que impeçam ações.',
            'L82-L96: uma categoria de amplificação por ativação; dados adicionais uma única vez por técnica; não multiplica dados originais, atributos nem Acerto Crítico; não concede ações; não amplia técnicas de aumento permanente.',
        ],
        levels: [
            nivel(1, 'L62;L60;L72;L74;L76;L78;L82', 'texto', {
                cost: { pdr: 2 },
                choice: [
                    '+1d4 de dano',
                    '+1d4 de cura',
                    '+1 em Acerto ou Defesa',
                    '+1 na CD de efeito negativo resistível',
                ],
                unresolved: [
                    'L62: escolha uma amplificação: +1d4 de dano, +1d4 de cura, +1 em uma rolagem de Acerto ou Defesa beneficiada, ou +1 na CD de efeito negativo resistível (dados e bônus assumidos só como escolha).',
                ],
            }),
            nivel(2, 'L64;L60;L72;L74;L76;L78;L82', 'texto', {
                cost: { pdr: 3 },
                choice: [
                    '+1d6 de dano',
                    '+1d6 de cura',
                    '+2 em Acerto ou Defesa',
                    '+1 na CD de efeito negativo resistível',
                ],
                unresolved: [
                    'L64: dados adicionais sobem para 1d6; amplificação de Acerto ou Defesa sobe para +2; amplificação de CD permanece +1.',
                ],
            }),
            nivel(3, 'L66;L60;L72;L74;L76;L78;L82', 'texto', {
                cost: { pdr: 4 },
                choice: [
                    '+2d4 de dano',
                    '+2d4 de cura',
                    '+2 em Acerto ou Defesa',
                    '+1 na CD ou prolongar 1 turno efeito negativo não incapacitante',
                ],
                unresolved: [
                    'L66: dados adicionais sobem para 2d4; mantém +2 em Acerto ou Defesa; em vez de CD, pode prolongar em 1 turno um efeito negativo não incapacitante com duração definida.',
                ],
            }),
            nivel(4, 'L68;L60;L72;L74;L76;L78;L82', 'texto', {
                cost: { pdr: 5 },
                choice: [
                    '+2d6 de dano',
                    '+2d6 de cura',
                    '+2 em Acerto ou Defesa',
                    '+2 na CD ou prolongar 1 turno efeito negativo não incapacitante',
                ],
                unresolved: [
                    'L68: dados adicionais sobem para 2d6; mantém +2 em Acerto ou Defesa; amplificação de CD sobe para +2, ou prolonga 1 turno.',
                ],
            }),
        ],
    }),
    /* 2ª Luz e Sombra: Ataque; dois cortes com Acerto próprio; 6 m (Níveis 1-2) ou 9 m (Níveis 3-4). */
    forma({
        ordinal: 2,
        itemKey: 'eclipse.2',
        name: 'Luz e Sombra',
        nameJp: 'Ni no Kata - Meian',
        sheet: `${FILE}:L101-L131`,
        maneuver: ATAQUE,
        unresolved: [
            'L123: cada corte tem rolagem de Acerto própria e pode atingir o mesmo inimigo ou outro alvo.',
            'L127: os dois cortes fazem parte de uma única Ação de Ataque.',
            'L129: danos calculados separadamente, respeitando Defesa e Redução de Dano de cada alvo.',
            'L131: os cortes não atravessam obstáculos sólidos.',
        ],
        levels: [
            nivel(1, 'L113;L105;L107;L121;L125;L127;L129;L131', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 2 },
                range: { m: 6, target: 'inimigo' },
                damage: [dmg('2d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(2, 'L115;L105;L107;L121;L125;L127;L129;L131', 'ataque-multiplo', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', count: 2 },
                range: { m: 6, target: 'inimigo' },
                damage: [dmg('2d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(3, 'L117;L105;L107;L121;L125;L127;L129;L131', 'ataque-multiplo', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', count: 2 },
                range: { m: 9, target: 'inimigo' },
                damage: [dmg('3d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
            nivel(4, 'L119;L105;L107;L121;L125;L127;L129;L131', 'ataque-multiplo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', count: 2 },
                range: { m: 9, target: 'inimigo' },
                damage: [dmg('3d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
            }),
        ],
    }),
    /* 3ª Pseudo-Anoitecer: Reação; Contracorte ou Esquiva do Anoitecer; proteção de aliados por distância. */
    forma({
        ordinal: 3,
        itemKey: 'eclipse.3',
        name: 'Pseudo-Anoitecer',
        nameJp: 'San no Kata - Nisegure',
        sheet: `${FILE}:L180-L230`,
        maneuver: REACAO,
        unresolved: [
            'L190-L198 (Contracorte Penumbral): rolagem de Acerto contra o Acerto do inimigo; se superior, o ataque é interceptado e não causa dano ao alvo protegido; só contra ataques físicos bloqueáveis.',
            'L200-L204 (Esquiva do Anoitecer): bônus de Esquiva contra o ataque que provocou a Reação, em si mesmo ou em aliado conforme o Nível.',
            'L216-L230: exige Reação disponível; uma interceptação por rodada; o Contracorte não funciona contra ataques em área, Kekkijutsus sem trajetória física nem ataques que não permitam Bloqueio; Esquiva não vale contra ataques de impossibilidade de Esquiva; dano do Contracorte não usa os dados da arma inimiga.',
        ],
        levels: [
            nivel(1, 'L208;L186;L190;L200;L206', 'texto', {
                cost: { pdr: 3 },
                choice: ['Contracorte contra o ataque direcionado a si', '+2 em Esquiva contra esse ataque'],
                unresolved: [
                    'L208: Contracorte contra ataque direcionado a si mesmo, ou +2 em Esquiva contra esse ataque (escolha).',
                ],
            }),
            nivel(2, 'L210;L186;L190;L200;L206;L216', 'reacao-contra-ataque', {
                cost: { pdr: 4 },
                damage: [dmg('1d4', { type: 'Cortante', scope: 'contra-ataque', when: 'sucesso-no-teste' })],
                buff: [buff('esquiva', 2, { target: 'self', duration: 'reacao' })],
                range: { m: 2, target: 'aliado' },
                unresolved: [
                    'L210: proteção de aliado a até 2 m; a Esquiva segue com +2; o dano de 1d4 Cortante vale só para o Contracorte bem-sucedido contra inimigo adjacente.',
                ],
            }),
            nivel(3, 'L212;L210;L186;L190;L200;L206;L216', 'reacao-contra-ataque', {
                cost: { pdr: 5 },
                damage: [dmg('1d4', { type: 'Cortante', scope: 'contra-ataque', when: 'sucesso-no-teste' })],
                buff: [buff('esquiva', 3, { target: 'self', duration: 'reacao' })],
                range: { m: 2, target: 'aliado' },
                unresolved: [
                    'L212: o bônus de Esquiva sobe para +3; mantém o Contracorte de 1d4 Cortante do N2 (L210); em ataque em área que permita Esquiva, +2 em Esquiva a um segundo aliado a até 2 m dentro da área: sem campo de área.',
                ],
            }),
            nivel(4, 'L214;L186;L190;L200;L206;L216', 'reacao-contra-ataque', {
                cost: { pdr: 6 },
                damage: [dmg('1d6', { type: 'Cortante', scope: 'contra-ataque', when: 'sucesso-no-teste' })],
                buff: [buff('esquiva', 4, { target: 'self', duration: 'reacao' })],
                range: { m: 3, target: 'aliado' },
                unresolved: [
                    'L214: bônus de Esquiva +4; alcance de proteção de aliados 3 m; dano do Contracorte bem-sucedido 1d6 Cortante.',
                ],
            }),
        ],
    }),
    /* 4ª Eclipse Escaldante: Única; até 3 ou 4 golpes contra um alvo; Supressão de Kekkijutsu (Níveis 1 e 2 com 2 golpes acertados). */
    forma({
        ordinal: 4,
        itemKey: 'eclipse.4',
        name: 'Eclipse Escaldante',
        nameJp: 'Shi no Kata - Shakunetsu no Nisshoku',
        sheet: `${FILE}:L235-L287`,
        maneuver: UNICA,
        unresolved: [
            'L249-L255: o número de golpes é "até" o indicado; a quantidade efetiva não tem campo no contrato (o máximo fica em `count`).',
            'L259-L261: cada golpe exige Acerto contra a Defesa do alvo; o dano indicado já é o de cada golpe, sem somar o dano normal da arma.',
            'L263: os golpes são contra um único alvo ao alcance da arma.',
            'L265-L273: Supressão impede o uso de Kekkijutsus durante o efeito; dura até o final do próximo turno do inimigo (proximo-turno); no Nível 4, a falha no FDV pode estender até o fim do segundo turno.',
            'L277-L287: Acertos Críticos não geram golpes adicionais; efeitos de contato só uma vez por execução; Supressões não acumulam duração; a duração estendida não se repete no mesmo combate contra o mesmo inimigo.',
        ],
        levels: [
            nivel(1, 'L249;L247;L259;L267;L269;L277', 'ataque-multiplo', {
                cost: { pdr: 3 },
                attack: { roll: 'acerto', count: 3 },
                damage: [dmg('1d4', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('supressao_kekkijutsu', { duration: { turns: null, until: 'proximo-turno' }, condition: 'dois-acertos-no-alvo' })],
            }),
            nivel(2, 'L251;L247;L259;L267;L269;L277', 'ataque-multiplo', {
                cost: { pdr: 4 },
                attack: { roll: 'acerto', count: 3 },
                damage: [dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                apply: [status('supressao_kekkijutsu', { duration: { turns: null, until: 'proximo-turno' }, condition: 'dois-acertos-no-alvo' })],
            }),
            nivel(3, 'L253;L247;L259;L267;L269;L277', 'ataque-multiplo', {
                cost: { pdr: 5 },
                attack: { roll: 'acerto', count: 4 },
                damage: [dmg('1d6', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                unresolved: ['L253: a Supressão exige 3 golpes acertados (minimoGolpesEclipse em module/core/status-rules.mjs); não há condição de três acertos no contrato, então o status não é tipado neste nível.'],
            }),
            nivel(4, 'L255;L247;L259;L267;L269;L271;L277', 'ataque-multiplo', {
                cost: { pdr: 6 },
                attack: { roll: 'acerto', count: 4 },
                damage: [dmg('1d8', { type: 'Cortante', scope: 'alvo', when: 'acerto' })],
                test: teste('FDV', { base: 10, attrs: ['FDV'] }, { onSuccess: 'nada', onFail: 'status' }),
                unresolved: ['L255: a Supressão exige 3 golpes acertados (sem condição tipada); no FDV CD 10 + FDV, falha estende o efeito para 2 turnos (teste em test; a extensão não tem campo de duração).'],
            }),
        ],
    }),
    /* 5ª Eclipse Verdadeiro: Completa; Variações Lunar e Solar; área de 6 m ou 9 m; 3 turnos; uma vez por combate. */
    forma({
        ordinal: 5,
        itemKey: 'eclipse.5.1',
        groupKey: 'eclipse.5',
        variantLabel: 'Eclipse Lunar',
        name: 'Eclipse Verdadeiro',
        nameJp: 'Go no Kata - Shin no Nisshoku',
        sheet: `${FILE}:L292-L379`,
        maneuver: COMPLETA,
        unresolved: [
            'L302-L304: a escolha Eclipse Lunar ou Solar vale por toda a duração; a Variação Lunar está nesta Forma.',
            'L330-L340 (1ª fase, Anular, turno da ativação): cada beneficiado reduz em 1 PDR o custo da próxima técnica de Respiração nesta fase (mínimo 1 PDR); uma vez por personagem.',
            'L344-L350 (2ª fase, Parcial): +1 na próxima Esquiva ou Bloqueio antes da 3ª fase; termina após a rolagem.',
            'L354-L364 (3ª fase, Completa): Ultra-Combo Lunar com um aliado beneficiado, que gasta Reação e 2 PDR para um Ataque Padrão; Nível 4: +1 em Acerto.',
            'L366-L378: somente um aliado no ataque coordenado; não substitui o Ataque Padrão por técnica; não concede ações; não se repete na mesma manifestação; não altera o Ultra-Combo das regras gerais.',
            'L308-L320: área de 6 m (Nível 1) ou 9 m (Níveis 2-4); aliados escolhidos na ativação precisam permanecer na área; duração de 3 turnos do praticante; uma utilização por combate.',
        ],
        levels: [
            nivel(1, 'L308;L298;L300;L316;L318;L320;L330;L344;L354;L366', 'texto', {
                unresolved: ['L308-L320: área de 6 m ou 9 m, aliados escolhidos na ativação e 3 turnos do praticante; uma vez por combate (área de duração por fase sem campo).'],
                cost: { pdr: 6 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: 1, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(2, 'L310;L298;L300;L316;L318;L320;L330;L344;L354;L366', 'texto', {
                unresolved: ['L310-L320: área de 9 m, até 2 aliados escolhidos na ativação, 3 turnos e uma vez por combate (sem campo de área de duração por fase).'],
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 2, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(3, 'L312;L298;L300;L316;L318;L320;L330;L344;L354;L366', 'texto', {
                unresolved: ['L312-L320: área de 9 m, até 3 aliados escolhidos na ativação, 3 turnos e uma vez por combate (sem campo de área de duração por fase).'],
                cost: { pdr: 8 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 3, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(4, 'L314;L298;L300;L316;L318;L320;L330;L354;L364;L366', 'texto', {
                cost: { pdr: 9 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 3, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
                unresolved: [
                    'L314: fortalece a terceira fase da manifestação escolhida; no Nível 4 o ataque coordenado do aliado recebe +1 em Acerto (L364).',
                ],
            }),
        ],
    }),
    forma({
        ordinal: 5,
        itemKey: 'eclipse.5.2',
        groupKey: 'eclipse.5',
        variantLabel: 'Eclipse Solar',
        name: 'Eclipse Verdadeiro',
        nameJp: 'Go no Kata - Shin no Nisshoku',
        sheet: `${FILE}:L292-L437`,
        maneuver: COMPLETA,
        unresolved: [
            'L302-L304: a escolha Eclipse Lunar ou Solar vale por toda a duração; a Variação Solar está nesta Forma.',
            'L389-L397 (1ª fase, Anular): +1 em Acerto no próximo ataque de cada beneficiado nesta fase; manifestação visual, sem luz solar verdadeira.',
            'L401-L407 (2ª fase, Parcial): o primeiro ataque bem-sucedido de cada beneficiado nesta fase recebe +1d4 de Dano Cortante, uma vez por personagem.',
            'L411-L419 (3ª fase, Completa): o primeiro ataque bem-sucedido de cada beneficiado recebe +1d6 de Dano Cortante (Nível 4: +1d8); não multiplicado, uma vez por personagem.',
            'L421-L435: não causa dano solar verdadeiro aos Onis; não amplia margem de Acerto Crítico; não concede imunidade a Kekkijutsus; não remove PDR; não concede ações; os dados da 2ª e 3ª fases não se acumulam.',
            'L308-L320: área de 6 m (Nível 1) ou 9 m (Níveis 2-4); aliados escolhidos na ativação precisam permanecer na área; duração de 3 turnos do praticante; uma utilização por combate.',
        ],
        levels: [
            nivel(1, 'L308;L298;L300;L316;L318;L320;L389;L401;L411;L421', 'texto', {
                unresolved: ['L308-L320: área de 6 m ou 9 m, aliados escolhidos na ativação e 3 turnos do praticante; uma vez por combate (área de duração por fase sem campo).'],
                cost: { pdr: 6 },
                area: { shape: 'circulo', radius: 6, length: null, maxTargets: 1, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(2, 'L310;L298;L300;L316;L318;L320;L389;L401;L411;L421', 'texto', {
                unresolved: ['L310-L320: área de 9 m, até 2 aliados escolhidos na ativação, 3 turnos e uma vez por combate (sem campo de área de duração por fase).'],
                cost: { pdr: 7 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 2, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(3, 'L312;L298;L300;L316;L318;L320;L389;L401;L411;L421', 'texto', {
                unresolved: ['L312-L320: área de 9 m, até 3 aliados escolhidos na ativação, 3 turnos e uma vez por combate (sem campo de área de duração por fase).'],
                cost: { pdr: 8 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 3, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
            }),
            nivel(4, 'L314;L298;L300;L316;L318;L320;L389;L401;L421', 'texto', {
                cost: { pdr: 9 },
                area: { shape: 'circulo', radius: 9, length: null, maxTargets: 3, includesAllies: true, turns: 3 },
                limits: { perCombat: 1 },
                unresolved: [
                    'L417: no Nível 4 o dano Cortante da 3ª fase sobe para +1d8 (a Forma não tem campo de dano por fase; o dado fica aqui).',
                ],
            }),
        ],
    }),
];
export const COMBOS = [];
