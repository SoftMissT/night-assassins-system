/**
 * Diálogos de confirmação em português e Cancelar que não devolve a string 'cancel'.
 *
 * - Todo DialogV2.confirm do sistema passa por nasConfirm (rolls.mjs), com rótulos "Sim"/"Não". O DialogV2 usa
 *   "Yes"/"No" por padrão; esta guarda falha se alguém chamar DialogV2.confirm direto.
 * - O retorno do callback de botão é o `action` quando é nulo: um Cancelar com `() => null` devolve 'cancel' (truthy).
 *   Por isso o Cancelar devolve `false`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { reset } from './helpers/foundry-stubs.mjs';
const MODULE = fileURLToPath(new URL('../module/', import.meta.url));

function arquivosMjs(dir) {
    return readdirSync(dir).flatMap((f) => {
        const p = join(dir, f);
        return statSync(p).isDirectory() ? arquivosMjs(p) : p.endsWith('.mjs') ? [p] : [];
    });
}
const FONTES = arquivosMjs(MODULE).map((p) => [
    p.replace(MODULE, 'module/').replace(/\\/g, '/'),
    readFileSync(p, 'utf8'),
]);
test('nenhum DialogV2.confirm direto: tudo passa por nasConfirm (rótulos Sim/Não)', () => {
    const fora = FONTES.filter(
        ([rel, src]) => !rel.endsWith('apps/rolls.mjs') && /DialogV2\.confirm\(/.test(src)
    ).map(([rel]) => rel);
    assert.deepEqual(fora, []);
});
test('nasConfirm põe Sim e Não por padrão, e aceita rótulo próprio', async () => {
    reset();
    const { DialogV2 } = foundry.applications.api;
    let visto = null;
    DialogV2.confirm = async (opts) => {
        visto = opts;
        return true;
    };
    const { nasConfirm } = await import('../module/apps/rolls.mjs');
    assert.equal(
        await nasConfirm({
            window: {
                title: 'X',
            },
            content: '<p>?</p>',
        }),
        true
    );
    assert.equal(visto.yes.label, 'Sim');
    assert.equal(visto.no.label, 'Não');
    assert.ok(visto.classes.includes('nas-dialog'), 'usa a paleta da ficha');
    await nasConfirm({
        window: {
            title: 'Y',
        },
        content: '',
        yes: {
            label: 'Descer para o nível 3',
        },
    });
    assert.equal(visto.yes.label, 'Descer para o nível 3');
    assert.equal(visto.no.label, 'Não');
});
test("nenhum Cancelar devolve null (DialogV2 trocaria por 'cancel', truthy)", () => {
    const ruins = FONTES.filter(([, src]) =>
        /action:\s*'cancel'[^}\n]*callback:\s*\(\)\s*=>\s*null/.test(src)
    ).map(([rel]) => rel);
    assert.deepEqual(ruins, []);
});
test('Cancelar de DialogV2.wait com callback devolve false em todo o sistema', () => {
    const ruins = FONTES.filter(([, src]) =>
        /label:\s*t\('NA\.Dual\.Cancel'\)[\s\S]{0,120}callback:\s*\(\)\s*=>\s*null/.test(src)
    ).map(([rel]) => rel);
    assert.deepEqual(ruins, []);
});
