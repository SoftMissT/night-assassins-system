import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { audit, buildReport, levelState, PRIORITY, REPORT_PATH } from '../tools/audit-formas.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
const SCRIPT = fileURLToPath(new URL('../tools/audit-formas.mjs', import.meta.url));
// As fichas ficam em plans/docs-sistema (fora do git): sem a fonte completa, só pulam os testes que a leem.
test('nível ausente na ficha é intencional; só o que o catálogo perdeu é defeito', () => {
    assert.equal(levelState('sim', true), 'ok');
    assert.equal(levelState('sim', false), 'perdeu');
    assert.equal(levelState('x', false), 'intencional');
    assert.equal(levelState('-', false), 'intencional');
    assert.equal(levelState('x', true), 'amais');
    assert.equal(levelState('ns', true), 'naoSepara');
    assert.equal(levelState('?', true), 'incerto');
});
test(
    '--dry lê as 43 fichas e as 36 Respirações do catálogo sem gravar o relatório',
    sourceOpts(),
    () => {
        const read = () => (existsSync(REPORT_PATH) ? readFileSync(REPORT_PATH, 'utf8') : null);
        const before = read();
        const run = spawnSync(process.execPath, [SCRIPT, '--dry'], {
            encoding: 'utf8',
        });
        assert.equal(run.status, 0, run.stderr);
        assert.match(run.stdout, /"sheets": 43,/);
        assert.match(run.stdout, /"catalogBreathings": 37,/);
        assert.equal(read(), before);
    }
);
test('toda Forma da ficha e toda entrada do catálogo aparece uma vez', sourceOpts(), () => {
    const { breathings, order, missingSheets, totals } = audit();
    assert.deepEqual(missingSheets, []);
    assert.equal(totals.pairs + totals.catalogOnly, totals.catalogForms);
    assert.equal(totals.pairsWithForm + totals.docOnly, totals.docForms);
    const levels = Object.values(totals.states).reduce((sum, n) => sum + n, 0);
    assert.equal(levels, totals.catalogForms * 4);
    assert.deepEqual(order.slice(0, PRIORITY.length), [...PRIORITY]);
    assert.equal(new Set(order).size, 43);
    assert.deepEqual(
        breathings
            .filter((b) => !b.catalogCount)
            .map((b) => b.key)
            .sort(),
        ['ameixeira', 'estrelas', 'macaco', 'nevasca', 'tartaruga', 'tormenta']
    );
});
test('combo sai do rótulo, não de "combinação" solta no texto', sourceOpts(), () => {
    const { breathings } = audit();
    const lines = (key) =>
        breathings.find((b) => b.key === key).sections.flatMap((s) => s.combos.map((c) => c.line));
    assert.deepEqual(lines('sangue'), []);
    assert.deepEqual(lines('grama'), [196]);
    assert.deepEqual(lines('aranha'), [96, 122]);
});
test('o relatório traz as 43 Respirações', sourceOpts(), () => {
    const result = audit();
    const report = buildReport(result);
    for (const b of result.breathings) assert.ok(report.includes(b.name), b.key);
});
