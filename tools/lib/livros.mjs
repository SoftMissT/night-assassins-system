import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { compareNames, compendioId, journalEntry, journalPage } from './compendio.mjs';
import { markdownToHtml, normalizeMarkdown, plainText } from './markdown-html.mjs';
import { SECAO_DO_MESTRE, SECOES_NEGADAS, TRECHO_DO_MESTRE, filtrarRegras } from './visibilidade.mjs';
/** Capítulos do Livro Base, na ordem do livro (pastas de plans/docs-sistema). */
export const LIVRO_BASE_CHAPTERS = Object.freeze([
    '01 - Regras Base',
    '02 - Combate',
    '04 - Marca do Caçador',
    '05 - Armas e Pactos',
    '06 - Status e Condições',
    '08 - Progressão',
    '10 - Sistema Player',
    '11 - Onis e Kekkijutsu',
]);
/** Arquivos fora do Livro Base, com motivo. Caminho relativo à raiz dos docs. */
export const LIVRO_BASE_EXCLUDED = Object.freeze([
    {
        path: '10 - Sistema Player/Sistema Player - HUB.md',
        reason: 'painel de status (pesquisa, pendências e decisões), não é regra',
    },
    {
        path: '10 - Sistema Player/Sistema Player - HUB (1).md',
        reason: 'painel de status (frentes, locks e sequência de trabalho), não é regra',
    },
    {
        path: '04 - Marca do Caçador/Marca do Caçador.md',
        reason: 'versão antiga (v6) da Marca; a referência é a v8.1 (decisão do operador)',
    },
    {
        path: '10 - Sistema Player/00 - PESQUISA - ORV Star Stream.md',
        reason: 'obra de terceiros, em desenvolvimento (decisão do operador): fica fora do livro-base',
    },
    {
        path: '10 - Sistema Player/01 - PESQUISA - Solo Leveling System.md',
        reason: 'obra de terceiros, em desenvolvimento (decisão do operador): fica fora do livro-base',
    },
    {
        path: '05 - Armas e Pactos/Ascensão Nefilim As Sete Runas Primordiais.md',
        reason: 'vai para o Diário J com trava do Mestre (catálogo module/catalogs/ascensao-nefilim.json)',
    },
    {
        path: '05 - Armas e Pactos/Ascensao_Nefilim_v2.0.md',
        reason: 'duplicata da Nefilim acima (mesmo texto, só travessões diferentes): a abertura iria ao livro; a fonte do Diário J é a outra',
    },
    {
        path: '01 - Regras Base/Origens.md',
        reason: 'compilado antigo das 12 origens; cada origem já tem página própria em 01 - Regras Base/Origens/*.md',
    },
]);
/**
 * Conteúdo só de Mestre: sai do Livro Base e vai para o pack `livro-mestre` (PLAYER: NONE).
 * Caminho relativo à raiz dos docs. Arquétipos, especializações e progressão dos Onis ficam no Livro
 * Base por decisão do operador (visíveis aos jogadores).
 */
export const LIVRO_MESTRE_FILES = Object.freeze([
    {
        path: '05 - Armas e Pactos/O Chamado das Urnas - Entrega das Armas de Pacto.md',
        reason: 'entrega de armas de pacto, uso de Mestre',
    },
    {
        path: '05 - Armas e Pactos/Consequência - Sangue Inocente.md',
        reason: 'consequência de Sangue Inocente, uso de Mestre',
    },
    {
        path: '11 - Onis e Kekkijutsu/Guia de Criação de Kekkijutsu do Mestre.md',
        reason: 'guia de criação de Kekkijutsu para o Mestre',
    },
    {
        path: '11 - Onis e Kekkijutsu/Guia de Cálculo de Missão e Dificuldade.md',
        reason: 'cálculo de missão e dificuldade para o Mestre',
    },
    {
        path: '11 - Onis e Kekkijutsu/Guia de Criação Rápida Minions Onis.md',
        reason: 'escala da cena e quantidade de minions por número de jogadores, consulta do Mestre',
    },
]);
/** Nome da única entrada do Livro do Mestre: uma entrada com as quatro páginas, na ordem de LIVRO_MESTRE_FILES. */
export const LIVRO_MESTRE_ENTRY = 'Guias do Mestre';
export const RESPIRACOES_FOLDER = '03 - Respirações';
/**
 * Título de arquivo de Respiração já corrigido no catálogo (plural: "das Chamas", "dos Sonhos"). O arquivo continua com
 * o nome antigo; o livro e o catálogo usam o oficial. Fonte do título: campo `title` e H1 da própria ficha.
 */
