/**
 * Ligação pura do Rito da Batalha de Patente ao combate: estado por rodada, bloqueio do duelo e revisão de Formas.
 * Fonte: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md
 *  - L21: nenhuma Marca altera PDV, PDR ou a ficha.
 *  - L45: no máximo 2 Marcas por duelista na mesma rodada.
 *  - L58: Golpe limpo, Desarmar e Derrubar são escolhas da mesma Ação de Ataque.
 *  - Módulo puro: sem efeitos colaterais e sem globais de ambiente.
 */

import { RITO_CATEGORIAS_FORMA as C, classificarFormaRito } from './rito-regras.mjs';
import { RITO_FLAG_SCOPE, limitarMarcas } from './rito-patente.mjs';

export const RITO_FLAG_RODADA = 'ritoMarcasRodada';
export const RITO_FLAG_BRECHA = 'ritoBrecha';
export const RITO_FLAG_QUEDA = 'ritoQueda';
export const RITO_FLAG_BONUS = 'ritoBonusAcerto';
export const RITO_FLAG_VANTAGEM = 'ritoVantagem';
export const RITO_FLAG_BLOQUEIO = 'ritoBloqueado';

/**
 * Formas cuja categoria automática estava errada na auditoria de 2026-12-28 (catálogo, 1184 níveis). O detector lia a
 * palavra "morte" em "teste de morte", em "beira da morte" e no nome da Forma, e marcava Formas comuns como letais.
 * Cada entrada diz o que o texto da Forma faz; o efeito real vem da fonte, não do nome.
 */
export const RITO_CATEGORIA_REVISADA = Object.freeze({
    eclipse_05: C.DEFENSIVA_MOVIMENTO_FORTALECIMENTO, // Campo do Eclipse: "teste de morte" é regra de PDV 0, não efeito letal.
    grama_08: C.DEFENSIVA_MOVIMENTO_FORTALECIMENTO, // Passiva: testes de morte usam CAR.
    luz_09: C.DEFENSIVA_MOVIMENTO_FORTALECIMENTO, // Passiva: testes de morte usam INT ou SAB.
    sangue_02: C.SUPORTE_RECUPERACAO, // Hemodiálise: cura de usuário ou aliado; "morte já consumada" não é efeito letal.
    sangue_05: C.DEFENSIVA_MOVIMENTO_FORTALECIMENTO, // Passiva Aura de Sangue.
    sangue_06: C.SUPORTE_RECUPERACAO, // Gotas de Sangue: cura aliados na área; "regra de vida e morte" é referência.
    sonhos_09: C.OFENSIVA_UM_ACERTO, // "Morte" é parte do nome; o efeito é 3d8 + CAR com rolagem de acerto.
    tigre_04: C.DEFENSIVA_MOVIMENTO_FORTALECIMENTO, // Passiva: testes de morte de aliados.
    tinta_03: C.SUPORTE_RECUPERACAO, // Cascata Purificadora: remove condições e restaura um aliado.
});

/**
 * Classificação de uma Forma para o Rito. Usa a revisão quando a Forma está nela; senão, o detector de `classificarFormaRito`.
 * `form` é a Forma do catálogo (id) e `entry` o nível; `rollsHit` vem de formHitRule (acerto rolado antes do dano).
 */
/**
 * Níveis letais confirmados na fonte (L71): Último Sacrifício (consequência de 0 PDV, sangue_09 N2–N4), Poeira de Hórus
 * (amputação, areia_03 N1), Canto Final da Raposa (morte sem teste, raposa_10 N4) e Núcleo da Perdição (2 PDV por turno do
 * próprio usuário, magma_08 N2–N4: leitura de dano real em PDV, a conferir pelo operador).
 */
export const RITO_LETAIS_CONFIRMADOS = Object.freeze([
    'areia_03#1',
    'magma_08#2',
    'magma_08#3',
    'magma_08#4',
    'raposa_10#4',
    'sangue_09#2',
    'sangue_09#3',
    'sangue_09#4',
]);

