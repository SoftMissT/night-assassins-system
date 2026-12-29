/**
 * Sacrifício Escarlate (Modo II do Último Sacrifício, Respiração do Sangue.md L382-L396): o custo em PDV é cobrado
 * uma vez por cartão, e o dano sai uma vez por cartão (decisão do operador, 2026-12-28: o Modo II é uma vez por combate). Zero Foundry globals: o handler de DOM (combat-actions.mjs) passa as operações e recebe o motivo.
 *
 * Ordem, com a marca ANTES do dano (um card cujo "pago" não grava não pode deixar o dano sair sem custo):
 * 1. Cartão já marcado como pago: sem dano e sem custo (o chamador só avisa).
 * 2. Reserva síncrona da chave do cartão (dois cliques no mesmo tick não passam juntos).
 * 3. Marca gravada no cartão. Se a gravação falhar: sem dano e sem custo.
 * 4. Dano. Se ele lançar, a marca é desfeita (nada foi causado).
 * 5. Custo. Se ele lançar, a marca fica: o custo pode ter escrito parte do efeito (mesmo contrato de applyOnceWithLedger).
 * 6. Libera a reserva.
 */
import { reservarAplicacao } from './damage-relay.mjs';
/**
 * @param {object} p
 * @param {Set<string>} p.emCurso      reservas em curso neste cliente (módulo do handler)
 * @param {string} p.chave             chave do cartão (id da mensagem)
 * @param {boolean} p.jaPago           a marca já está no cartão (lida de forma síncrona pelo chamador)
 * @param {() => Promise<unknown>} p.marcar     grava a marca "pago" no cartão
 * @param {() => Promise<unknown>} p.desmarcar  desfaz a marca (dano que lançou)
 * @param {() => Promise<unknown>} p.rolarDano  rola o dano da Forma
 * @param {() => Promise<unknown>} p.cobrar     cobra o custo em PDV
 * @returns {Promise<{ cobrado: boolean, motivo: 'ja-pago' | 'em-curso' | 'sem-marca' | 'cobrado' }>}
 */
export async function cobrarSacrificioUmaVez({
    emCurso,
    chave,
    jaPago,
    marcar,
    desmarcar,
    rolarDano,
    cobrar,
}) {
    if (jaPago)
        return {
            cobrado: false,
            motivo: 'ja-pago',
        };
    if (!reservarAplicacao(emCurso, chave))
        return {
            cobrado: false,
            motivo: 'em-curso',
        };
    try {
        const marcado = await Promise.resolve()
            .then(marcar)
            .then(
                () => true,
                () => false
            );
        if (!marcado)
            return {
                cobrado: false,
                motivo: 'sem-marca',
            };
        try {
            await rolarDano();
        } catch (err) {
            await Promise.resolve()
                .then(desmarcar)
                .catch(() => {});
            throw err;
        }
        await cobrar();
        return {
            cobrado: true,
            motivo: 'cobrado',
        };
    } finally {
        emCurso.delete(chave);
    }
}
