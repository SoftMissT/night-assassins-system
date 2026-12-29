import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import { hasNorm } from './helpers/norm.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
import {
    buildMetaisDoJogador,
    buildMetaisNichirin,
    METAIS_ID,
    METAIS_OUT,
} from '../tools/build-metais-j.mjs';

const LIVRO_MESTRE_PACK_PATH = fileURLToPath(
    new URL('../src-packs/livro-mestre/477802369f1e1527.json', import.meta.url)
);

const NOMES_METAIS_FONTE = [
    'Ferro de Areia Solar',
    'Aço Estelar',
    'Bronze de Sino',
    'Prata de Luto',
    'Aço de Trilho',
    'Ferro Negro de Relicário',
];

const NOMES_CORES_FONTE = [
    'Cinza',
    'Laranja',
    'Azul',
    'Verde',
    'Branca',
    'Preta',
    'Dourada',
    'Roxa',
    'Coral',
    'Rosa',
    'Vermelha',
    'Âmbar',
];

const NOMES_ESTAGIOS_FONTE = ['Dualidade', 'Simbiose', 'Unificação', 'Identidade'];

describe('Catálogo Metais e Cores da Nichirin (Diário J)', () => {
    const jogador = JSON.parse(readFileSync(METAIS_OUT, 'utf8'));
    const livroMestre = JSON.parse(readFileSync(LIVRO_MESTRE_PACK_PATH, 'utf8'));

    it('catálogo do jogador em disco usa LF, vem do gerador e só tem metais e cores', sourceOpts(), () => {
        const raw = readFileSync(METAIS_OUT, 'utf8');
        // Compara o conteúdo, não a indentação: o formatador do repositório reescreve o JSON com 4 espaços.
        assert.equal(raw.includes('\r'), false, 'metais-nichirin.json deve usar apenas LF');
        assert.deepEqual(JSON.parse(raw), buildMetaisDoJogador());
        assert.equal(jogador.id, METAIS_ID);
        assert.deepEqual(Object.keys(jogador), ['id', 'metais', 'cores']);
        const catalog = buildMetaisNichirin();
        for (const campo of ['metais', 'cores']) {
            assert.deepEqual(
                jogador[campo].map(({ id, nome, d6, d12 }) => ({ id, nome, d6, d12 })),
                catalog[campo].map(({ id, nome, d6, d12 }) => ({ id, nome, d6, d12 }))
            );
            for (const e of jogador[campo]) assert.ok(e.texto.trim() && e.efeito.trim(), e.nome);
        }
    });

    it('versão completa (Batismo, Integração, Aetherion e Dom Oculto) está no pack livro-mestre, não em JSON estático', () => {
        const completa = livroMestre.pages.find((p) => p.name === 'Metais e Cores da Nichirin — versão completa');
        assert.ok(completa, 'página completa presente em src-packs/livro-mestre');
        assert.ok(hasNorm(completa.text.content, 'Dom Oculto'));
        assert.ok(hasNorm(completa.text.content, 'Yaiba no Misogi'));
        assert.ok(hasNorm(completa.text.content, 'Liga Universal de Convergência'));
    });

    it('contém exatamente 6 metais com nomes iguais aos da fonte e textos integrais não vazios', sourceOpts(), () => {
        const catalog = buildMetaisNichirin();
        assert.equal(Array.isArray(catalog.metais), true);
        assert.equal(catalog.metais.length, 6);
        assert.deepEqual(
            catalog.metais.map((m) => m.nome),
            NOMES_METAIS_FONTE,
        );

        const ids = new Set();
        for (const metal of catalog.metais) {
            assert.equal(typeof metal.id, 'string');
            assert.ok(metal.id.length > 0);
            assert.equal(ids.has(metal.id), false, `id duplicado: ${metal.id}`);
            ids.add(metal.id);

            assert.equal(typeof metal.efeito, 'string');
            assert.ok(metal.efeito.trim().length > 0, `efeito vazio em ${metal.nome}`);

            assert.equal(typeof metal.texto, 'string');
            assert.ok(metal.texto.trim().length > 0, `texto vazio em ${metal.nome}`);
            assert.ok(hasNorm(metal.texto, metal.nome), `texto de ${metal.nome} deve citar o próprio nome`);
        }

        // Confere preservação integral de regras-chave da tabela de metais (sem resumir)
        const solar = catalog.metais.find((m) => m.nome === 'Ferro de Areia Solar');
        assert.ok(hasNorm(solar.texto, 'a primeira Carga de Névoa Espiritual de cada sessão não conta'));

        const relicario = catalog.metais.find((m) => m.nome === 'Ferro Negro de Relicário');
        assert.ok(hasNorm(relicario.texto, 'o Batismo de Forja rola com **Vantagem** (2d6, fica o maior)'));
    });

    it('contém exatamente 12 cores com nomes iguais aos da fonte e textos integrais não vazios', sourceOpts(), () => {
        const catalog = buildMetaisNichirin();
        assert.equal(Array.isArray(catalog.cores), true);
        assert.equal(catalog.cores.length, 12);
        assert.deepEqual(
            catalog.cores.map((c) => c.nome),
            NOMES_CORES_FONTE,
        );

        const ids = new Set();
        for (const cor of catalog.cores) {
            assert.equal(typeof cor.id, 'string');
            assert.ok(cor.id.length > 0);
            assert.equal(ids.has(cor.id), false, `id duplicado: ${cor.id}`);
            ids.add(cor.id);

            assert.equal(typeof cor.efeito, 'string');
            assert.ok(cor.efeito.trim().length > 0, `efeito vazio em ${cor.nome}`);

            assert.equal(typeof cor.texto, 'string');
            assert.ok(cor.texto.trim().length > 0, `texto vazio em ${cor.nome}`);
            assert.ok(hasNorm(cor.texto, '**Bônus Passivo Base:**'), `falta Passivo em ${cor.nome}`);
            assert.ok(hasNorm(cor.texto, '**Dom Oculto (Identidade)'), `falta Dom Oculto em ${cor.nome}`);
            assert.ok(hasNorm(cor.texto, '**Aplicação:**'), `falta bloco Aplicação em ${cor.nome}`);
        }

        // Confere que a fonte das 12 Cores é a v3.1 (Silêncio Absoluto na Cinza)
        const cinza = catalog.cores.find((c) => c.nome === 'Cinza');
        assert.ok(hasNorm(cinza.texto, 'Silêncio Absoluto'));
    });

    it('contém a seção batismo presente e não vazia com regras integrais', sourceOpts(), () => {
        const catalog = buildMetaisNichirin();
        assert.ok(catalog.batismo);
        assert.equal(catalog.batismo.id, 'batismo');
        assert.ok(catalog.batismo.titulo.trim().length > 0);
        assert.ok(catalog.batismo.texto.trim().length > 0);
        assert.ok(hasNorm(catalog.batismo.texto, 'Yaiba no Misogi'));
        assert.ok(hasNorm(catalog.batismo.texto, 'Dualidade Avançada'));
        assert.ok(hasNorm(catalog.batismo.texto, 'Koe'));
    });

    it('contém a seção integracao com os 4 estágios e seções de forja, Jinzen e Névoa Espiritual', sourceOpts(), () => {
        const { integracao } = buildMetaisNichirin();
        assert.ok(integracao);
        assert.equal(integracao.id, 'integracao');
        assert.ok(integracao.titulo.trim().length > 0);
        assert.ok(integracao.texto.trim().length > 0);

        assert.equal(Array.isArray(integracao.estagios), true);
        assert.equal(integracao.estagios.length, 4);
        assert.deepEqual(
            integracao.estagios.map((e) => e.nome),
            NOMES_ESTAGIOS_FONTE,
        );
        for (const estagio of integracao.estagios) {
            assert.ok(estagio.id.trim().length > 0);
            assert.ok(estagio.titulo.trim().length > 0);
            assert.ok(estagio.texto.trim().length > 0, `texto vazio no estágio ${estagio.nome}`);
        }

        assert.equal(Array.isArray(integracao.secoes), true);
        const idsSecoes = integracao.secoes.map((s) => s.id);
        assert.ok(idsSecoes.includes('forja-escolha-e-nucleo'));
        assert.ok(idsSecoes.includes('imprinting-e-jinzen'));
        assert.ok(idsSecoes.includes('evolucao-da-alma'));
        assert.ok(idsSecoes.includes('nevoa-espiritual'));

        for (const secao of integracao.secoes) {
            assert.ok(secao.titulo.trim().length > 0);
            assert.ok(secao.texto.trim().length > 0, `texto vazio na seção ${secao.id}`);
        }

        assert.ok(hasNorm(integracao.texto, 'Núcleo de Liga'));
        assert.ok(hasNorm(integracao.texto, 'O Jinzen: meditação de lâmina'));
        assert.ok(hasNorm(integracao.texto, 'Névoa Espiritual'));
        assert.ok(hasNorm(integracao.texto, 'Recalibração de Alma'));
    });

    it('contém a seção aetherion presente e não vazia com regras integrais', sourceOpts(), () => {
        const { aetherion } = buildMetaisNichirin();
        assert.ok(aetherion);
        assert.equal(aetherion.id, 'aetherion');
        assert.ok(aetherion.titulo.trim().length > 0);
        assert.ok(aetherion.texto.trim().length > 0);
        assert.ok(hasNorm(aetherion.texto, 'Liga Universal de Convergência'));
        assert.ok(hasNorm(aetherion.texto, '+1 Acerto em Ataques Padrão'));
        assert.ok(hasNorm(aetherion.texto, 'Regras gerais quatro armas sem quatro reservas'));
    });
});
