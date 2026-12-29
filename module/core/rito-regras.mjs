/**
 * Regras puras do Rito da Batalha de Patente — Sem Fôlego.
 * Fonte canônica: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md
 *
 * Restrições:
 *  - L12–L14: vence quem conquista 3 Marcas Técnicas primeiro; sem Fôlego, Momentum, PG ou dano nos PDV.
 *  - L21: nenhuma Marca altera PDV, PDR, patentes, atributos ou a ficha fora do duelo.
 *  - Módulo puro: sem efeitos colaterais e sem globais de ambiente.
 */
import { RITO_META_MARCAS, limitarMarcas } from './rito-patente.mjs';
export const RITO_MAX_MARCAS_RODADA = 2; // L45: máximo 2 Marcas por duelista na mesma rodada.
export const RITO_MAX_RODADAS = 5; // L78: duelo regular vai até 5 rodadas.
export const RITO_RODADAS_DESEMPATE = 1; // L79: empate na 5ª rodada gera 1 rodada extra decisiva.
export const RITO_PENALIDADE_BRECHA = -2; // L67: Brecha aplica -2 na próxima Defesa.
export const RITO_MARGEM_GUARDA_TECNICA = 5; // L56: superar ataque por 5 ou mais garante +1 Marca.
/** Categorias de conversão de Formas no Rito (§5.1 a §5.8, L60–L71). */
export const RITO_CATEGORIAS_FORMA = Object.freeze({
    OFENSIVA_UM_ACERTO: 'ofensiva_um_acerto',
    MULTIPLOS_ACERTOS: 'multiplos_acertos',
    DEFENSIVA_MOVIMENTO_FORTALECIMENTO: 'defensiva_movimento_fortalecimento',
    CONTROLE_EXTREMO: 'controle_extremo',
    DANO_PERSISTENTE_NECROTICO: 'dano_persistente_necrotico',
    INVISIBILIDADE_INALVEJABILIDADE: 'invisibilidade_inalvejabilidade',
    SUPORTE_RECUPERACAO: 'suporte_recuperacao',
    LETAL_PROIBIDA: 'letal_proibida',
});
/** Motivos válidos de encerramento imediato pelo juiz (§6, L80). */
export const MOTIVOS_ENCERRAMENTO_JUIZ = Object.freeze([
    'risco_fisico',
    'arma_inadequada',
    'descontrole',
    'infracao_deliberada',
    'desistencia',
]);

function clampInt(valor, min = 0) {
    const n = Math.trunc(Number(valor) || 0);
    return Math.max(min, n);
}

function normalizarTexto(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function calcularIncrementoComTetos(desejado, marcasAtuais, marcasNaRodada) {
    const atual = limitarMarcas(marcasAtuais);
    const rodadaAtual = Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada));
    const espacoTotal = Math.max(0, RITO_META_MARCAS - atual);
    const espacoRodada = Math.max(0, RITO_MAX_MARCAS_RODADA - rodadaAtual);
    const concedidas = Math.min(clampInt(desejado), espacoTotal, espacoRodada);
    const marcasFinais = limitarMarcas(atual + concedidas);
    const marcasNaRodadaFinais = Math.min(RITO_MAX_MARCAS_RODADA, rodadaAtual + concedidas);
    return {
        concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu: marcasFinais >= RITO_META_MARCAS,
    };
}