export const TITULO_DO_CATALOGO = Object.freeze({
    'Respiração da Chamas': 'Respiração das Chamas',
    'Respiração do Sonhos': 'Respiração dos Sonhos',
});
/** Nome do arquivo de uma Respiração a partir do nome do catálogo (inverso de TITULO_DO_CATALOGO). */
export const arquivoDaRespiracao = (nome) =>
    Object.entries(TITULO_DO_CATALOGO).find(([, oficial]) => oficial === nome)?.[0] ?? nome;
/** Título de Forma numerado ("1º Estilo", "2ª Forma", "Forma do Conselho"). Usado só em H3 e abaixo. */
const FORM_HEADING = /^(\d+\s*[ºªo°]\s*(Estilo|Forma)\b|Forma do Conselho\b)/i;
const isExcluded = (path) => LIVRO_BASE_EXCLUDED.some((e) => e.path === path);
const isMestre = (path) => LIVRO_MESTRE_FILES.some((e) => e.path === path);
/** Arquivos .md de uma pasta, em ordem de nome. Com `recursive`, desce nas subpastas. */
function listMarkdown(dir, { recursive = true, prefix = '' } = {}) {
    const found = [];
    for (const entry of readdirSync(join(dir, prefix), {
        withFileTypes: true,
    })) {
        const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
            if (recursive)
                found.push(
                    ...listMarkdown(dir, {
                        recursive,
                        prefix: rel,
                    })
                );
        } else if (entry.isFile() && entry.name.endsWith('.md')) {
            found.push(rel);
        }
    }
    return found.sort(compareNames);
}
const closesFence = (line, fence) =>
    new RegExp(`^ {0,3}${fence[0] === '`' ? '`' : '~'}{${fence.length},}[ \\t]*$`).test(line);
/**
 * Divide um arquivo de Respiração nas seções que viram páginas: H1 e H2 (sempre) e H3 ou abaixo
 * só quando o título é numerado de Forma. Linhas dentro de cerca de código nunca contam como título.
 * Devolve [{ heading: { level, text } | null, lines }]; a primeira seção é o que vem antes do primeiro título.
 */
