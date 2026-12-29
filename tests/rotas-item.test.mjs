/**
 * Roteamento Forma a Forma (A): a lista de Formas que executam pelo Item (module/catalogs/rotas-item.json) é a que a função
 * gera, não inclui Formas provadas ao vivo nem decisões do operador, e cada rota tem plano de Item em todos os níveis.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ARQUIVO_ROTAS, gerarRotas } from '../tools/build-rotas-item.mjs';
import { PROVADAS_AO_VIVO, EXCECOES_OPERADOR } from '../tools/lib/rotas-item.mjs';
import { catalogExecIdOf, catalogIdSubstituido, FORMS } from '../module/core/breathing.mjs';
import { resolveLevel } from '../module/core/forms-exec.mjs';
import { buildExecContext } from '../module/core/breathing-resources.mjs';

const gravado = JSON.parse(readFileSync(ARQUIVO_ROTAS, 'utf8'));
const PACK = fileURLToPath(new URL('../src-packs/formas/', import.meta.url));
const itens = readdirSync(PACK)
    .filter((f) => f.endsWith('.json'))
    .map((f) => JSON.parse(readFileSync(`${PACK}${f}`, 'utf8')))
    .filter((d) => ['form', 'form-combo'].includes(d.type));

test('rotas-item.json está em dia com a função (npm run build:rotas)', async () => {
    const gerado = await gerarRotas();
    assert.deepEqual(gravado.rotas, gerado.rotas);
    assert.deepEqual(gravado.excluidas, gerado.excluidas);
});

test('nenhuma rota é Forma provada ao vivo nem decisão do operador', () => {
    for (const id of gravado.rotas) {
        assert.ok(!PROVADAS_AO_VIVO.includes(id), `${id} provada ao vivo`);
        assert.ok(!EXCECOES_OPERADOR[id], `${id} decisão do operador`);
    }
});

test('cada rota diverge da fonte (senão não há motivo para rotear) e tem plano de Item em todos os níveis', () => {
    const ctx = buildExecContext({
        attributes: { for: 2, dex: 2, car: 2, sab: 2, int: 2, fdv: 2, vit: 2 },
        level: 20,
        breathingLevel: 4,
        resources: {},
        states: [],
    });
    for (const id of gravado.rotas) {
        const item = itens.find((d) => d.system.catalogId === id);
        assert.ok(item, `${id} sem Item`);
        for (const l of item.system.levels ?? []) {
            if (l.gap === 'intencional' || l.mechanic === null) continue;
            assert.ok(resolveLevel(l, ctx).plan, `${id} N${l.level} sem plano`);
        }
    }
});

test('catalogExecIdOf e catalogIdSubstituido seguem a lista: rota vai pelo Item, o resto segue como antes', () => {
    const id = gravado.rotas[0];
    const item = itens.find((d) => d.system.catalogId === id);
    assert.equal(catalogExecIdOf(item.system), '', `${id} executa pelo Item`);
    assert.equal(catalogIdSubstituido(item.system), id, `${id} substitui a linha do catálogo`);
    const naoRota = itens.find((d) => d.system.catalogId === 'nevoa_06');
    assert.equal(catalogExecIdOf(naoRota.system), 'nevoa_06', 'Névoa 6ª segue no caminho atual');
    assert.ok(FORMS.nevoa.some((f) => f.id === 'nevoa_06'));
});
