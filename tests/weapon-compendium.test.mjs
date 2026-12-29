import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEAPONS } from '../module/core/weapons.mjs';
import {
    buildWeaponDocuments,
    buildWeaponFolders,
    weaponDocumentId,
} from '../tools/build-weapon-pack-sources.mjs';

const root = new URL('../', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('module/catalogs/weapons.json', root), 'utf8'));
/** IDs do pack armas-cacador antes deste trabalho (desempacotados do pack existente). */
const snapshot = JSON.parse(readFileSync(new URL('tests/fixtures/weapon-pack-ids.json', root), 'utf8'));

test('compêndio de armas: cada arma do catálogo e sua versão de treino, sem perder nenhuma', () => {
    const documents = buildWeaponDocuments();
    assert.equal(catalog.weapons.length, WEAPONS.length);
    assert.equal(documents.size, WEAPONS.length * 2);
    const names = new Set([...documents.values()].map((d) => d.system.catalogId));
    assert.deepEqual([...names].sort(), WEAPONS.flatMap((w) => [w.id, `${w.id}-treino`]).sort());
});

test('IDs do compêndio de armas continuam os mesmos do pack já publicado', () => {
    const documents = buildWeaponDocuments();
    assert.equal(snapshot.length, WEAPONS.length, 'snapshot cobre o catálogo inteiro');
    const byCatalog = new Map([...documents.values()].map((d) => [d.system.catalogId, d]));
    for (const row of snapshot) {
        const doc = byCatalog.get(row.catalogId);
        assert.ok(doc, `arma ausente do compêndio: ${row.catalogId}`);
        assert.equal(doc._id, row._id, row.catalogId);
        assert.equal(doc._key, `!items!${row._id}`, row.catalogId);
        assert.equal(doc.name, row.name, row.catalogId);
    }
});

test('build de armas é determinístico e o ID vem só do catálogo', () => {
    const a = [...buildWeaponDocuments().keys()];
    const b = [...buildWeaponDocuments().keys()];
    assert.deepEqual(a, b);
    assert.equal(weaponDocumentId('arco_longo'), '5cbadb44e7ff3922');
});

test('texto das armas sem marcação markdown sobrando ("**", "*(")', () => {
    const strings = [];
    const walk = (v) => {
        if (typeof v === 'string') strings.push(v);
        else if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
    for (const doc of buildWeaponDocuments().values()) walk(doc);
    const sobras = strings.filter((s) => s.includes('*') || /\[\[|^#{1,6} /.test(s));
    assert.deepEqual(sobras, []);
});

test('compêndio de armas organiza todas as 98 armas em pastas por tipo', () => {
    const folders = buildWeaponFolders();
    const folderIds = new Set(folders.map((f) => f._id));
    assert.equal(folders.length, 5);
    const documents = buildWeaponDocuments();
    for (const doc of documents.values()) {
        assert.ok(folderIds.has(doc.folder), `${doc.name}: pasta inválida (${doc.folder})`);
    }
});
