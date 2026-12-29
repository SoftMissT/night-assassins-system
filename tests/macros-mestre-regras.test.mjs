/**
 * Testes das regras puras das novas macros do Mestre:
 * - module/core/marcos.mjs (Conceder Marco)
 * - module/core/batch-resources.mjs (PDV/PDK em lote)
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    MARCOS_FLAG_KEY,
    MARCOS_FLAG_SCOPE,
    aplicarMarco,
    formatarCardMarco,
    listarMarcosDoNivel,
    normalizarMarcos,
} from '../module/core/marcos.mjs';
import {
    BATCH_RESOURCE_KEYS,
    aplicarDeltaEmLote,
    aplicarDeltaRecurso,
    formatarCardLote,
} from '../module/core/batch-resources.mjs';

describe('marcos.mjs (regra pura)', () => {
    test('constantes da flag são compatíveis com o escopo do sistema', () => {
        assert.equal(MARCOS_FLAG_SCOPE, 'night-assassins');
        assert.equal(MARCOS_FLAG_KEY, 'marcos');
    });

    test('listarMarcosDoNivel devolve marcos do catálogo para slayer e oni', () => {
        const slayerN4 = listarMarcosDoNivel('slayer', 4);
        assert.ok(Array.isArray(slayerN4));
        assert.ok(slayerN4.length > 0);
        assert.equal(slayerN4[0].nivel, 4);
        assert.equal(slayerN4[0].automatico, false);

        assert.deepEqual(listarMarcosDoNivel('slayer', 0), []);
        assert.deepEqual(listarMarcosDoNivel('npc', 4), []);
    });

    test('normalizarMarcos descarta itens inválidos e preserva os válidos', () => {
        const out = normalizarMarcos([
            null,
            { titulo: '' },
            { id: 'm1', titulo: '  Primeiro Marco  ', texto: '  Detalhe ', nivel: 3 },
        ]);
        assert.equal(out.length, 1);
        assert.deepEqual(out[0], {
            id: 'm1',
            titulo: 'Primeiro Marco',
            texto: 'Detalhe',
            nivel: 3,
            origem: 'mestre',
            concedidoEm: '',
        });
    });

    test('aplicarMarco exige título e acrescenta registro sem mutar entrada', () => {
        const err = aplicarMarco([], { titulo: '   ', texto: 'Algo' });
        assert.equal(err.ok, false);
        assert.ok(err.reason.includes('título'));

        const iniciais = [{ id: 'm1', titulo: 'Marco 1', texto: '', nivel: 1 }];
        const res = aplicarMarco(iniciais, {
            id: 'm2',
            titulo: 'Integração II Simbiose',
            texto: 'Vínculo aprofundado com a arma.',
            nivel: 4,
            concedidoEm: '2026-12-29',
        });
        assert.equal(res.ok, true);
        assert.equal(res.automatico, false);
        assert.equal(res.marcos.length, 2);
        assert.equal(iniciais.length, 1);
        assert.equal(res.registro.titulo, 'Integração II Simbiose');
        assert.equal(res.registro.nivel, 4);
    });

    test('formatarCardMarco escapa HTML no nome, título e texto', () => {
        const html = formatarCardMarco('<script>x</script>', {
            titulo: '<b>Marco</b>',
            texto: 'Texto & detalhe',
            nivel: 6,
        });
        assert.ok(!html.includes('<script>'));
        assert.ok(html.includes('&lt;script&gt;x&lt;/script&gt;'));
        assert.ok(html.includes('&lt;b&gt;Marco&lt;/b&gt;'));
        assert.ok(html.includes('Texto &amp; detalhe'));
        assert.ok(html.includes('Nível 6'));
    });
});

describe('batch-resources.mjs (regra pura)', () => {
    const slayer = (pdv, pdr, name = 'Caçador') => ({
        name,
        type: 'slayer',
        system: { resources: { pdv, pdr } },
    });
    const oni = (pdv, pdk, name = 'Oni') => ({
        name,
        type: 'oni',
        system: { resources: { pdv, pdk } },
    });

    test('exporta as chaves pdv, pdr e pdk', () => {
        assert.deepEqual(BATCH_RESOURCE_KEYS, ['pdv', 'pdr', 'pdk']);
    });

    test('aplicarDeltaRecurso respeita limites [0, max] e rejeita recurso incompatível', () => {
        const s = slayer({ value: 18, max: 20 }, { value: 2, max: 10 });
        const cura = aplicarDeltaRecurso(s, 'pdv', 10);
        assert.equal(cura.ok, true);
        assert.equal(cura.after, 20);
        assert.equal(cura.delta, 2);

        const dano = aplicarDeltaRecurso(s, 'pdr', -5);
        assert.equal(dano.ok, true);
        assert.equal(dano.after, 0);
        assert.equal(dano.delta, -2);

        const pdkNoSlayer = aplicarDeltaRecurso(s, 'pdk', 3);
        assert.equal(pdkNoSlayer.ok, false);

        const o = oni({ value: 10, max: 30 }, { value: 4, max: 12 });
        const pdrNoOni = aplicarDeltaRecurso(o, 'pdr', 2);
        assert.equal(pdrNoOni.ok, false);

        const pdkNoOni = aplicarDeltaRecurso(o, 'pdk', 5);
        assert.equal(pdkNoOni.ok, true);
        assert.equal(pdkNoOni.after, 9);
    });

    test('aplicarDeltaRecurso rejeita delta zero, inválido ou tipo não suportado', () => {
        const s = slayer({ value: 10, max: 20 }, { value: 5, max: 10 });
        assert.equal(aplicarDeltaRecurso(s, 'pdv', 0).ok, false);
        assert.equal(aplicarDeltaRecurso(s, 'pdv', 'abc').ok, false);
        assert.equal(aplicarDeltaRecurso(s, 'folego', 1).ok, false);
        assert.equal(aplicarDeltaRecurso({ type: 'npc' }, 'pdv', 1).ok, false);
    });

    test('aplicarDeltaEmLote deduplica o mesmo ator e separa aplicados de ignorados', () => {
        const s = slayer({ value: 5, max: 20 }, { value: 5, max: 10 }, 'Kanao');
        const o = oni({ value: 10, max: 30 }, { value: 4, max: 12 }, 'Akaza');
        const res = aplicarDeltaEmLote([s, s, o], 'pdr', -2);
        assert.equal(res.applied.length, 1);
        assert.equal(res.applied[0].after, 3);
        assert.equal(res.skipped.length, 1);
        assert.equal(res.skipped[0].name, 'Akaza');
    });

    test('formatarCardLote gera resumo seguro com aplicados e ignorados', () => {
        const s = slayer({ value: 5, max: 20 }, { value: 5, max: 10 }, '<Kanao>');
        const o = oni({ value: 10, max: 30 }, { value: 4, max: 12 }, 'Akaza');
        const res = aplicarDeltaEmLote([s, o], 'pdr', 3);
        const html = formatarCardLote(res);
        assert.ok(html.includes('PDR +3'));
        assert.ok(html.includes('&lt;Kanao&gt;'));
        assert.ok(html.includes('5 → 8 / 10'));
        assert.ok(html.includes('Ignorados (1)'));
    });
});