function montarDescritorCategoria(categoria, extra = {}) {
    switch (categoria) {
        case RITO_CATEGORIAS_FORMA.LETAL_PROIBIDA:
            return {
                categoria,
                secao: '5.8',
                permiteExecucao: false,
                pontuaPorUso: false,
                maxMarcasNormaisPorUso: 0,
                permiteCriticoExtra: false,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Não se executa no duelo; apenas demonstração sem pontuação.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.SUPORTE_RECUPERACAO:
            return {
                categoria,
                secao: '5.7',
                permiteExecucao: true,
                pontuaPorUso: false,
                maxMarcasNormaisPorUso: 0,
                permiteCriticoExtra: false,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Não concede Marcas; PDR e recuperação seguem seus documentos próprios.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.INVISIBILIDADE_INALVEJABILIDADE:
            return {
                categoria,
                secao: '5.6',
                permiteExecucao: true,
                pontuaPorUso: false,
                maxMarcasNormaisPorUso: 0,
                permiteCriticoExtra: false,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: true,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Primeiro ataque contra o usuário tem Desvantagem até início do próximo turno; não pontua automaticamente.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.CONTROLE_EXTREMO:
            return {
                categoria,
                secao: '5.4',
                permiteExecucao: true,
                pontuaPorUso: Boolean(extra.tambemRepresentaAtaque),
                maxMarcasNormaisPorUso: extra.tambemRepresentaAtaque ? 1 : 0,
                permiteCriticoExtra: Boolean(extra.tambemRepresentaAtaque),
                geraBrecha: true,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: true,
                rolaDano: false,
                resumo: 'Controle extremo vira Brecha (-2 na próxima Defesa até fim do próximo turno; não acumula).',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.DANO_PERSISTENTE_NECROTICO:
            return {
                categoria,
                secao: '5.5',
                permiteExecucao: true,
                pontuaPorUso: true,
                maxMarcasNormaisPorUso: 1,
                permiteCriticoExtra: false,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: Boolean(extra.danoAutomatico && !extra.usaTesteDaForma),
                usaTesteDaForma: Boolean(extra.usaTesteDaForma),
                rolaDano: false,
                resumo: 'Sem dano persistente ou redução de PDV máximo; contato válido ou disputa técnica marca 1 ponto.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS:
            return {
                categoria,
                secao: '5.2',
                permiteExecucao: true,
                pontuaPorUso: true,
                maxMarcasNormaisPorUso: 1,
                permiteCriticoExtra: true,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Máximo 1 Marca normal por uso da Forma + crítico extra não neutralizado.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.OFENSIVA_UM_ACERTO:
            return {
                categoria,
                secao: '5.1',
                permiteExecucao: true,
                pontuaPorUso: true,
                maxMarcasNormaisPorUso: 1,
                permiteCriticoExtra: true,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Acerto válido dá +1 Marca sem rolar dano; crítico segue regra do rito.',
                ...extra,
            };
        case RITO_CATEGORIAS_FORMA.DEFENSIVA_MOVIMENTO_FORTALECIMENTO:
        default:
            return {
                categoria: RITO_CATEGORIAS_FORMA.DEFENSIVA_MOVIMENTO_FORTALECIMENTO,
                secao: '5.3',
                permiteExecucao: true,
                pontuaPorUso: false,
                maxMarcasNormaisPorUso: 0,
                permiteCriticoExtra: false,
                geraBrecha: false,
                geraDesvantagemPrimeiroAtaque: false,
                exigeDisputaTecnica: false,
                usaTesteDaForma: false,
                rolaDano: false,
                resumo: 'Conserva efeitos compatíveis com armas de treino; não pontua automaticamente.',
                ...extra,
            };
    }
}
/**
 * Classifica uma Forma (e seu nível/entry opcional) nas 8 categorias do Rito (§5.1 a §5.8, L60–L71).
 */
export function classificarFormaRito(forma = {}, entry = null) {
    const explicita = entry?.categoriaRito ?? forma?.categoriaRito;
    if (explicita && Object.values(RITO_CATEGORIAS_FORMA).includes(explicita)) {
        const usaTesteDaForma = Boolean(entry?.cd ?? entry?.teste ?? forma?.teste);
        const danoAutomatico = Boolean(entry?.danoAutomatico ?? forma?.danoAutomatico);
        const tambemRepresentaAtaque = Boolean(
            entry?.rollsHit || entry?.representaAtaque || forma?.rollsHit
        );
        return montarDescritorCategoria(explicita, {
            usaTesteDaForma,
            danoAutomatico,
            tambemRepresentaAtaque,
        });
    }
    const texto = normalizarTexto(
        [
            forma?.name,
            forma?.effect,
            entry?.effect,
            entry?.status,
            entry?.kind,
            ...(Array.isArray(entry?.damageTypes) ? entry.damageTypes : []),
        ]
            .filter(Boolean)
            .join(' ')
    );
    // §5.8 (L71): Amputação, dano real em PDV, lesão permanente, morte, golpe impossível de conter, sacrifício épico.
    if (
        entry?.letal ||
        entry?.sacrificial ||
        forma?.letal ||
        /\b(amputa\w*|lesao permanente|morte instantanea|morte|acao epica|sacrificial|impossivel de conter|dano real em pdv)\b/.test(
            texto
        )
    ) {
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.LETAL_PROIBIDA);
    }
    // §5.7 (L70): Suporte ou recuperação.
    const kind = normalizarTexto(entry?.kind);
    if (
        kind === 'cura' ||
        kind === 'suporte' ||
        kind === 'recuperacao' ||
        /\b(recupera\w*|cura\w*|restaura\w* pdv|suporte)\b/.test(texto)
    ) {
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.SUPORTE_RECUPERACAO);
    }
    // §5.6 (L69): Invisibilidade, inalvejabilidade ou imunidade prolongada.
    if (
        /\b(invisivel|invisibilidade|inalvejavel|inalvejabilidade|imunidade prolongada)\b/.test(
            texto
        )
    ) {
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.INVISIBILIDADE_INALVEJABILIDADE);
    }
    // §5.4 (L67): Controle extremo (Atordoamento, Paralisia, Amedrontado incapacitante, prisão prolongada).
    if (
        /\b(atordo\w*|paralis\w*|amedrontado incapacitante|prisao prolongada|incapacit\w*)\b/.test(
            texto
        )
    ) {
        const tambemRepresentaAtaque = Boolean(
            entry?.rollsHit || forma?.rollsHit || entry?.damage || entry?.acertos
        );
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.CONTROLE_EXTREMO, {
            tambemRepresentaAtaque,
        });
    }
    // §5.5 (L68): Sangramento, Envenenamento, Ferida, dano periódico ou dano necrótico.
    if (/\b(sangramento|envenenamento|veneno|ferida|dano periodico|necrotico)\b/.test(texto)) {
        const usaTesteDaForma = Boolean(
            entry?.cd || entry?.teste || forma?.teste || /\bcd\s*\d+/.test(texto)
        );
        const danoAutomatico = Boolean(
            entry?.danoAutomatico ?? (/\bdano automatico\b/.test(texto) || !entry?.rollsHit)
        );
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.DANO_PERSISTENTE_NECROTICO, {
            usaTesteDaForma,
            danoAutomatico,
        });
    }
    // §5.2 (L65): Forma com múltiplos acertos.
    const numAcertos = Number(entry?.acertos ?? forma?.acertos ?? 1);
    if (
        numAcertos > 1 ||
        /\b(multiplos acertos|varios golpes|sequencia de golpes|golpes consecutivos)\b/.test(texto)
    ) {
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS);
    }
    // §5.1 (L64): Forma ofensiva com um acerto.
    if (
        entry?.rollsHit ||
        forma?.rollsHit ||
        Boolean(entry?.damage) ||
        kind === 'ataque' ||
        kind === 'ofensiva'
    ) {
        return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.OFENSIVA_UM_ACERTO);
    }
    // §5.3 (L66): Defensiva, movimentação ou fortalecimento.
    return montarDescritorCategoria(RITO_CATEGORIAS_FORMA.DEFENSIVA_MOVIMENTO_FORTALECIMENTO);
}
/**
 * Resolve um confronto de ataque (Golpe limpo ou acerto técnico de Forma) no Rito (L32–L45).
 * Empate é da Defesa (L32). Crítico defensivo 20 natural anula o golpe (L37).
 */
