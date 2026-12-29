import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLivroSistema, LIVRO_SISTEMA_OUT } from '../tools/build-livro-sistema.mjs';
import { buildContext } from '../module/core/journal-data.mjs';
import { norm } from './helpers/norm.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';

const ROOT = new URL('../', import.meta.url);
const LIVRO_SISTEMA = JSON.parse(readFileSync(new URL(LIVRO_SISTEMA_OUT, ROOT), 'utf8'));

describe('Diário J — Livro do Sistema (aba SISTEMA)', () => {
    test('JSON gerado em disco usa LF e coincide integralmente com buildLivroSistema()', sourceOpts(), () => {
        const raw = readFileSync(new URL(LIVRO_SISTEMA_OUT, ROOT));
        assert.equal(raw.includes(13), false, `${LIVRO_SISTEMA_OUT} deve usar LF`);
        assert.deepEqual(JSON.parse(raw.toString('utf8')), buildLivroSistema());
    });

    test('Livro do Sistema expõe os capítulos das regras do jogador com conteúdo integral', () => {
        const esperado = [
            ['01 - Regras Base', 'Vida e Morte'],
            ['02 - Combate', 'Manobras de Combate'],
            ['06 - Status e Condições', 'Tipos de Dano'],
            ['Respirações', 'Fragmentos'],
            ['04 - Marca do Caçador', 'Marca do Caçador'],
            ['05 - Armas e Pactos', 'Lâmina Carmesim'],
            ['11 - Onis e Kekkijutsu', 'Kekkijutsu'],
        ];
        for (const [capTitulo, keyword] of esperado) {
            const cap = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === capTitulo);
            assert.ok(cap, `capítulo ausente: ${capTitulo}`);
            const texto = norm(cap.paginas.map((p) => p.html).join('\n'));
            assert.ok(texto.length > 500, `conteúdo curto em ${capTitulo}`);
            assert.ok(texto.includes(norm(keyword)), `palavra-chave "${keyword}" ausente em ${capTitulo}`);
        }
    });

    test('buildContext entrega a página selecionada do Livro do Sistema na aba SISTEMA', () => {
        const statusCap = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === '06 - Status e Condições');
        const page = statusCap.paginas.find((p) => norm(p.html).includes('Sangramento'));
        assert.ok(page, 'página com Sangramento presente em 06 - Status e Condições');

        const onSystem = buildContext(
            {},
            { tab: 'system' },
            { isGM: false, livro: { catalogo: LIVRO_SISTEMA, selecionada: `pag:${page.id}` } }
        );
        assert.equal(onSystem.system.livro.selecionada.id, page.id);
        assert.ok(norm(onSystem.system.livro.selecionada.html).includes('Sangramento'));
    });
});
