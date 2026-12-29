/**
 * Trovão Hachiren (Oito Dobras), regras puras para o caminho do Item (E, rodada 4).
 *
 * Decisões do operador (2026-12-28), cada uma numa constante para trocar sem tocar no fluxo:
 * - HACHIREN_DANO_DA_ARMA_EM_TODOS: cada um dos 8 golpes usa o dano da arma equipada no momento. A fonte
 *   (Respiração do Trovão.md, Hekireki Issen) diz que só o primeiro usa a arma e os outros sete usam dados próprios
 *   (Item: "demais-golpes" 1d4 Cortante). Divergência a confirmar.
 * - HACHIREN_ENERGIA_MAX_RODADA: +1 de Energia por golpe que acerta, no máximo 2 por rodada. A fonte diz "até o máximo
 *   de 2 pontos por execução" (L92-93) e o recurso do Item tem cap 3 por execução (L116). Divergência a confirmar.
 * - Vantagem enquanto Energia ≥ 10 (requisito e bônus condicional do Item).
 */
export const HACHIREN_DANO_DA_ARMA_EM_TODOS = true;
export const HACHIREN_ENERGIA_MAX_RODADA = 2;
/** Mínimo de Energia do requisito (ex.: "10 pontos de Energia (L96)" -> 10). 0 quando o plano não tem requisito. */
export function minimoDeEnergia(plan) {
    const r = (plan?.requires ?? []).find((x) => x.kind === 'recurso-minimo');
    const m = String(r?.value ?? '').match(/(\d+)\s*pontos?\s+de\s+Energia/i);
    return m ? Number(m[1]) : 0;
}
/** É um golpe com arma repetido por golpe (ataque múltiplo com dano da arma): o caminho do Hachiren. */
export function ehGolpeComArma(plan) {
    return Boolean(
        plan?.attack?.perAttackRoll &&
        (plan.attack.count ?? 1) > 1 &&
        (plan.damage ?? []).some((d) => d.weapon)
    );
}
/** Fórmula do acerto de um golpe: com Vantagem enquanto a Energia atual cumprir o mínimo. */
export function formulaDoGolpe(
    formulaAcerto,
    { energiaAtual = 0, minimo = 0, vantagem = false } = {}
) {
    const temVantagem = Boolean(vantagem) && Number(energiaAtual) >= Number(minimo);
    return temVantagem ? String(formulaAcerto).replace(/^1d20/, '2d20kh1') : String(formulaAcerto);
}
/**
 * Ganho de Energia de um golpe. `ganhosNaRodada` é quanto já ganhou nesta rodada; o teto é HACHIREN_ENERGIA_MAX_RODADA.
 * Devolve { ganho: 0|1, ganhosNaRodada }.
 */
export function ganhoDeEnergiaNoGolpe({ acertou = false, ganhosNaRodada = 0 } = {}) {
    const usados = Number(ganhosNaRodada) || 0;
    if (!acertou || usados >= HACHIREN_ENERGIA_MAX_RODADA)
        return {
            ganho: 0,
            ganhosNaRodada: usados,
        };
    return {
        ganho: 1,
        ganhosNaRodada: usados + 1,
    };
}
/** Golpes com o dano da arma equipada: os 8 (decisão do operador) ou só o primeiro (fonte). */
export function golpeUsaArma(indice) {
    return HACHIREN_DANO_DA_ARMA_EM_TODOS || indice === 1;
}