export function resolverConfrontoAtaque({
    ataqueTotal,
    defesaTotal,
    naturalAtaque = null,
    naturalDefesa = null,
    margemCritico = 20,
    marcasAtuais = 0,
    marcasNaRodada = 0,
    brechaAtiva = false,
    alvoCaido = false,
} = {}) {
    const natAtk =
        naturalAtaque === null || naturalAtaque === undefined ? null : Number(naturalAtaque);
    const natDef =
        naturalDefesa === null || naturalDefesa === undefined ? null : Number(naturalDefesa);
    const margem = Number(margemCritico) || 20;
    // L38: Falha crítica ofensiva (1 natural) -> ação falha e concede oportunidade ao defensor.
    if (natAtk === 1) {
        return {
            acertou: false,
            neutralizado: true,
            criticoOfensivo: false,
            criticoDefensivo: natDef === 20,
            falhaCriticaOfensiva: true,
            falhaCriticaDefensiva: natDef === 1,
            oportunidadeDefensor: true,
            bonusProximoAcertoDefensor: natDef === 20 ? 2 : 0,
            consumiuBrecha: false,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'falha_critica_ofensiva',
        };
    }
    // L37: Crítico defensivo (20 natural) -> anula o golpe e dá +2 no próximo acerto do defensor.
    if (natDef === 20) {
        return {
            acertou: false,
            neutralizado: true,
            criticoOfensivo: natAtk !== null && natAtk >= margem,
            criticoDefensivo: true,
            falhaCriticaOfensiva: false,
            falhaCriticaDefensiva: false,
            oportunidadeDefensor: false,
            bonusProximoAcertoDefensor: 2,
            consumiuBrecha: Boolean(brechaAtiva),
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'critico_defensivo',
        };
    }
    // Brecha (L67) ou alvo caído (L54) aplicam -2 na próxima Defesa (sem acumular entre si se ambos forem -2 de Brecha;
    // aqui mantemos -2 quando há brecha ou queda na primeira defesa).
    const penalidadeDefesa = brechaAtiva || alvoCaido ? RITO_PENALIDADE_BRECHA : 0;
    const defesaEfetiva = Number(defesaTotal) + penalidadeDefesa;
    const acertou = Number(ataqueTotal) > defesaEfetiva; // L32: empate é da Defesa.
    if (!acertou) {
        return {
            acertou: false,
            neutralizado: false,
            criticoOfensivo: natAtk !== null && natAtk >= margem,
            criticoDefensivo: false,
            falhaCriticaOfensiva: false,
            falhaCriticaDefensiva: natDef === 1,
            oportunidadeDefensor: false,
            bonusProximoAcertoDefensor: 0,
            consumiuBrecha: Boolean(brechaAtiva),
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'defesa_venceu',
        };
    }
    const criticoOfensivo = natAtk !== null && natAtk >= margem; // L36
    const falhaCriticaDefensiva = natDef === 1; // L39
    let marcasDesejadas = 1;
    if (criticoOfensivo) marcasDesejadas += 1;
    if (falhaCriticaDefensiva) marcasDesejadas += 1;
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        marcasDesejadas,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        acertou: true,
        neutralizado: false,
        criticoOfensivo,
        criticoDefensivo: false,
        falhaCriticaOfensiva: false,
        falhaCriticaDefensiva,
        oportunidadeDefensor: false,
        bonusProximoAcertoDefensor: 0,
        consumiuBrecha: Boolean(brechaAtiva),
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
        motivo: criticoOfensivo ? 'acerto_critico' : 'acerto_limpo',
    };
}
/**
 * Pontua o uso de uma Forma ofensiva (§5.1 / §5.2, L64–L65; respeita §5.8 L71 e teto de 2/rodada L45).
 * `acertos`: array de `{ acertou, criticoOfensivo, neutralizado }`.
 */
