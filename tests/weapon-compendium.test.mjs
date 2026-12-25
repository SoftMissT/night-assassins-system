import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { WEAPONS } from '../module/core/weapons.mjs';
import { buildWeaponDocuments, weaponDocumentId } from '../tools/build-weapon-pack-sources.mjs';

const root = new URL('../', import.meta.url);
const catalog = JSON.parse(readFileSync(new URL('module/catalogs/weapons.json', root), 'utf8'));
/** IDs do pack armas-cacador antes deste trabalho (desempacotados do pack existente). */
const snapshot = JSON.parse(readFileSync(new URL('tests/fixtures/weapon-pack-ids.json', root), 'utf8'));

test('compêndio de armas: uma entrada por arma do catálogo, sem perder nenhuma', () => {
    const documents = buildWeaponDocuments();
    assert.equal(catalog.weapons.length, WEAPONS.length);
    assert.equal(documents.size, WEAPONS.length);
    const names = new Set([...documents.values()].map((d) => d.system.catalogId));
    assert.deepEqual([...names].sort(), WEAPONS.map((w) => w.id).sort());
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
