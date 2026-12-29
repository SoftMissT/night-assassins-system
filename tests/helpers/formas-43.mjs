/**
 * Snapshot das 43 Respirações do compêndio `formas`, como o build as montava antes do patch de 2026-12-27
 * (tests/fixtures/formas-43.json, gerado de buildAll() sem o recorte do patch).
 *
 * Os testes de regra das Respirações fora do patch (Areia, Raposa, Vento...) leem daqui: rodam sem a pasta de fichas
 * (plans/docs-sistema) e sem o pacote commitado, que agora só tem as 7 Respirações do PATCH_BREATHINGS.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const FIXTURE = fileURLToPath(new URL('../fixtures/formas-43.json', import.meta.url));
const SNAPSHOT = JSON.parse(readFileSync(FIXTURE, 'utf8'));
/** Pastas e Itens das 43 Respirações, no formato do pacote (`_id`, `_key`, `system`). */
export const FOLDERS_43 = Object.freeze(SNAPSHOT.folders);
export const ITEMS_43 = Object.freeze(SNAPSHOT.items);
export const DOCS_43 = Object.freeze([...FOLDERS_43, ...ITEMS_43]);
/** Item do snapshot pelo `_id` (o nome do arquivo no src-packs é esse `_id` + `.json`). */
export const item43 = (id) => ITEMS_43.find((d) => d._id === id) ?? null;