export function pontuarFormaOfensiva({
    categoria = RITO_CATEGORIAS_FORMA.OFENSIVA_UM_ACERTO,
    acertos = [],
    marcasAtuais = 0,
    marcasNaRodada = 0,
    acaoSeparada = false,
} = {}) {
    if (categoria === RITO_CATEGORIAS_FORMA.LETAL_PROIBIDA) {
        return {
            permitida: false,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'forma_letal_proibida_no_rito',
        };
    }
    if (
        categoria === RITO_CATEGORIAS_FORMA.DEFENSIVA_MOVIMENTO_FORTALECIMENTO ||
        categoria === RITO_CATEGORIAS_FORMA.INVISIBILIDADE_INALVEJABILIDADE ||
        categoria === RITO_CATEGORIAS_FORMA.SUPORTE_RECUPERACAO
    ) {
        return {
            permitida: true,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'categoria_nao_pontua_automaticamente',
        };
    }
    const lista = Array.isArray(acertos) ? acertos : [];
    const algumAcerto = lista.some((a) => Boolean(a?.acertou));
    if (!algumAcerto) {
        return {
            permitida: true,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
            motivo: 'sem_acerto_valido',
        };
    }
    const criticosNaoNeutralizados = lista.filter(
        (a) => Boolean(a?.acertou) && Boolean(a?.criticoOfensivo) && !a?.neutralizado
    ).length;
    let desejadas = 0;
    if (categoria === RITO_CATEGORIAS_FORMA.MULTIPLOS_ACERTOS && !acaoSeparada) {
        // L65: uso inteiro da Forma concede no máximo 1 Marca normal + crítico extra não neutralizado.
        desejadas = 1 + (criticosNaoNeutralizados > 0 ? 1 : 0);
    } else if (acaoSeparada) {
        const acertosValidos = lista.filter((a) => Boolean(a?.acertou)).length;
        desejadas = acertosValidos + criticosNaoNeutralizados;
    } else {
        desejadas = 1 + (criticosNaoNeutralizados > 0 ? 1 : 0);
    }
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        desejadas,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        permitida: true,
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
        motivo: criticosNaoNeutralizados > 0 ? 'acerto_com_critico_extra' : 'acerto_forma',
    };
}
/**
 * Manobra Desarmar (L53): Ação de Ataque, 1d20 + FOR/DEX vs 1d20 + FOR/DEX.
 * Se superar: +1 Marca e arma de treino cai adjacente (recuperar exige próxima Ação de Movimento).
 */