export function formaParaRito(form, entry = {}, { rollsHit = false } = {}) {
    if (RITO_LETAIS_CONFIRMADOS.includes(`${form?.id}#${entry?.level}`)) {
        return classificarFormaRito({ categoriaRito: C.LETAL_PROIBIDA }, {});
    }
    const categoria = RITO_CATEGORIA_REVISADA[form?.id];
    // O nome não entra na leitura do efeito: "Morte" no nome (Raio de Luz da Morte, Domínio da Morte Venenosa) não é letal.
    const base = { ...(form ?? {}), name: '' };
    const forma = categoria ? { ...base, categoriaRito: categoria } : base;
    return classificarFormaRito(forma, { ...(entry ?? {}), rollsHit: Boolean(rollsHit) });
}

/**
 * Forma como Item (ficha atual): usa o `catalogId` para a revisão e a nota do nível como texto. As Formas com mesmo
 * `catalogId` do catálogo recebem a mesma categoria, porque o texto da nota vem da mesma fonte.
 */
export function formaDoItemParaRito(item, levelObj, { catalogId = '', rollsHit = false } = {}) {
    const form = { id: catalogId || item?.system?.catalogId || '', name: item?.name ?? '' };
    const entry = { level: levelObj?.level, effect: levelObj?.note ?? '', damage: (levelObj?.damage ?? []).length > 0 };
    return formaParaRito(form, entry, { rollsHit });
}

/** Descritor mínimo de uma categoria, para cartões que guardam só o nome (ver formaTreinoHtml). */
export function descritorDeCategoria(categoria, { pontuaPorUso = true, permiteCriticoExtra = true } = {}) {
    const base = classificarFormaRito({ categoriaRito: categoria || C.OFENSIVA_UM_ACERTO }, {});
    return { ...base, pontuaPorUso: Boolean(pontuaPorUso), permiteCriticoExtra: Boolean(permiteCriticoExtra) };
}

/**
 * Chave da rodada de combate. Sem rodada numérica (combate não iniciado ou uso avulso), não há contador por rodada:
 * o teto por rodada não se aplica e só o teto total de 3 Marcas vale.
 */
export function chaveDeRodada(combat) {
    const round = combat?.round;
    if (!Number.isInteger(round) || round < 1) return null;
    return `${combat.id ?? ''}:${round}`;
}

const escopoDe = (flags) => (flags && typeof flags === 'object' ? (flags[RITO_FLAG_SCOPE] ?? {}) : {});

/** Contador da rodada: zera sozinho quando a chave muda (outra rodada ou outro combate). */
export function lerRodadaRito(flags, chave) {
    const bruto = escopoDe(flags)[RITO_FLAG_RODADA];
    if (!chave || !bruto || bruto.chave !== chave) return { marcas: 0, acoes: [] };
    return {
        marcas: limitarMarcas(bruto.marcas),
        acoes: Array.isArray(bruto.acoes) ? [...bruto.acoes] : [],
    };
}

/** Uma Ação de Ataque pontua uma única vez na rodada (L45 e L58). Sem rodada, não há como rastrear: devolve false. */
export function acaoJaPontuou(flags, chave, acaoId) {
    if (!chave || !acaoId) return false;
    return lerRodadaRito(flags, chave).acoes.includes(acaoId);
}

/** Duelo encerrado (três Marcas ou juiz): bloqueia novas Marcas de qualquer duelista até o Mestre zerar. */
export function bloqueioDoDuelo(flags, outrosFlags = []) {
    if (escopoDe(flags)[RITO_FLAG_BLOQUEIO]) return true;
    return outrosFlags.some((f) => Boolean(escopoDe(f)[RITO_FLAG_BLOQUEIO]));
}

/** Valor a gravar no contador da rodada depois de uma pontuação. */
export function proximaRodadaRito(flags, chave, marcasNaRodadaFinais, acaoId = '') {
    const { acoes } = lerRodadaRito(flags, chave);
    return {
        chave,
        marcas: limitarMarcas(marcasNaRodadaFinais),
        acoes: acaoId ? [...acoes, acaoId] : acoes,
    };
}
