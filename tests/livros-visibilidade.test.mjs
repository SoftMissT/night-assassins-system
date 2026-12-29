/**
 * Privacidade dos compêndios de livro (`src-packs/livro-base` e `src-packs/livro-mestre`):
 * aplica a mesma política de `tools/lib/visibilidade.mjs` para garantir que nenhum segredo
 * do Mestre apareça em `livro-base` e que todo o conteúdo removido vá para `livro-mestre`.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { norm } from './helpers/norm.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
import {
    LIVRO_BASE_CHAPTERS,
    LIVRO_MESTRE_ENTRY,
    LIVRO_MESTRE_FILES,
    buildLivroBase,
    buildLivroMestre,
    extrairTrechosDoMestre,
} from '../tools/lib/livros.mjs';
import { buildMetaisNichirin } from '../tools/build-metais-j.mjs';
import { SECAO_DO_MESTRE, TRECHO_DO_MESTRE } from '../tools/lib/visibilidade.mjs';

const at = (rel) => fileURLToPath(new URL(rel, import.meta.url));
const SOURCES = at('../src-packs/');
const DOCS = at('../plans/docs-sistema/');

const lerPack = (nome) =>
    readdirSync(join(SOURCES, nome))
        .filter((f) => f.endsWith('.json'))
        .map((f) => JSON.parse(readFileSync(join(SOURCES, nome, f), 'utf8')));

const textoPlano = (entries) =>
    norm(
        entries
            .flatMap((e) => e.pages.map((p) => `${p.name} ${p.text.content}`))
            .join('\n')
            .replace(/<[^>]+>/g, ' ')
            .replace(/&quot;/g, '"')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/[*_]/g, '')
    );

/** Frases e seções só do Mestre (de `visibilidade.mjs`) presentes nos capítulos do Livro Base. */
const SEGREDOS_DOS_LIVROS = [
    'O Mestre rola 1d6 em segredo',
    'O Mestre rola 1d12 em segredo',
    'Batismo sentido, não visto',
    'Mestre registra a condição em segredo',
    'só o Mestre sabe a condição',
    'Nota Mercer',
    'Apêndice do Mestre Comparação com os Onis',
    'Regra final para o Mestre',
    'O Mestre rolou o Batismo em segredo',
    'Qualidade do Batismo',
    'O Mestre não revela o resultado',
    'o Mestre rola ou escolhe',
    'enquanto for segredo',
    'Gatilho recomendado',
    'Dom Oculto',
    'Batismo de Forja',
    'Gatilho oculto',
    'o Mestre não avisa',
    'no caso oculto',
    'Resultado alto não é sorte',
    'O Mestre escolhe um método',
    'Chama a urna cuja declaração',
    'Linha de mesa',
    'o Mestre usa quando',
    'Como o Demônio "lê" o Núcleo',
    'F. Primeiro Toque',
];

describe('Livros — privacidade de livro-base e livro-mestre', () => {
    const base = lerPack('livro-base');
    const mestre = lerPack('livro-mestre');
    const textoBase = textoPlano(base);
    const textoMestre = textoPlano(mestre);

    test('nenhuma frase secreta de visibilidade.mjs aparece em src-packs/livro-base', () => {
        for (const frase of SEGREDOS_DOS_LIVROS) {
            assert.ok(!textoBase.includes(norm(frase)), `vazou em livro-base: ${frase}`);
        }
    });

    test('todas as frases secretas removidas aparecem em src-packs/livro-mestre', () => {
        for (const frase of SEGREDOS_DOS_LIVROS) {
            assert.ok(textoMestre.includes(norm(frase)), `faltou em livro-mestre: ${frase}`);
        }
    });

    test('nenhum título de seção só do Mestre permanece em src-packs/livro-base', () => {
        for (const entry of base) {
            for (const page of entry.pages) {
                const headings = [...page.text.content.matchAll(/<h[1-6]>([\s\S]*?)<\/h[1-6]>/g)].map(
                    (m) => m[1].replace(/<[^>]+>/g, '').trim()
                );
                for (const h of headings) {
                    assert.doesNotMatch(h, SECAO_DO_MESTRE, `${entry.name} / ${page.name}: ${h}`);
                }
            }
        }
    });

    test('contagem de páginas de livro-base e livro-mestre é coerente', () => {
        assert.equal(base.length, LIVRO_BASE_CHAPTERS.length);
        // 97 arquivos de regra nos 8 capítulos = 86 páginas do livro + 5 do Mestre + 6 excluídos presentes
        // (HUB, PESQUISA ORV, PESQUISA Solo, Marca v6, Nefilim e Nefilim v2.0). "HUB (1)" não está na fonte.
        const totalBase = base.reduce((n, e) => n + e.pages.length, 0);
        assert.equal(totalBase, 83);

        assert.equal(mestre.length, 1);
        assert.equal(mestre[0].name, LIVRO_MESTRE_ENTRY);
        const segredosPages = mestre[0].pages.filter((p) =>
            p.name.startsWith('Segredos e Notas do Mestre — ')
        );
        const metaisCompleta = mestre[0].pages.some(
            (p) => p.name === 'Metais e Cores da Nichirin — versão completa'
        );
        assert.equal(segredosPages.length, 5);
        assert.equal(metaisCompleta, true);
        assert.equal(mestre[0].pages.length, LIVRO_MESTRE_FILES.length + segredosPages.length + 1);
        assert.equal(mestre[0].pages.length, 11);
    });

    test('src-packs em disco bate com buildLivroBase e buildLivroMestre', sourceOpts(), () => {
        const geradoBase = buildLivroBase({ root: DOCS });
        const geradoMestre = [buildLivroMestre({ root: DOCS, metais: buildMetaisNichirin({ docs: DOCS }) })];
        assert.deepEqual(
            base.map((e) => ({ id: e._id, pages: e.pages.length })).sort((a, b) => a.id.localeCompare(b.id)),
            geradoBase.map((e) => ({ id: e._id, pages: e.pages.length })).sort((a, b) => a.id.localeCompare(b.id))
        );
        assert.equal(mestre[0].pages.length, geradoMestre[0].pages.length);
    });

    test('extrairTrechosDoMestre captura apenas o que corresponde à política de visibilidade', () => {
        const md = [
            '## Pública',
            '',
            'Texto livre.',
            '',
            '## Nota do Mestre',
            '',
            'Segredo da seção.',
            '',
            '## Mista',
            '',
            '- item comum',
            '- item em segredo',
            '  continuação',
        ].join('\n');
        const extraido = extrairTrechosDoMestre(md);
        assert.match(extraido, /Nota do Mestre/);
        assert.match(extraido, /Segredo da seção/);
        assert.match(extraido, /item em segredo/);
        assert.match(extraido, /continuação/);
        assert.doesNotMatch(extraido, /Texto livre/);
        assert.doesNotMatch(extraido, /item comum/);
        assert.match(extraido, TRECHO_DO_MESTRE);
    });
});