export function resolverDesarmar({
    ataqueTotal,
    defesaTotal,
    marcasAtuais = 0,
    marcasNaRodada = 0,
} = {}) {
    const superou = Number(ataqueTotal) > Number(defesaTotal);
    if (!superou) {
        return {
            sucesso: false,
            armaCaiuAdjacente: false,
            recuperarExige: null,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
        };
    }
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        1,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        sucesso: true,
        armaCaiuAdjacente: true,
        recuperarExige: 'movimento',
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
    };
}
/**
 * Manobra Derrubar (L54): Ação de Ataque, 1d20 + FOR vs 1d20 + FOR/DEX à escolha do alvo.
 * Se superar: +1 Marca, alvo caído (Movimento para levantar) e -2 na primeira Defesa.
 */
export function resolverDerrubar({
    ataqueTotal,
    defesaTotal,
    marcasAtuais = 0,
    marcasNaRodada = 0,
} = {}) {
    const superou = Number(ataqueTotal) > Number(defesaTotal);
    if (!superou) {
        return {
            sucesso: false,
            alvoCaido: false,
            levantarExige: null,
            penalidadePrimeiraDefesa: 0,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
        };
    }
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        1,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        sucesso: true,
        alvoCaido: true,
        levantarExige: 'movimento',
        penalidadePrimeiraDefesa: -2,
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
    };
}
/**
 * Manobra Fintar (L55): Ação Especial, 1d20 + INT/CAR vs 1d20 + SAB/INT.
 * Se superar: Vantagem no próximo ataque do turno; não pontua por si só.
 */
export function resolverFintar({ testeAtacanteTotal, testeDefensorTotal } = {}) {
    const sucesso = Number(testeAtacanteTotal) > Number(testeDefensorTotal);
    return {
        sucesso,
        vantagemProximoAtaque: sucesso,
        marcasConcedidas: 0,
    };
}
/**
 * Manobra Guarda Técnica (L56): Ação Especial.
 * Até o início do próximo turno, Bloqueio ou Esquiva que superar ataque por 5+ dá +1 Marca (máx 1/rodada).
 */
export function resolverGuardaTecnica({
    ataqueTotal,
    defesaTotal,
    jaPontuouNaRodada = false,
    marcasAtuais = 0,
    marcasNaRodada = 0,
} = {}) {
    const margem = Number(defesaTotal) - Number(ataqueTotal);
    if (jaPontuouNaRodada || margem < RITO_MARGEM_GUARDA_TECNICA) {
        return {
            sucesso: false,
            margem,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
        };
    }
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        1,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        sucesso: true,
        margem,
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
    };
}
/**
 * Cria o estado de Brecha (§5.4, L67): -2 na próxima Defesa do alvo até o fim do próximo turno do usuário.
 */
export function criarBrecha({ usuarioId = null } = {}) {
    return {
        ativa: true,
        penalidadeDefesa: RITO_PENALIDADE_BRECHA,
        usuarioId,
        criadaNesteTurno: true,
    };
}
/**
 * Aplica Brecha sobre um estado anterior sem acumular (§5.4, L67: "Brechas não se acumulam").
 */
export function aplicarBrecha(brechaAtual, novaBrecha) {
    if (brechaAtual?.ativa) {
        return {
            ...brechaAtual,
            penalidadeDefesa: RITO_PENALIDADE_BRECHA,
            usuarioId: novaBrecha?.usuarioId ?? brechaAtual.usuarioId ?? null,
            criadaNesteTurno: true,
        };
    }
    return novaBrecha?.ativa
        ? {
              ...novaBrecha,
              penalidadeDefesa: RITO_PENALIDADE_BRECHA,
          }
        : null;
}
/**
 * Consome a Brecha na próxima Defesa do alvo, retornando a penalidade (-2 ou 0) e o estado limpo.
 */
export function consumirBrecha(brecha) {
    if (!brecha?.ativa) {
        return {
            penalidade: 0,
            brecha: null,
        };
    }
    return {
        penalidade: RITO_PENALIDADE_BRECHA,
        brecha: null,
    };
}
/**
 * Atualiza a validade da Brecha ao fim do turno de `actorId`:
 * expira ao final do próximo turno do usuário que a aplicou (§5.4, L67).
 */
