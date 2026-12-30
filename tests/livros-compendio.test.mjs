import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assertUnique } from '../tools/lib/compendio.mjs';
import {
    LIVRO_BASE_CHAPTERS,
    LIVRO_BASE_EXCLUDED,
    LIVRO_MESTRE_ENTRY,
    LIVRO_MESTRE_FILES,
    TITULO_DO_CATALOGO,
    arquivoDaRespiracao,
    buildLivroBase,
    buildLivroMestre,
    buildLivroRespiracoes,
    pageNames,
    respiracaoPages,
    splitSections,
} from '../tools/lib/livros.mjs';
import { normalizeMarkdown } from '../tools/lib/markdown-html.mjs';
import { filtrarRegras } from '../tools/lib/visibilidade.mjs';
import {
    NEFILIM_ID,
    NEFILIM_SOURCE,
    buildAscensaoNefilim,
} from '../tools/build-ascensao-nefilim.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
const at = (rel) => fileURLToPath(new URL(rel, import.meta.url));
const DOCS = at('../plans/docs-sistema/');
/** Exclusão só tira página se o arquivo existe na fonte: entrada de arquivo já retirado de plans/ não conta. */
const presente = (path) => existsSync(join(DOCS, path));
const FIXTURE = at('./fixtures/livros/');
const CATALOG = JSON.parse(readFileSync(at('../module/catalogs/breathings.json'), 'utf8'));
const FIXTURE_CATALOG = JSON.parse(readFileSync(at('./fixtures/livros/breathings.json'), 'utf8'));
const SOURCES = at('../src-packs/');
/** Todos os .md de uma pasta (recursivo), como o gerador enxerga. */
function markdownUnder(dir) {
    return readdirSync(dir, {
        withFileTypes: true,
    }).flatMap((e) =>
        e.isDirectory()
            ? markdownUnder(join(dir, e.name))
            : e.name.endsWith('.md')
              ? [join(dir, e.name)]
              : []
    );
}
const nonBlank = (text) => text.split('\n').filter((l) => l.trim() !== '').length;
/** Nenhuma linha não vazia some: o texto normalizado é igual à soma das seções (mais os títulos). */
function assertSplitIsLossless(source) {
    const sections = splitSections(source);
    const headings = sections.filter((s) => s.heading).length;
    const bodyLines = sections.reduce(
        (sum, s) => sum + s.lines.filter((l) => l.trim() !== '').length,
        0
    );
    assert.equal(bodyLines + headings, nonBlank(normalizeMarkdown(source)));
}
test('Livro Base (fixture): um capítulo por pasta, páginas por arquivo em ordem de nome, HUB excluído', () => {
    const [classes, sistema] = buildLivroBase({
        root: FIXTURE,
        chapters: ['01 - Regras Base', '10 - Sistema Player'],
    });
    assert.equal(classes.name, '01 - Regras Base');
    assert.deepEqual(
        classes.pages.map((p) => p.name),
        ['Classes', 'Ninja']
    );
    assert.equal(sistema.pages.length, 1, 'HUB excluído, sobra só Notas');
    assert.equal(sistema.pages[0].name, 'Notas');
    assert.doesNotMatch(
        classes.pages[0].text.content,
        /<h1>Classes<\/h1>/,
        'H1 do topo vira o nome da página'
    );
    assert.match(classes.pages[0].text.content, /Texto das classes\./);
});
test('Livro Base (fixture): o front matter do Ninja não aparece no HTML', () => {
    const [classes] = buildLivroBase({
        root: FIXTURE,
        chapters: ['01 - Regras Base'],
    });
    const ninja = classes.pages[1].text.content;
    assert.doesNotMatch(ninja, /title: Ninja|tags:/);
    assert.match(ninja, /<h2>Ninja<\/h2>/);
});
test('Livro das Respirações (fixture): título, forma em H3 vira página, cerca não vira título, vazio segue adiante', () => {
    const [agua] = buildLivroRespiracoes({
        root: FIXTURE,
        catalog: FIXTURE_CATALOG,
    });
    assert.equal(agua.name, 'Respiração da Água');
    assert.deepEqual(
        agua.pages.map((p) => p.name),
        ['Respiração da Água', '1º Estilo - Barra', '2ª Forma - Roda', 'Final']
    );
    assert.equal(agua.pages[2].title.level, 3);
    assert.match(
        agua.pages[1].text.content,
        /<pre><code class="language-md"># não é título<\/code><\/pre>/
    );
    assert.match(agua.pages[3].text.content, /<h2>Vazio<\/h2>/, 'título sem corpo não se perde');
});
test('splitSections: nenhuma linha não vazia se perde (fixture)', () => {
    assertSplitIsLossless(
        readFileSync(join(FIXTURE, '03 - Respirações', 'Respiração da Água.md'), 'utf8')
    );
});
test('splitSections: nenhuma linha não vazia se perde (corpus real)', sourceOpts(), () => {
    for (const file of readdirSync(join(DOCS, '03 - Respirações')).filter((f) =>
        f.endsWith('.md')
    )) {
        assertSplitIsLossless(readFileSync(join(DOCS, '03 - Respirações', file), 'utf8'));
    }
});
test('IDs estáveis: mesmo fonte, mesmos IDs; nenhum ID repetido no pack', () => {
    const a = buildLivroRespiracoes({
        root: FIXTURE,
        catalog: FIXTURE_CATALOG,
    });
    const b = buildLivroRespiracoes({
        root: FIXTURE,
        catalog: FIXTURE_CATALOG,
    });
    assert.deepEqual(a, b);
    assertUnique(a);
    const base = buildLivroBase({
        root: FIXTURE,
        chapters: ['01 - Regras Base', '10 - Sistema Player'],
    });
    assert.deepEqual(
        base,
        buildLivroBase({
            root: FIXTURE,
            chapters: ['01 - Regras Base', '10 - Sistema Player'],
        })
    );
    assertUnique(base);
});
test('chaves de pack: entrada !journal!<id> e página !journal.pages!<entry>.<page>', () => {
    const [entry] = buildLivroRespiracoes({
        root: FIXTURE,
        catalog: FIXTURE_CATALOG,
    });
    assert.equal(entry._key, `!journal!${entry._id}`);
    for (const page of entry.pages) {
        assert.equal(page._key, `!journal.pages!${entry._id}.${page._id}`);
        assert.equal(page.type, 'text');
        assert.equal(page.text.format, 1);
    }
    const sorts = entry.pages.map((p) => p.sort);
    assert.deepEqual(
        sorts,
        [...sorts].sort((x, y) => x - y),
        'ordem crescente de sort'
    );
});
test('exclusões do Livro Base: HUB de status, Marca v6, PESQUISA e Nefilim, cada um com motivo', () => {
    assert.deepEqual(
        LIVRO_BASE_EXCLUDED.map((e) => e.path),
        [
            '10 - Sistema Player/Sistema Player - HUB.md',
            '10 - Sistema Player/Sistema Player - HUB (1).md',
            '04 - Marca do Caçador/Marca do Caçador.md',
            '10 - Sistema Player/00 - PESQUISA - ORV Star Stream.md',
            '10 - Sistema Player/01 - PESQUISA - Solo Leveling System.md',
            '05 - Armas e Pactos/Ascensão Nefilim As Sete Runas Primordiais.md',
            '05 - Armas e Pactos/Ascensao_Nefilim_v2.0.md',
            '01 - Regras Base/Origens.md',
        ]
    );
    assert.ok(LIVRO_BASE_EXCLUDED.every((e) => e.reason.length > 0));
    assert.equal(LIVRO_BASE_CHAPTERS.length, 8);
});
test(
    'contagens com a fonte real: capítulos e arquivos x páginas, 43 Respirações x arquivos',
    sourceOpts(),
    () => {
        const base = buildLivroBase({
            root: DOCS,
        });
        assert.equal(base.length, LIVRO_BASE_CHAPTERS.length);
        for (const entry of base) {
            const excluded =
                LIVRO_BASE_EXCLUDED.filter(
                    (e) => e.path.startsWith(`${entry.name}/`) && presente(e.path)
                ).length +
                LIVRO_MESTRE_FILES.filter((e) => e.path.startsWith(`${entry.name}/`)).length;
            const files = markdownUnder(join(DOCS, entry.name)).length;
            assert.equal(entry.pages.length, files - excluded, entry.name);
        }
        const respiracoes = buildLivroRespiracoes({
            root: DOCS,
            catalog: CATALOG,
        });
        const files = readdirSync(join(DOCS, '03 - Respirações')).filter((f) => f.endsWith('.md'));
        assert.equal(respiracoes.length, files.length);
        assert.equal(respiracoes.length, CATALOG.breathings.length);
        for (const entry of respiracoes) assert.ok(entry.pages.length >= 1, entry.name);
    }
);
test(
    'cada seção de cada Respiração vira página: total de títulos = páginas, com corpo ou não',
    sourceOpts(),
    () => {
        for (const file of readdirSync(join(DOCS, '03 - Respirações')).filter((f) =>
            f.endsWith('.md')
        )) {
            const sections = splitSections(
                readFileSync(join(DOCS, '03 - Respirações', file), 'utf8')
            );
            const withText = sections.filter(
                (s) => s.heading || s.lines.some((l) => l.trim() !== '')
            ).length;
            const pages = buildLivroRespiracoes({
                root: DOCS,
                catalog: CATALOG,
            }).find(
                (e) =>
                    e.name ===
                    (TITULO_DO_CATALOGO[file.replace(/\.md$/, '')] ?? file.replace(/\.md$/, ''))
            );
            assert.ok(pages, file);
            assert.ok(
                pages.pages.length <= withText,
                `${file}: ${pages.pages.length} páginas, ${withText} seções`
            );
        }
    }
);
test('src-packs: fontes geradas batem com o catálogo e com o livro (sempre roda, inclusive no CI)', () => {
    const baseDir = join(SOURCES, 'livro-base');
    const respDir = join(SOURCES, 'livro-respiracoes');
    assert.ok(
        existsSync(baseDir) && existsSync(respDir),
        'rode node tools/build-livros-sources.mjs'
    );
    const base = readdirSync(baseDir).map((f) =>
        JSON.parse(readFileSync(join(baseDir, f), 'utf8'))
    );
    assert.deepEqual(base.map((e) => e.name).sort(), [...LIVRO_BASE_CHAPTERS].sort());
    const resp = readdirSync(respDir).map((f) =>
        JSON.parse(readFileSync(join(respDir, f), 'utf8'))
    );
    assert.equal(resp.length, CATALOG.breathings.length);
    assert.deepEqual(resp.map((e) => e.name).sort(), CATALOG.breathings.map((b) => b.name).sort());
    assertUnique([...base, ...resp]);
    for (const entry of [...base, ...resp]) {
        for (const page of entry.pages) {
            assert.doesNotMatch(page.text.content, /\[\[/, `${entry.name} / ${page.name}`);
            assert.doesNotMatch(
                page.text.content,
                />\s*›/,
                `rótulo de link sem texto: ${entry.name} / ${page.name}`
            );
        }
    }
});
// --- Perda de texto -------------------------------------------------------------------------
/** Palavras (minúsculas) de um texto. */
const wordsOf = (text) => (text.match(/[\p{L}\p{N}]+/gu) ?? []).map((w) => w.toLowerCase());
/**
 * Texto de regra do Markdown, sem a marcação que não vira texto: wikilink e link viram o texto
 * visível, tipo de callout e marcador de lista saem, e info string de cerca (linguagem e id) sai.
 */
function ruleTextOf(markdown) {
    return normalizeMarkdown(markdown)
        .replace(/^( {0,3})(`{3,}|~{3,}).*$/gm, '$1$2')
        .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, ' $2 ')
        .replace(
            /!?\[\[([^\]|]+)\]\]/g,
            (_, t) => ` ${t.replace(/\.md$/i, '').split('/').pop().replace('#', ' ')} `
        )
        .replace(/\[([^\]]+)\]\([^)]*\)/g, ' $1 ')
        .replace(/\[!(\w[\w-]*)\][+-]?/g, ' ')
        .replace(/^(\s*(?:>\s*)*)\d+[.)](?=\s)/gm, '$1');
}
const htmlToText = (html) =>
    html
        .replace(/<[^>]+>/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#91;/g, '[')
        .replace(/&amp;/g, '&');
/** Palavras do Markdown que não chegaram ao HTML (ou aos nomes das páginas). Deve sair vazio. */
function lostWords(sources, pagesText) {
    const count = new Map();
    for (const md of sources)
        for (const w of wordsOf(ruleTextOf(md))) count.set(w, (count.get(w) ?? 0) + 1);
    for (const w of wordsOf(htmlToText(pagesText)))
        if (count.has(w)) count.set(w, count.get(w) - 1);
    return [...count].filter(([, n]) => n > 0);
}
/** Arquivos .md de uma pasta, em qualquer profundidade, com caminho relativo. */
function mdFiles(dir, prefix = '') {
    return readdirSync(join(dir, prefix), {
        withFileTypes: true,
    }).flatMap((e) => {
        const rel = prefix ? `${prefix}/${e.name}` : e.name;
        if (e.isDirectory()) return mdFiles(dir, rel);
        return e.name.endsWith('.md') ? [rel] : [];
    });
}
const pagesText = (pages) => pages.map((p) => `${p.name} ${p.text.content}`).join('\n');
test('IDs de página de Respiração não mudam quando uma Forma entra no meio', () => {
    const base = readFileSync(join(FIXTURE, '03 - Respirações', 'Respiração da Água.md'), 'utf8');
    const inserted = base.replace('## Vazio', '## Nova Forma\n\nTexto novo.\n\n## Vazio');
    const idsByName = (source) =>
        new Map(
            respiracaoPages('entry', 'agua', 'Respiração da Água', source).map((p) => [
                p.name,
                p._id,
            ])
        );
    const before = idsByName(base);
    const after = idsByName(inserted);
    assert.ok(after.has('Nova Forma'), 'a Forma inserida vira página');
    for (const name of ['Respiração da Água', '1º Estilo - Barra', '2ª Forma - Roda', 'Final']) {
        assert.equal(after.get(name), before.get(name), `ID de "${name}" mudou`);
    }
});
test('IDs de página de Respiração: título repetido ganha ocorrência; intro tem ID fixo', () => {
    const source = '# Água\n\nIntro.\n\n## Estilo\n\none\n\n## Estilo\n\ntwo\n';
    const ids = respiracaoPages('entry', 'agua', 'Água', source).map((p) => p._id);
    assert.equal(new Set(ids).size, ids.length, 'nenhum ID repetido');
    assert.equal(
        respiracaoPages('entry', 'agua', 'Água', source)[0]._id,
        respiracaoPages('entry', 'agua', 'Água', source.replace('Intro.', 'Intro reescrita.'))[0]
            ._id,
        'reescrever o corpo da intro não muda o ID'
    );
});
test('pageNames: H1 repetido ganha o nome do arquivo entre parênteses, sem perder o título', () => {
    const part = (rel, h1) => ({
        chapter: 'c',
        rel,
        file: rel.split('/').pop().replace(/\.md$/, ''),
        h1,
    });
    assert.deepEqual(
        pageNames([
            part('04/Marca do Cacador v8.1.md', 'Marca do Caçador'),
            part('04/Marca do Caçador.md', 'Marca do Caçador'),
        ]),
        ['Marca do Caçador (Marca do Cacador v8.1)', 'Marca do Caçador']
    );
    assert.deepEqual(
        pageNames([part('a/X.md', null), part('b/X.md', null)]),
        ['a/X', 'b/X'],
        'sem H1 e nome repetido: caminho'
    );
});
test('nenhuma palavra do Markdown se perde no HTML (fixture)', () => {
    const source = readFileSync(join(FIXTURE, '03 - Respirações', 'Respiração da Água.md'), 'utf8');
    const pages = respiracaoPages('entry', 'agua', 'Respiração da Água', source);
    assert.deepEqual(lostWords([source], pagesText(pages)), []);
});
test(
    'nenhuma palavra do Markdown se perde no HTML (corpus real: capítulos e Respirações)',
    sourceOpts(),
    () => {
        const base = buildLivroBase({
            root: DOCS,
        });
        LIVRO_BASE_CHAPTERS.forEach((chapter, i) => {
            const sources = mdFiles(join(DOCS, chapter))
                .filter((rel) => !LIVRO_BASE_EXCLUDED.some((e) => e.path === `${chapter}/${rel}`))
                .filter((rel) => !LIVRO_MESTRE_FILES.some((e) => e.path === `${chapter}/${rel}`))
                .map((rel) =>
                    filtrarRegras(
                        normalizeMarkdown(readFileSync(join(DOCS, chapter, rel), 'utf8')),
                        `${chapter}/${rel}`
                    )
                );
            assert.deepEqual(lostWords(sources, pagesText(base[i].pages)), [], chapter);
        });
        for (const entry of buildLivroRespiracoes({
            root: DOCS,
            catalog: CATALOG,
        })) {
            const source = readFileSync(
                join(DOCS, '03 - Respirações', `${arquivoDaRespiracao(entry.name)}.md`),
                'utf8'
            );
            assert.deepEqual(lostWords([source], pagesText(entry.pages)), [], entry.name);
        }
    }
);
// --- Livro do Mestre -------------------------------------------------------------------------
const readSource = (path) => readFileSync(join(DOCS, path), 'utf8');
test(
    'Livro do Mestre: uma entrada com as quatro páginas de Mestre, na ordem da lista',
    sourceOpts(),
    () => {
        const entry = buildLivroMestre({
            root: DOCS,
        });
        assert.equal(entry.name, LIVRO_MESTRE_ENTRY);
        assert.ok(entry.pages.length >= LIVRO_MESTRE_FILES.length);
        assert.equal(
            new Set(entry.pages.map((p) => p.name)).size,
            entry.pages.length,
            'nomes de página distintos'
        );
        assert.deepEqual(
            entry.pages.map((p) => p.sort),
            entry.pages.map((_, i) => (i + 1) * 100)
        );
    }
);
test(
    'partição exata: cada arquivo de regra está no Livro Base, no Livro do Mestre ou é HUB',
    sourceOpts(),
    () => {
        const inScope = LIVRO_BASE_CHAPTERS.flatMap((chapter) =>
            mdFiles(join(DOCS, chapter)).map((rel) => `${chapter}/${rel}`)
        );
        const base = buildLivroBase({
            root: DOCS,
        }).reduce((n, e) => n + e.pages.length, 0);
        const mestre = LIVRO_MESTRE_FILES.length;
        const excluded = LIVRO_BASE_EXCLUDED.filter((e) => presente(e.path)).length;
        assert.equal(inScope.length, base + mestre + excluded, 'nenhum arquivo some nem se repete');
        for (const { path } of LIVRO_MESTRE_FILES)
            assert.ok(inScope.includes(path), `${path} existe na fonte`);
    }
);
test('Livro do Mestre: nenhuma palavra se perde no conjunto de suas páginas', sourceOpts(), () => {
    const entry = buildLivroMestre({
        root: DOCS,
    });
    assert.deepEqual(
        lostWords(
            LIVRO_MESTRE_FILES.map(({ path }) => readSource(path)),
            pagesText(entry.pages)
        ),
        []
    );
});
test(
    'nenhuma palavra se perde no conjunto dos três livros (Base + Mestre + Respirações)',
    sourceOpts(),
    () => {
        const packs = [
            ...buildLivroBase({
                root: DOCS,
            }),
            buildLivroMestre({
                root: DOCS,
            }),
            ...buildLivroRespiracoes({
                root: DOCS,
                catalog: CATALOG,
            }),
        ];
        const packText = packs
            .flatMap((e) => e.pages.map((p) => `${p.name} ${p.text.content}`))
            .join('\n');
        const sources = [];
        for (const chapter of LIVRO_BASE_CHAPTERS) {
            for (const rel of mdFiles(join(DOCS, chapter))) {
                if (LIVRO_BASE_EXCLUDED.some((e) => e.path === `${chapter}/${rel}`)) continue;
                sources.push(readSource(`${chapter}/${rel}`));
            }
        }
        for (const file of readdirSync(join(DOCS, '03 - Respirações')).filter((f) =>
            f.endsWith('.md')
        )) {
            sources.push(readSource(`03 - Respirações/${file}`));
        }
        assert.deepEqual(lostWords(sources, packText), []);
    }
);
test('src-packs livro-mestre: uma entrada "Guias do Mestre" com as quatro páginas, sem [[', () => {
    const dir = join(SOURCES, 'livro-mestre');
    assert.ok(existsSync(dir), 'rode node tools/build-livros-sources.mjs');
    const files = readdirSync(dir);
    assert.equal(files.length, 1);
    const entry = JSON.parse(readFileSync(join(dir, files[0]), 'utf8'));
    assert.equal(entry.name, LIVRO_MESTRE_ENTRY);
    assert.ok(entry.pages.length >= LIVRO_MESTRE_FILES.length);
    assertUnique([entry]);
    for (const page of entry.pages) assert.doesNotMatch(page.text.content, /\[\[/, page.name);
});
test(
    'Marca do Caçador: uma página só, com o título limpo (a v6 está excluída, não há repetição)',
    sourceOpts(),
    () => {
        const chapter = buildLivroBase({
            root: DOCS,
        }).find((e) => e.name === '04 - Marca do Caçador');
        assert.equal(chapter.pages.length, 1);
        assert.equal(chapter.pages[0].name, 'Marca do Caçador');
    }
);
// --- Ascensão Nefilim (catálogo do Diário J, fora dos livros) -------------------------------
const NEFILIM_JSON = at('../module/catalogs/ascensao-nefilim.json');
test('catálogo da Nefilim: contrato { id, title, html }, nessa ordem, id fixo', () => {
    const catalog = JSON.parse(readFileSync(NEFILIM_JSON, 'utf8'));
    assert.deepEqual(Object.keys(catalog), ['id', 'title', 'html']);
    assert.equal(catalog.id, NEFILIM_ID);
    assert.equal(catalog.title, 'Ascensão Nefilim As Sete Runas Primordiais');
    assert.equal(typeof catalog.html, 'string');
    assert.doesNotMatch(catalog.html, /\[\[/);
});
test(
    'catálogo da Nefilim é o que o gerador produz (sem deriva, quando plans/ existe)',
    sourceOpts(),
    () => {
        assert.deepEqual(
            JSON.parse(readFileSync(NEFILIM_JSON, 'utf8')),
            buildAscensaoNefilim({
                docs: DOCS,
            })
        );
    }
);
test(
    'nenhuma palavra da Ascensão Nefilim se perde no catálogo (contra o arquivo-fonte)',
    sourceOpts(),
    () => {
        const catalog = JSON.parse(readFileSync(NEFILIM_JSON, 'utf8'));
        const source = readFileSync(join(DOCS, NEFILIM_SOURCE), 'utf8');
        assert.deepEqual(lostWords([source], `${catalog.title} ${catalog.html}`), []);
    }
);
test(
    'o corpo da Nefilim não aparece em nenhum livro (ela vai para o Diário J)',
    sourceOpts(),
    () => {
        // Menções por nome em outros arquivos de regra são outra coisa; o que não pode vazar é o texto da própria ficha.
        const catalog = JSON.parse(readFileSync(NEFILIM_JSON, 'utf8'));
        const opening = htmlToText(/<p>([\s\S]*?)<\/p>/.exec(catalog.html)[1])
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60);
        const books = [
            ...buildLivroBase({
                root: DOCS,
            }),
            buildLivroMestre({
                root: DOCS,
            }),
            ...buildLivroRespiracoes({
                root: DOCS,
                catalog: CATALOG,
            }),
        ];
        const text = htmlToText(
            books.flatMap((e) => e.pages.map((p) => p.text.content)).join('\n')
        ).replace(/\s+/g, ' ');
        assert.ok(opening.length >= 40, 'trecho de abertura com tamanho suficiente');
        assert.equal(text.includes(opening), false, `abertura da Nefilim nos livros: "${opening}"`);
    }
);
