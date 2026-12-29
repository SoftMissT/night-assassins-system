/**
 * Textos do Mestre para a aba SISTEMA do Diário J. Só o cliente do Mestre lê estas páginas, e elas vêm do compêndio
 * `livro-mestre` (ownership PLAYER: NONE em system.json). Nenhum JSON estático com texto do Mestre é servido pelo
 * sistema: o Foundry entrega a pasta do sistema por URL, então o que é do Mestre fica só no pack.
 */
import { SYSTEM_ID } from './rolls.mjs';
import { reportError } from './error-log.mjs';
/** Nome da entrada do Livro do Mestre (uma só, com as páginas de guia, de metais completos e de segredos). */
export const MESTRE_ENTRADA = 'Guias do Mestre';
let carregado;
/** Páginas do Livro do Mestre na ordem do livro: { paginas: [{ id, titulo, html }] }; null se o pack não existe. */
async function carregar() {
    const pack = game.packs.get(`${SYSTEM_ID}.livro-mestre`);
    if (!pack) return null;
    const entradas = await pack.getDocuments();
    const entrada = entradas.find((e) => e.name === MESTRE_ENTRADA);
    if (!entrada) return null;
    const paginas = [...entrada.pages.contents]
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
        .map((page) => {
            const html = page.text?.content ?? '';
            return {
                id: page.id,
                titulo: page.name,
                html: foundry.utils.cleanHTML?.(html) ?? html,
            };
        });
    return { paginas };
}
/** `{ paginas }` do Livro do Mestre para o GM, lido uma vez; `null` para jogador, pack ausente ou leitura com erro. */
export async function loadMestre() {
    if (!game.user.isGM) return null;
    if (carregado !== undefined) return carregado;
    try {
        carregado = await carregar();
    } catch (error) {
        reportError(error, {
            app: 'JournalHud',
            action: 'loadMestre',
        });
        carregado = null;
    }
    return carregado;
}
/** O que `loadMestre` já leu, para os renders síncronos. Jogador recebe sempre `null`. */
export const mestreCarregado = () => (game.user.isGM ? (carregado ?? null) : null);