export function splitSections(source) {
    const sections = [
        {
            heading: null,
            lines: [],
        },
    ];
    let fence = null;
    for (const line of normalizeMarkdown(source).split('\n')) {
        if (fence) {
            if (closesFence(line, fence)) fence = null;
            sections.at(-1).lines.push(line);
            continue;
        }
        const open = /^ {0,3}(`{3,}|~{3,})/.exec(line);
        if (open) {
            fence = open[1];
            sections.at(-1).lines.push(line);
            continue;
        }
        const heading = /^(#{1,6})[ \t]+(.+?)[ \t]*#*[ \t]*$/.exec(line);
        if (heading && (heading[1].length <= 2 || FORM_HEADING.test(heading[2].trim()))) {
            sections.push({
                heading: {
                    level: heading[1].length,
                    text: heading[2].trim(),
                },
                lines: [],
            });
            continue;
        }
        sections.at(-1).lines.push(line);
    }
    return sections;
}
const hasText = (lines) => lines.some((l) => l.trim() !== '');
/** Título sem acento e sem caixa, com espaços colapsados: base do ID da página, estável a reformatações. */
const slugOf = (name) =>
    name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
/**
 * Páginas de uma Respiração. Título sem corpo não vira página vazia: a linha dele segue para a
 * página seguinte (ou fica no fim da última). Nenhum texto do arquivo se perde.
 *
 * O ID da página vem do título (e, se o título se repetir na mesma Respiração, do número da
 * ocorrência). Inserir ou remover uma Forma no meio não muda o ID das outras, então um link
 * @UUID antigo continua apontando para a mesma Forma.
 */
export function respiracaoPages(entryId, key, entryName, source) {
    const pages = [];
    let pending = [];
    for (const section of splitSections(source)) {
        if (section.heading && !hasText(section.lines)) {
            pending.push('#'.repeat(section.heading.level) + ' ' + section.heading.text);
            continue;
        }
        if (!section.heading && !hasText(section.lines)) continue;
        const name = section.heading ? plainText(section.heading.text) : entryName;
        pages.push({
            name,
            slug: section.heading ? slugOf(name) : 'intro',
            level: section.heading?.level ?? 1,
            content: [...pending, ...section.lines].join('\n'),
        });
        pending = [];
    }
    if (pending.length) {
        if (pages.length) pages.at(-1).content += '\n' + pending.join('\n');
        else
            pages.push({
                name: entryName,
                slug: 'intro',
                level: 1,
                content: pending.join('\n'),
            });
    }
    const seen = new Map();
    return pages.map((page, index) => {
        const occurrence = seen.get(page.slug) ?? 0;
        seen.set(page.slug, occurrence + 1);
        return journalPage(entryId, {
            id: compendioId('livro-respiracoes:pagina', `${key}|${page.slug}|${occurrence}`),
            name: page.name,
            html: markdownToHtml(page.content),
            level: page.level,
            sort: (index + 1) * 100,
        });
    });
}
const ehDoMestre = (texto) => TRECHO_DO_MESTRE.test(texto.replace(/[*_]/g, ''));
const mdHeading = (line) => /^(#{1,6})\s+(.*)$/.exec(line);
const mdIsItem = (line) => /^\s*(?:[-*+]|\d+[.)])\s+/.test(line);
const mdIndent = (line) => line.match(/^\s*/)[0].length;
const blockKind = (l) => (mdHeading(l) ? 'h' : l.startsWith('>') ? '>' : l.trimStart().startsWith('|') ? '|' : 't');

/** Complemento de `filtrarRegras`: extrai exatamente as seções e trechos removidos do Livro Base. */
export function extrairTrechosDoMestre(md, rel = '') {
    const patterns = [SECAO_DO_MESTRE, ...(SECOES_NEGADAS[rel] ?? [])];
    const kept = [];
    const removed = [];
    let cut = 0;
    let fence = false;
    for (const line of md.split('\n')) {
        if (/^\s*```/.test(line)) fence = !fence;
        const h = fence ? null : mdHeading(line);
        if (h) {
            if (cut && h[1].length <= cut) cut = 0;
            if (!cut && patterns.some((p) => p.test(h[2].replace(/[*_]/g, '')))) cut = h[1].length;
        }
        if (cut) removed.push(line);
        else kept.push(line);
    }

    const fromItens = (lines) => {
        const out = [];
        let hasNonItemSecret = false;
        for (let i = 0; i < lines.length; ) {
            let end = i + 1;
            if (mdIsItem(lines[i])) {
                while (end < lines.length && (!mdIsItem(lines[end]) || mdIndent(lines[end]) > mdIndent(lines[i])))
                    end += 1;
            }
            const chunk = lines.slice(i, end);
            if (ehDoMestre(chunk.join(' '))) {
                if (!mdIsItem(lines[i])) hasNonItemSecret = true;
                out.push(...chunk);
            }
            i = end;
        }
        return hasNonItemSecret ? null : out;
    };

    const extrairBloco = (block) => {
        if (!ehDoMestre(block.join(' '))) return [];
        if (block[0].startsWith('>')) {
            const inner = block.map((l) => l.replace(/^>\s?/, ''));
            if (ehDoMestre(inner[0])) return block;
            const secretItems = fromItens(inner);
            if (!secretItems) return block;
            const keptBody = inner.filter((l) => !secretItems.includes(l) && l.trim() && !/^\[!/.test(l.trim()));
            if (!keptBody.length) return block;
            return secretItems.map((l) => (l ? `> ${l}` : '>'));
        }
        if (block[0].trimStart().startsWith('|')) {
            if (ehDoMestre(block[0])) return block;
            const keptRows = block.filter((l) => !ehDoMestre(l));
            if (keptRows.length <= 2) return block;
            const secretRows = block.filter((l) => ehDoMestre(l));
            return [block[0], block[1], ...secretRows];
        }
        return fromItens(block) ?? block;
    };

    const out = [...removed];
    if (out.length) out.push('');
    let block = [];
    const flush = () => {
        if (block.length) {
            const seg = extrairBloco(block);
            if (seg.length) out.push(...seg, '');
            block = [];
        }
    };
    for (const line of kept) {
        const last = block[block.length - 1];
        if (!line.trim()) {
            flush();
            continue;
        }
        if (last !== undefined && (blockKind(last) !== blockKind(line) || blockKind(line) === 'h')) flush();
        block.push(line);
    }
    flush();
    return out
        .join('\n')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

/** Página de um arquivo do Livro Base: H1 do topo (se houver), corpo HTML e nome do arquivo. */
function basePart(chapter, rel, source, { filter = false } = {}) {
    const lines = normalizeMarkdown(source).split('\n');
    const first = lines.findIndex((l) => l.trim() !== '');
    const h1 = first >= 0 ? /^# +(.+?)[ \t]*#*[ \t]*$/.exec(lines[first]) : null;
    if (h1) lines.splice(first, 1);
    const body = lines.join('\n');
    const content = filter ? filtrarRegras(body, `${chapter}/${rel}`) : body;
    return {
        chapter,
        rel,
        file: rel.split('/').pop().replace(/\.md$/, ''),
        h1: h1 ? plainText(h1[1]) : null,
        html: markdownToHtml(content),
    };
}
/**
 * Nome de cada página do capítulo: o H1 do arquivo, ou o nome do arquivo. Quando um H1 se repete
 * (ex.: duas versões da Marca, ou Artista Marcial com o mesmo título), acrescenta o nome do arquivo
 * entre parênteses, para não perder o título. Se ainda repetir, usa o caminho. Repetição que sobra
 * falha o build: duas páginas com o mesmo nome não se distinguem no Foundry.
 */
export function pageNames(parts) {
    const names = parts.map((p) => p.h1 ?? p.file);
    // Marca os repetidos antes de trocar qualquer nome: o grupo inteiro muda, não só o primeiro.
    const repeatedNow = () => {
        const counts = new Map();
        for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1);
        return names.map((n) => counts.get(n) > 1);
    };
    repeatedNow().forEach((dup, i) => {
        const { h1, file } = parts[i];
        if (dup && h1 && h1 !== file) names[i] = `${h1} (${file})`;
    });
    repeatedNow().forEach((dup, i) => {
        if (dup) names[i] = parts[i].rel.replace(/\.md$/, '');
    });
    repeatedNow().forEach((dup, i) => {
        if (dup)
            throw new Error(`nome de página repetido no capítulo ${parts[i].chapter}: ${names[i]}`);
    });
    return names;
}
/** JournalEntry por capítulo do Livro Base; uma página por arquivo .md, em ordem de nome. */
export function buildLivroBase({ root, chapters = LIVRO_BASE_CHAPTERS }) {
    return chapters.map((chapter, c) => {
        const id = compendioId('livro-base:capitulo', chapter);
        const dir = join(root, chapter);
        const files = listMarkdown(dir).filter((rel) => {
            const path = `${chapter}/${rel}`;
            return !isExcluded(path) && !isMestre(path);
        });
        const parts = files.map((rel) =>
            basePart(chapter, rel, readFileSync(join(dir, rel), 'utf8'), { filter: true })
        );
        const names = pageNames(parts);
        const pages = parts.map((part, p) =>
            journalPage(id, {
                id: compendioId('livro-base:pagina', `${chapter}/${part.rel}`),
                name: names[p],
                html: part.html,
                level: 1,
                sort: (p + 1) * 100,
            })
        );
        return journalEntry({
            id,
            name: chapter,
            pages,
            sort: (c + 1) * 100,
        });
    });
}
export const METAIS_MESTRE_TITULO = 'Metais e Cores da Nichirin — versão completa';
/** Markdown da versão completa de Metais e Cores (catálogo do gerador de metais): seis metais, doze cores, Batismo, Integração e Aetherion. */
export function metaisMestreMarkdown(catalog) {
    const textos = (lista) =>
        (lista ?? [])
            .map((x) => x?.texto)
            .filter(Boolean)
            .join('\n\n---\n\n');
    return [
        ['Seis Metais', textos(catalog.metais)],
        ['12 Cores', textos(catalog.cores)],
        [
            'Batismo e Integração',
            [catalog.batismo?.texto, catalog.integracao?.texto].filter(Boolean).join('\n\n---\n\n'),
        ],
        ['Aetherion', catalog.aetherion?.texto ?? ''],
    ]
        .filter(([, texto]) => texto)
        .map(([titulo, texto]) => `## ${titulo}\n\n${texto}`)
        .join('\n\n');
}
/**
 * JournalEntry único do Livro do Mestre: uma página por arquivo de LIVRO_MESTRE_FILES, na ordem da lista.
 * Mesma regra de nome e de ID das outras páginas de livro (H1 ou nome do arquivo, ID pelo caminho).
 */
export function buildLivroMestre({ root, chapters = LIVRO_BASE_CHAPTERS, metais = null }) {
    const id = compendioId('livro-mestre:capitulo', LIVRO_MESTRE_ENTRY);
    const parts = LIVRO_MESTRE_FILES.map(({ path }) => {
        const [chapter, ...rest] = path.split('/');
        return basePart(chapter, rest.join('/'), readFileSync(join(root, path), 'utf8'));
    });
    const names = pageNames(parts);
    const pages = parts.map((part, p) =>
        journalPage(id, {
            id: compendioId('livro-mestre:pagina', `${part.chapter}/${part.rel}`),
            name: names[p],
            html: part.html,
            level: 1,
            sort: (p + 1) * 100,
        })
    );
    // Versão completa de Metais e Cores (Batismo, Integração, Aetherion e Dom Oculto): só aqui, nunca em JSON servido.
    if (metais)
        pages.push(
            journalPage(id, {
                id: compendioId('livro-mestre:pagina', 'metais-nichirin:completo'),
                name: METAIS_MESTRE_TITULO,
                html: markdownToHtml(metaisMestreMarkdown(metais)),
                level: 1,
                sort: (pages.length + 1) * 100,
            })
        );
    for (const chapter of chapters) {
        const dir = join(root, chapter);
        if (!existsSync(dir)) continue;
        const files = listMarkdown(dir).filter((rel) => {
            const path = `${chapter}/${rel}`;
            return !isExcluded(path) && !isMestre(path);
        });
        const trechos = [];
        for (const rel of files) {
            const lines = normalizeMarkdown(readFileSync(join(dir, rel), 'utf8')).split('\n');
            const first = lines.findIndex((l) => l.trim() !== '');
            const h1 = first >= 0 ? /^# +(.+?)[ \t]*#*[ \t]*$/.exec(lines[first]) : null;
            if (h1) lines.splice(first, 1);
            const title = h1 ? plainText(h1[1]) : rel.split('/').pop().replace(/\.md$/, '');
            const extracted = extrairTrechosDoMestre(lines.join('\n'), `${chapter}/${rel}`);
            if (extracted) trechos.push(`## ${title}\n\n${extracted}`);
        }
        if (trechos.length) {
            pages.push(
                journalPage(id, {
                    id: compendioId('livro-mestre:pagina', `segredos:${chapter}`),
                    name: `Segredos e Notas do Mestre — ${chapter}`,
                    html: markdownToHtml(trechos.join('\n\n---\n\n')),
                    level: 1,
                    sort: (pages.length + 1) * 100,
                })
            );
        }
    }
    return journalEntry({
        id,
        name: LIVRO_MESTRE_ENTRY,
        pages,
        sort: 100,
    });
}
/**
 * JournalEntry por Respiração (43 arquivos da pasta 03). O nome e a chave vêm do catálogo
 * module/catalogs/breathings.json; arquivo sem entrada no catálogo é erro, não palpite.
 */
export function buildLivroRespiracoes({ root, catalog }) {
    const dir = join(root, RESPIRACOES_FOLDER);
    const byName = new Map(catalog.breathings.map((b) => [b.name, b]));
    const entries = listMarkdown(dir, {
        recursive: false,
    }).map((file) => {
        const titulo = file.replace(/\.md$/, '');
        // O arquivo mantém o título antigo; o catálogo (e portanto o livro) usa o nome oficial no plural.
        const name = TITULO_DO_CATALOGO[titulo] ?? titulo;
        const breathing = byName.get(name);
        if (!breathing) throw new Error(`Respiração sem entrada no catálogo: ${name}`);
        const id = compendioId('livro-respiracoes:respiracao', breathing.key);
        const pages = respiracaoPages(
            id,
            breathing.key,
            name,
            readFileSync(join(dir, file), 'utf8')
        );
        return {
            name,
            id,
            pages,
        };
    });
    entries.sort((a, b) => compareNames(a.name, b.name));
    return entries.map((e, i) =>
        journalEntry({
            id: e.id,
            name: e.name,
            pages: e.pages,
            sort: (i + 1) * 100,
        })
    );
}
