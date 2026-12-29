/**
 * Checagem em disco dos ícones de Respiração (Node). O mapa chave → arquivo vem de module/core/breathing-icons.mjs.
 */
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { breathingIconFile } from '../../module/core/breathing-icons.mjs';
export const ICON_ROOT = join(
    dirname(fileURLToPath(import.meta.url)),
    '..',
    '..',
    'assets',
    'icons',
    'breathing'
);
/** Lança erro listando as chaves cujo `resp_*.webp` não existe em `dir`. Devolve o número de chaves conferidas. */
export function assertBreathingIconFiles(keys, dir = ICON_ROOT) {
    const unique = [...new Set(keys)];
    const missing = unique.filter((k) => !existsSync(join(dir, breathingIconFile(k))));
    if (missing.length) throw new Error(`Respiração sem ícone em ${dir}: ${missing.join(', ')}`);
    return unique.length;
}
