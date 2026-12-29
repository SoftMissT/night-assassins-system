/**
 * Ícone de cada Respiração: `assets/icons/breathing/resp_<chave>.webp`.
 *
 * Função pura (sem Foundry), usada pela ficha, pelo carregamento de Formas e pelo gerador do pacote, para
 * que todos produzam o mesmo caminho. A checagem de que o arquivo existe em disco fica em
 * tools/lib/breathing-icons.mjs (Node).
 */
export const BREATHING_ICON_DIR = 'systems/night-assassins/assets/icons/breathing';
/** Chaves do catálogo cujo arquivo tem outro nome. Todas as outras usam a própria chave. */
export const BREATHING_ICON_ALIASES = Object.freeze({
    flores: 'flor',
    insetos: 'inseto',
});
const KEY = /^[a-z]+$/;
/** Nome do arquivo (sem pasta) da Respiração `key`. Chave fora de `[a-z]+` é erro, não palpite. */
export function breathingIconFile(key) {
    const k = String(key ?? '')
        .trim()
        .toLowerCase();
    if (!KEY.test(k)) throw new Error(`chave de Respiração inválida para ícone: "${key}"`);
    return `resp_${Object.hasOwn(BREATHING_ICON_ALIASES, k) ? BREATHING_ICON_ALIASES[k] : k}.webp`;
}
/** Caminho do ícone no sistema, como o Foundry resolve `img`. */
export function breathingIconPath(key) {
    return `${BREATHING_ICON_DIR}/${breathingIconFile(key)}`;
}
