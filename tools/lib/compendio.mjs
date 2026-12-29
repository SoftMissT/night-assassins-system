import { createHash } from 'node:crypto';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
/** ID de 16 hex estável: mesma chave, mesmo ID em qualquer build. */
export const compendioId = (namespace, key) =>
    createHash('sha256').update(`night-assassins:${namespace}:${key}`).digest('hex').slice(0, 16);
/** Ordem alfabética sem acento e sem caixa; desempata pelo texto cru, então não depende de locale. */
export function compareNames(a, b) {
    const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
    const x = fold(a);
    const y = fold(b);
    if (x !== y) return x < y ? -1 : 1;
    if (a === b) return 0;
    return a < b ? -1 : 1;
}
/** Falha se algum _id ou _key de entrada/página se repetir dentro do mesmo pack. */
export function assertUnique(entries) {
    const ids = new Set();
    const keys = new Set();
    for (const entry of entries) {
        for (const [id, key] of [
            [entry._id, entry._key],
            ...entry.pages.map((p) => [p._id, p._key]),
        ]) {
            if (ids.has(id)) throw new Error(`ID repetido no pack: ${id}`);
            if (keys.has(key)) throw new Error(`_key repetida no pack: ${key}`);
            ids.add(id);
            keys.add(key);
        }
    }
}
/** Grava um JSON por entrada numa pasta de fonte de pack. Só apaga pastas de livro. */
export function writeJournalSources(dir, entries) {
    if (!/^livro-/.test(basename(dir))) throw new Error(`Pasta de fonte inesperada: ${dir}`);
    assertUnique(entries);
    rmSync(dir, {
        recursive: true,
        force: true,
    });
    mkdirSync(dir, {
        recursive: true,
    });
    for (const entry of entries) {
        writeFileSync(join(dir, `${entry._id}.json`), JSON.stringify(entry, null, 2) + '\n');
    }
    return entries.length;
}
/** Página de texto HTML (formato 1) de um JournalEntry. */
export function journalPage(entryId, { id, name, html, level, sort }) {
    return {
        _id: id,
        _key: `!journal.pages!${entryId}.${id}`,
        name,
        type: 'text',
        title: {
            show: true,
            level,
        },
        image: {},
        text: {
            format: 1,
            content: html,
        },
        video: {
            controls: true,
            volume: 0.5,
        },
        src: null,
        system: {},
        sort,
        flags: {},
    };
}
/** JournalEntry com suas páginas. */
export function journalEntry({ id, name, pages, sort }) {
    return {
        _id: id,
        _key: `!journal!${id}`,
        name,
        pages,
        folder: null,
        sort,
        flags: {},
    };
}
