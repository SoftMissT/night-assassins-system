/**
 * Custo de PDR do catálogo x Itens das fichas (decisão do operador: "o custo de PDR é o que está no markdown").
 * Roda sempre, contra as 43 Respirações (snapshot em tests/fixtures/formas-43.json), sem a pasta de fichas.
 *
 * Falha se algum nível do catálogo com custo numérico no Item divergir. Os níveis com custos concorrentes
 * (variações com custo diferente para o mesmo nível) não são gravados; ficam fixados na lista abaixo até o
 * operador decidir, e qualquer mudança nessa lista também falha.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { planPdrSync, pdrDivergences, applyPdrChanges, renderPdrReport, CUSTO_VARIAVEL_FONTE } from '../tools/sync-catalogo-pdr.mjs';
import { ITEMS_43 } from './helpers/formas-43.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CATALOG_PATH = join(ROOT, 'module', 'catalogs', 'breathings.json');

/** Níveis com custos concorrentes na ficha (Sol 5, Variação 1 com 4/5 PDR e Variação 2 com 7/9). Decisão pendente. */
const PENDING_CONCURRENT = ['sol_05 N3', 'sol_05 N4'];

const catalogRaw = readFileSync(CATALOG_PATH, 'utf8');
const catalog = JSON.parse(catalogRaw);
const items = ITEMS_43;

describe('Custo de PDR: catálogo x Itens (sempre roda)', () => {
    test('nenhum nível do catálogo com custo numérico no Item diverge (exceto os concorrentes pendentes)', () => {
        assert.deepEqual(pdrDivergences(catalog, items), []);
    });

    test('os níveis com custos concorrentes são só os pendentes conhecidos', () => {
        const plan = planPdrSync(catalog, items);
        assert.deepEqual(plan.ambiguous.map((a) => `${a.id} N${a.level}`), PENDING_CONCURRENT);
    });

    test('exceções de custo variável da fonte (flores_01 N2-N4, tempo_08 N3-N4) ficam mantidas, nunca gravadas', () => {
        // flores_01: "pagando 1 PDR por semente ativada" (Respiração das Flores.md:L62-L86).
        // tempo_08: "Pode gastar 2 PDR para receber +3", custo por uso; o nível não tem custo fixo (Respiração do Tempo.md:L192-L220).
        const plan = planPdrSync(catalog, items);
        const written = new Set(plan.changes.map((c) => `${c.id} N${c.level}`));
        for (const k of CUSTO_VARIAVEL_FONTE) {
            const [id, n] = k.split(' N');
            assert.ok(plan.composite.some((x) => x.id === id && x.level === Number(n)), `${k} mantido`);
            assert.equal(written.has(k), false, `${k} não é gravado`);
        }
    });

    test('custo nulo e composto no Item nunca são gravados no catálogo', () => {
        const plan = planPdrSync(catalog, items);
        assert.ok(plan.kept.length > 0 && plan.composite.length > 0);
        const written = new Set(plan.changes.map((c) => `${c.id} N${c.level}`));
        for (const x of [...plan.kept, ...plan.composite]) assert.equal(written.has(`${x.id} N${x.level}`), false, `${x.id} N${x.level}`);
    });

    test('o relatório traz as seções de antes/depois e dos casos mantidos', () => {
        const text = renderPdrReport(planPdrSync(catalog, items));
        for (const h of ['## Gravados: antes -> depois', 'Mantidos: custo nulo no Item', 'Mantidos: custo composto', 'Mantidos: custos concorrentes']) {
            assert.ok(text.includes(h), h);
        }
    });
});

describe('Custo de PDR: escrita cirúrgica do catálogo (sempre roda)', () => {
    test('troca só o número de "cost" do nível indicado, preservando o resto do texto', () => {
        const raw = '{\r\n  "forms": {\r\n    "x": [\r\n      {\r\n        "id": "x_01",\r\n        "levels": [\r\n          {\r\n            "level": 2,\r\n            "cost": 3,\r\n            "damage": "1d6"\r\n          }\r\n        ]\r\n      }\r\n    ]\r\n  }\r\n}\r\n';
        const next = applyPdrChanges(raw, [{ id: 'x_01', level: 2, before: 3, after: 5 }]);
        assert.equal(next, raw.replace('"cost": 3', '"cost": 5'));
        assert.equal(JSON.parse(next).forms.x[0].levels[0].cost, 5);
    });

    test('recusa a troca quando o custo atual não é o planejado', () => {
        const raw = '{"forms": {"x": [{"id": "x_01", "levels": [{"level": 2, "cost": 3}]}]}}';
        assert.throws(() => applyPdrChanges(raw, [{ id: 'x_01', level: 2, before: 4, after: 5 }]), /diferente do planejado/);
    });
});
