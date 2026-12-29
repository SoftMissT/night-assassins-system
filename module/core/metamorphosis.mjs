/**
 * Metamorfose (Julgamento do Sangue), regras puras da fonte
 * `plans/docs-sistema/11 - Onis e Kekkijutsu/Metamorfose_Julgamento_do_Sangue_Night_Assassins.md`, seções 2 a 7.
 * Os textos de referência vêm de `catalogs/oni-progression.json` (chave `metamorphosis`); aqui ficam só as
 * regras que a ficha executa. Sem Foundry: testável com `node --test`.
 */
/** Caminhos válidos (seção 2). Força e Destreza não servem para o ritual. */
export const METAMORPHOSIS_PATHS = Object.freeze([
    {
        id: 'vit',
        attr: 'vit',
        label: 'Corpo',
        full: 'Vitalidade (VIT)',
    },
    {
        id: 'int',
        attr: 'int',
        label: 'Razão',
        full: 'Inteligência (INT)',
    },
    {
        id: 'sab',
        attr: 'sab',
        label: 'Instinto',
        full: 'Sabedoria (SAB)',
    },
    {
        id: 'car',
        attr: 'car',
        label: 'Presença',
        full: 'Carisma (CAR)',
    },
    {
        id: 'fdv',
        attr: 'fdv',
        label: 'Âncora',
        full: 'Força de Vontade (FDV)',
    },
]);
/** Modificador do Sangue recebido (seção 4). */
export const BLOOD_SOURCES = Object.freeze([
    {
        id: 'comum',
        label: 'Oni comum ou fraco',
        modifier: 0,
    },
    {
        id: 'oni_5_8',
        label: 'Oni de nível 5–8',
        modifier: 1,
    },
    {
        id: 'lua_inferior',
        label: 'Lua Inferior / Oni nível 9–12',
        modifier: 2,
    },
    {
        id: 'lua_minguante',
        label: 'Lua Minguante / Oni nível 13–16',
        modifier: 4,
    },
    {
        id: 'lua_superior',
        label: 'Lua Superior / Oni nível 17–19',
        modifier: 5,
    },
    {
        id: 'progenitor',
        label: 'Progenitor / Mega Boss nível 20',
        modifier: 8,
    },
]);
/** O ritual são exatamente 3 testes consecutivos (seção 3). */
export const RITUAL_TESTS = 3;
/** Teste de Estabilidade (seção 7.3): 1d20 + FDV, CD 15. Falha gera Frenesi de 1 rodada. */
export const STABILITY = Object.freeze({
    attr: 'fdv',
    cd: 15,
});
/** Compulsões do resultado A Cicatriz, 2 sucessos (seção 7.2). `cd` é o teste de FDV para resistir. */
export const COMPULSIONS = Object.freeze([
    {
        id: 'fome_de_sangue',
        name: 'Fome de Sangue',
        cd: 13,
        effect: 'ao ver humano ferido, teste FDV CD 13 ou perde a Ação Única tentando se controlar',
    },
    {
        id: 'nome_humano',
        name: 'Nome Humano',
        cd: 12,
        effect: 'ao ouvir seu nome antigo, teste FDV CD 12 ou fica Distraído por 1 rodada',
    },
    {
        id: 'crueldade_ritual',
        name: 'Crueldade Ritual',
        cd: 13,
        effect: 'quando puder finalizar um inimigo indefeso, teste FDV CD 13 para não prolongar o sofrimento',
    },
    {
        id: 'obediencia_ao_sangue',
        name: 'Obediência ao Sangue',
        cd: 14,
        effect: 'diante de Oni superior, teste FDV CD 14 para contrariar ordem direta',
    },
    {
        id: 'protecao_corrompida',
        name: 'Proteção Corrompida',
        cd: 13,
        effect: 'hesita contra alguém que lembre sua antiga âncora; teste FDV CD 13 ou sofre Desvantagem no primeiro ataque contra esse alvo',
    },
    {
        id: 'vaidade_demoniaca',
        name: 'Vaidade Demoníaca',
        cd: 13,
        effect: 'quando for humilhado publicamente, teste FDV CD 13 ou prioriza quem o insultou',
    },
    {
        id: 'caca_seletiva',
        name: 'Caça Seletiva',
        cd: 14,
        effect: 'escolhe um tipo de vítima; ao encontrá-la, teste FDV CD 14 para não abandonar outro objetivo',
    },
]);
const clampLevel = (level) => Math.max(1, Math.min(20, Math.trunc(Number(level)) || 1));
/** Modificador do Sangue pelo id da fonte. Id desconhecido vale 0 (Oni comum). */
export function bloodModifier(sourceId) {
    return BLOOD_SOURCES.find((s) => s.id === sourceId)?.modifier ?? 0;
}
/** CD = 12 + metade do nível arredondada para cima + Modificador do Sangue (seção 4). */
export function metamorphosisCd(level, sourceId) {
    return 12 + Math.ceil(clampLevel(level) / 2) + bloodModifier(sourceId);
}
/**
 * Sucessos e falhas de um teste do ritual (seções 3 e 5). 20 natural conta 2 sucessos no mesmo teste; 1 natural
 * conta 2 falhas. Fora disso, o total se compara com a CD (igual ou maior vence).
 */
