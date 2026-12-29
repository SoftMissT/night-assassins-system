/**
 * Placar do Rito da Batalha de Patente (sem Fôlego), puro.
 * Regras: plans/docs-sistema/02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md
 *  - L12: vence quem conquista 3 Marcas Técnicas primeiro.
 *  - L19: armas de treino mantêm proficiência, atributo de acerto e alcance praticável; dano não é rolado.
 *  - L21: nenhuma Marca altera PDV, PDR, patentes, atributos ou a ficha fora do duelo.
 */
export const RITO_FLAG_SCOPE = 'night-assassins';
export const RITO_MARCAS_KEY = 'ritoMarcas';
export const RITO_META_MARCAS = 3;
/** Limita a contagem de Marcas Técnicas ao intervalo 0..3. */
export function limitarMarcas(valor) {
    const n = Math.trunc(Number(valor) || 0);
    return Math.min(RITO_META_MARCAS, Math.max(0, n));
}
/** Lê a contagem atual de Marcas Técnicas em `flags` (`flags['night-assassins'].ritoMarcas` ou `flags.ritoMarcas`). */
export function lerMarcasRito(flags) {
    if (!flags || typeof flags !== 'object') return 0;
    const raw =
        flags[RITO_FLAG_SCOPE] && typeof flags[RITO_FLAG_SCOPE] === 'object'
            ? flags[RITO_FLAG_SCOPE][RITO_MARCAS_KEY]
            : flags[RITO_MARCAS_KEY];
    return limitarMarcas(raw);
}
/** Grava a contagem de Marcas Técnicas no objeto `flags` sem tocar em PDV, PDR ou ficha. */
function escreverMarcasRito(flags, marcas) {
    if (!flags || typeof flags !== 'object') return;
    if (RITO_MARCAS_KEY in flags && !(RITO_FLAG_SCOPE in flags)) {
        flags[RITO_MARCAS_KEY] = marcas;
        return;
    }
    flags[RITO_FLAG_SCOPE] ??= {};
    flags[RITO_FLAG_SCOPE][RITO_MARCAS_KEY] = marcas;
}
/**
 * Registra +1 Marca Técnica (ou `quantidade` informada), limitada em 0..3.
 * Atualiza `flags` quando fornecido e retorna `{ marcas, venceu }`.
 * Nunca altera PDV, PDR nem a ficha (Rito L21).
 */
export function marcarTecnica(flags, quantidade = 1) {
    const atual = lerMarcasRito(flags);
    const incremento = Math.max(0, Math.trunc(Number(quantidade) || 0));
    const marcas = limitarMarcas(atual + incremento);
    escreverMarcasRito(flags, marcas);
    return {
        marcas,
        venceu: marcas >= RITO_META_MARCAS,
    };
}
/**
 * Zera o placar do Rito para 0 em `flags`.
 * Retorna `{ marcas: 0, venceu: false }`.
 * Nunca altera PDV, PDR nem a ficha (Rito L21).
 */
export function zerarRito(flags) {
    escreverMarcasRito(flags, 0);
    return {
        marcas: 0,
        venceu: false,
    };
}
