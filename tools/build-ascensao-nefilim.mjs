import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { markdownToHtml, normalizeMarkdown, plainText } from './lib/markdown-html.mjs';
/** Id do catálogo, também o nome do arquivo de saída no contrato do Diário J. */
export const NEFILIM_ID = 'ascensao-nefilim';
/** Arquivo-fonte, relativo à raiz de plans/docs-sistema. */
export const NEFILIM_SOURCE = '05 - Armas e Pactos/Ascensão Nefilim As Sete Runas Primordiais.md';
const DOCS = fileURLToPath(new URL('../plans/docs-sistema/', import.meta.url));
const OUT = fileURLToPath(new URL('../module/catalogs/ascensao-nefilim.json', import.meta.url));
/**
 * Catálogo da Ascensão Nefilim: { id, title, html }. Contrato consumido pelo Diário J: não mudar o formato.
 * `title` é o H1 do arquivo, em texto puro. `html` é o HTML completo que o markdown-html.mjs renderiza
 * do arquivo (o H1 também aparece ali, então nenhuma palavra da fonte se perde).
 */
export function buildAscensaoNefilim({ docs = DOCS } = {}) {
    const file = join(docs, NEFILIM_SOURCE);
    if (!existsSync(file))
        throw new Error(`Fonte ausente: ${file} (o gerador só roda com plans/ local)`);
    const source = readFileSync(file, 'utf8');
    const first =
        normalizeMarkdown(source)
            .split('\n')
            .find((l) => l.trim() !== '') ?? '';
    const h1 = /^# +(.+?)[ \t]*#*[ \t]*$/.exec(first);
    if (!h1)
        throw new Error(
            `${NEFILIM_SOURCE}: a primeira linha não é um H1 (o título do catálogo sai dele)`
        );
    return {
        id: NEFILIM_ID,
        title: plainText(h1[1]),
        html: markdownToHtml(source),
    };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const catalog = buildAscensaoNefilim();
    writeFileSync(OUT, JSON.stringify(catalog, null, 2) + '\n');
    console.log(
        `Catálogo ${NEFILIM_ID}: "${catalog.title}" (${catalog.html.length} caracteres de HTML).`
    );
}