export function ritualTestResult({ total, natural, cd }) {
    if (natural === 20)
        return {
            successes: 2,
            failures: 0,
        };
    if (natural === 1)
        return {
            successes: 0,
            failures: 2,
        };
    return Number(total) >= Number(cd)
        ? {
              successes: 1,
              failures: 0,
          }
        : {
              successes: 0,
              failures: 1,
          };
}
/**
 * Soma um teste aos contadores do ritual. O número de testes para em RITUAL_TESTS, e sucessos param em 3: o
 * resultado máximo é Domínio Perfeito (seção 7), e o schema guarda até 3.
 */
export function applyRitualTest(counters, result) {
    const tests = Math.min(RITUAL_TESTS, (Number(counters?.tests) || 0) + 1);
    const successes = Math.min(3, (Number(counters?.successes) || 0) + result.successes);
    const failures = Math.min(3, (Number(counters?.failures) || 0) + result.failures);
    return {
        tests,
        successes,
        failures,
    };
}
/** Resultado final pelos sucessos somados (seção 7). Só vale quando os 3 testes foram feitos. */
export function ritualOutcome(successes) {
    const s = Math.max(0, Math.trunc(Number(successes)) || 0);
    if (s >= 3)
        return {
            id: 'dominio_perfeito',
            title: 'Domínio Perfeito',
            resultado: 'Oni consciente',
        };
    if (s === 2)
        return {
            id: 'cicatriz',
            title: 'A Cicatriz',
            resultado: 'Oni consciente com compulsão',
        };
    if (s === 1)
        return {
            id: 'besta_acorrentada',
            title: 'A Besta Acorrentada',
            resultado: 'Oni Instável',
        };
    return {
        id: 'colapso_do_ego',
        title: 'Colapso do Ego',
        resultado: 'Oni Selvagem NPC; ficha encerrada',
    };
}
/**
 * Nível do personagem que entra na CD (fonte §4: "nível do personagem"). Para um Exterminador Corrompido é o nível no
 * momento da queda (`fallLevel`, a mesma regra da PDV e da PDK da Origem). Sem nível de queda gravado, vale o nível do
 * Oni; esse fallback fica como pendência no relatório, sem regra inventada.
 */
export function ritualCharacterLevel({ level, fallLevel } = {}) {
    const fall = Math.trunc(Number(fallLevel) || 0);
    if (fall >= 1)
        return {
            level: clampLevel(fall),
            source: 'queda',
        };
    return {
        level: clampLevel(level),
        source: 'oni',
    };
}
/**
 * Testes já feitos do ritual. Fichas antigas guardam só sucessos e falhas (o contador `tests` veio depois): sem ele,
 * deriva pela soma. A soma é exata sem natural 20 ou 1, porque cada teste grava 1 contagem; com natural, cada teste
 * grava 2, e o valor é uma estimativa por cima.
 */
export function ritualTestsDone(counters = {}) {
    const stored = Math.trunc(Number(counters?.tests) || 0);
    if (stored > 0) return Math.min(RITUAL_TESTS, stored);
    const counted = (Number(counters?.successes) || 0) + (Number(counters?.failures) || 0);
    return Math.min(RITUAL_TESTS, Math.max(0, Math.trunc(counted)));
}
