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

    test('Livro do Sistema separa Origens, Classes e capítulos das regras do jogador sem travessões nos títulos', () => {
        const esperado = [
            ['Regras Base', 'Vida e Morte'],
            ['Origens do Caçador', 'Artista Marcial'],
            ['Classes', 'Mestre de Batalha'],
            ['Dons do Sangue', 'Sangue'],
            ['Combate', 'Manobras de Combate'],
            ['Respirações', 'Fragmentos'],
            ['Marca do Caçador', 'Marca do Caçador'],
            ['Armas e Pactos', 'Lâmina Carmesim'],
            ['Metais e Cores da Nichirin', 'Aetherion'],
            ['Status e Condições', 'Tipos de Dano'],
            ['Onis e Kekkijutsu', 'Kekkijutsu'],
            ['Origens de Oni', 'Oni'],
        ];
        for (const [capTitulo, keyword] of esperado) {
            const cap = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === capTitulo);
            assert.ok(cap, `capítulo ausente: ${capTitulo}`);
            const texto = norm(cap.paginas.map((p) => p.html).join('\n'));
            assert.ok(texto.length > 500, `conteúdo curto em ${capTitulo}`);
            assert.ok(texto.includes(norm(keyword)), `palavra-chave "${keyword}" ausente em ${capTitulo}`);
        }
        const origens = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === 'Origens do Caçador');
        assert.equal(origens.paginas.length, 12, 'exatamente as 12 Origens sem duplicata');
        const classes = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === 'Classes');
        assert.equal(classes.paginas.length, 6, 'visão geral + 5 Classes separadas (sem Dons)');
        const dons = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === 'Dons do Sangue');
        assert.equal(dons.paginas.length, 1, 'Dons do Sangue em capítulo próprio');
        const metais = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === 'Metais e Cores da Nichirin');
        assert.equal(metais.paginas.length, 2, 'Aetherion v3.1 + Liga Universal (sem legado Seis Metais)');
        for (const cap of LIVRO_SISTEMA.capitulos) {
            assert.equal(cap.titulo.includes('—'), false, `travessão no capítulo: ${cap.titulo}`);
            for (const p of cap.paginas) {
                assert.equal(p.titulo.includes('—'), false, `travessão na página: ${p.titulo}`);
            }
        }
    });

    test('buildContext entrega a página selecionada do Livro do Sistema na aba SISTEMA', () => {
        const statusCap = LIVRO_SISTEMA.capitulos.find((c) => c.titulo === 'Status e Condições');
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