export function tickBrechaFimTurno(brecha, actorId) {
    if (!brecha?.ativa) return null;
    if (brecha.usuarioId !== null && brecha.usuarioId !== actorId) return brecha;
    if (brecha.criadaNesteTurno) {
        return {
            ...brecha,
            criadaNesteTurno: false,
        };
    }
    return null;
}
/**
 * Disputa técnica para efeitos de dano persistente/automático (§5.5, L68).
 * Se a Forma já prevê teste/CD, usa `passouTesteForma`; senão, compara 1d20 + FOR/DEX.
 */
export function resolverDisputaTecnica({
    ataqueTotal = 0,
    defesaTotal = 0,
    usaTesteDaForma = false,
    passouTesteForma = false,
    marcasAtuais = 0,
    marcasNaRodada = 0,
} = {}) {
    const sucesso = usaTesteDaForma
        ? Boolean(passouTesteForma)
        : Number(ataqueTotal) > Number(defesaTotal);
    if (!sucesso) {
        return {
            sucesso: false,
            danoPersistenteAplicado: false,
            reducaoPdvMax: 0,
            marcasConcedidas: 0,
            marcasFinais: limitarMarcas(marcasAtuais),
            marcasNaRodadaFinais: Math.min(RITO_MAX_MARCAS_RODADA, clampInt(marcasNaRodada)),
            venceu: limitarMarcas(marcasAtuais) >= RITO_META_MARCAS,
        };
    }
    const { concedidas, marcasFinais, marcasNaRodadaFinais, venceu } = calcularIncrementoComTetos(
        1,
        marcasAtuais,
        marcasNaRodada
    );
    return {
        sucesso: true,
        danoPersistenteAplicado: false,
        reducaoPdvMax: 0,
        marcasConcedidas: concedidas,
        marcasFinais,
        marcasNaRodadaFinais,
        venceu,
    };
}
/**
 * Avalia condições de vitória, rodada extra de desempate e encerramento pelo juiz (§6, L75–L81).
 */
export function avaliarEstadoDuelo({
    marcasA = 0,
    marcasB = 0,
    rodada = 1,
    emDesempate = false,
    encerramentoJuiz = null,
} = {}) {
    const a = limitarMarcas(marcasA);
    const b = limitarMarcas(marcasB);
    const r = Math.max(1, Math.trunc(Number(rodada) || 1));
    const base = {
        marcasA: a,
        marcasB: b,
        rodada: r,
        rodadaExtraDesempate: false,
        empateTecnico: false,
        promocaoAutomatica: false,
        xpAutomatico: false,
    };
    if (encerramentoJuiz && MOTIVOS_ENCERRAMENTO_JUIZ.includes(encerramentoJuiz)) {
        return {
            ...base,
            encerrado: true,
            vencedor: null,
            motivo: 'encerramento_juiz',
            motivoJuiz: encerramentoJuiz,
        };
    }
    // L77: 3 Marcas = vitória imediatamente.
    if (a >= RITO_META_MARCAS || b >= RITO_META_MARCAS) {
        return {
            ...base,
            encerrado: true,
            vencedor: a >= RITO_META_MARCAS ? 'A' : 'B',
            motivo: 'tres_marcas',
        };
    }
    // L79: Rodada extra decisiva após empate na 5ª rodada.
    if (emDesempate) {
        if (a !== b) {
            return {
                ...base,
                encerrado: true,
                vencedor: a > b ? 'A' : 'B',
                motivo: 'desempate',
            };
        }
        return {
            ...base,
            encerrado: true,
            vencedor: null,
            empateTecnico: true,
            motivo: 'empate_tecnico',
        };
    }
    // L78–L79: Após 5 rodadas, vence quem tiver mais; empate gera 1 rodada extra.
    if (r >= RITO_MAX_RODADAS) {
        if (a !== b) {
            return {
                ...base,
                encerrado: true,
                vencedor: a > b ? 'A' : 'B',
                motivo: 'fim_5_rodadas',
            };
        }
        return {
            ...base,
            encerrado: false,
            vencedor: null,
            rodadaExtraDesempate: true,
            motivo: 'empate_rodada_5',
        };
    }
    return {
        ...base,
        encerrado: false,
        vencedor: null,
        motivo: 'em_andamento',
    };
}
