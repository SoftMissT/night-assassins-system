import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { writeJournalSources } from './lib/compendio.mjs';
import { buildLivroBase, buildLivroMestre, buildLivroRespiracoes } from './lib/livros.mjs';
import { buildMetaisNichirin } from './build-metais-j.mjs';
const DOCS = fileURLToPath(new URL('../plans/docs-sistema/', import.meta.url));
const SOURCES = fileURLToPath(new URL('../src-packs/', import.meta.url));
const CATALOG = fileURLToPath(new URL('../module/catalogs/breathings.json', import.meta.url));
/**
 * Gera as fontes JSON dos três Livros a partir de plans/docs-sistema (local, gitignored).
 * Os JSON vão para src-packs/, de onde `package pack` compila em CI e release sem precisar dos docs.
 */
export function buildLivroSources({ docs = DOCS, out = SOURCES, catalog = CATALOG } = {}) {
    if (!existsSync(docs))
        throw new Error(`Fonte dos docs ausente: ${docs} (o gerador só roda com plans/ local)`);
    const breathings = JSON.parse(readFileSync(catalog, 'utf8'));
    const base = buildLivroBase({
        root: docs,
    });
    const mestre = [
        buildLivroMestre({
            root: docs,
            metais: buildMetaisNichirin({
                docs,
            }),
        }),
    ];
    const respiracoes = buildLivroRespiracoes({
        root: docs,
        catalog: breathings,
    });
    return {
        base: writeJournalSources(join(out, 'livro-base'), base),
        mestre: writeJournalSources(join(out, 'livro-mestre'), mestre),
        respiracoes: writeJournalSources(join(out, 'livro-respiracoes'), respiracoes),
    };
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
    const { base, mestre, respiracoes } = buildLivroSources();
    console.log(
        `Livro Base: ${base} capítulos. Livro do Mestre: ${mestre} entrada. Livro das Respirações: ${respiracoes} Respirações.`
    );
}
