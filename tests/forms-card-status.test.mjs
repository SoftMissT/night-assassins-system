/**
 * Cartão da Forma tipada (F): o status aplicado aparece pelo nome de statuses.mjs, não pela chave interna. Todo
 * `apply.status` das Formas do pacote tem id conhecido em STATUSES; o que não tem fica listado como exceção com motivo.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { STATUSES } from '../module/core/statuses.mjs';

const PACK = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const ids = new Map(STATUSES.map((s) => [s.id, s.name]));
const docs = readdirSync(PACK)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${PACK}${f}`, 'utf8')))
    .filter((d) => ['form', 'form-combo'].includes(d.type));

test('cegueira_parcial e restricao têm nome de exibição em STATUSES', () => {
    assert.equal(ids.get('cegueira_parcial'), 'Cegueira Parcial');
    assert.ok(ids.get('restricao'), 'restricao sem nome');
});

test('todo apply.status das Formas do pacote resolve para um status de STATUSES', () => {
    const sem = [];
    for (const d of docs)
        for (const l of d.system.levels ?? [])
            for (const a of l.apply ?? [])
                if (!ids.has(a.status)) sem.push(`${d.name} N${l.level}: ${a.status}`);
    assert.deepEqual(sem, [], 'status sem nome de exibição');
});
