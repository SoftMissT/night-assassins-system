import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildRitoPatente, RITO_OUT, RITO_SOURCE } from '../tools/build-combate-j.mjs';
import { buildContext } from '../module/core/journal-data.mjs';
import { WEAPONS } from '../module/core/weapons.mjs';
import { norm } from './helpers/norm.mjs';

const ROOT = new URL('../', import.meta.url);
const LIVRO_SISTEMA = JSON.parse(
    readFileSync(new URL('module/catalogs/livro-sistema.json', ROOT), 'utf8')
);

describe('Diário J — Rito da Patente e Armas de Treino (aba SISTEMA)', () => {
    test('JSON gerado em disco usa LF e coincide integralmente com buildRitoPatente()', () => {
        const raw = readFileSync(new URL(RITO_OUT, ROOT));
        assert.equal(raw.includes(13), false, 'rito-patente.json deve usar LF');
        const onDisk = JSON.parse(raw.toString('utf8'));
        if (existsSync(new URL(RITO_SOURCE, ROOT))) {
            assert.deepEqual(onDisk, buildRitoPatente());
        }
    });

    test('Livro do Sistema inclui o Rito da Patente e o catálogo com as 49 armas de treino no capítulo 02 - Combate', () => {
        const combate = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === '02 - Combate');
        assert.ok(combate, 'capítulo 02 - Combate presente');

        const ritoPage = combate.paginas.find((p) => norm(p.titulo).includes('Rito da Batalha de Patente'));
        const armasPage = combate.paginas.find((p) => p.titulo === 'Armas de Treino');
        assert.ok(ritoPage, 'página do Rito da Patente presente em 02 - Combate');
        assert.ok(armasPage, 'página Armas de Treino presente em 02 - Combate');
        assert.ok(ritoPage.html.length > 200);
        assert.ok(armasPage.html.length > 200);

        const ritoHtml = norm(ritoPage.html);
        assert.ok(ritoHtml.includes('3 Marcas Técnicas'));
        assert.ok(ritoHtml.includes('empate é da Defesa'));
        assert.ok(ritoHtml.includes('máximo 2 Marcas na mesma rodada'));
        assert.ok(ritoHtml.includes('Desarmar'));
        assert.ok(ritoHtml.includes('Derrubar'));
        assert.ok(ritoHtml.includes('Fintar'));
        assert.ok(ritoHtml.includes('Guarda técnica'));
        assert.ok(ritoHtml.includes('Respirações no duelo'));

        const armasHtml = norm(armasPage.html.replace(/&amp;/g, '&'));
        assert.ok(armasHtml.includes('Arma de treino: sem dano'));
        assert.ok(armasHtml.includes('Marca Técnica'));
        for (const w of WEAPONS) {
            assert.ok(armasHtml.includes(norm(`${w.name} (Treino)`)), `arma ausente: ${w.name}`);
        }
    });

    test('buildContext entrega a página Armas de Treino no Livro do Sistema quando selecionada', () => {
        const combate = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === '02 - Combate');
        const armasPage = combate.paginas.find((p) => p.titulo === 'Armas de Treino');
        const onSystem = buildContext(
            {},
            { tab: 'system' },
            { isGM: false, livro: { catalogo: LIVRO_SISTEMA, selecionada: `pag:${armasPage.id}` } }
        );
        assert.equal(onSystem.system.livro.selecionada.id, armasPage.id);
        assert.ok(norm(onSystem.system.livro.selecionada.html).includes('Catálogo de Armas de Treino'));
    });
});
