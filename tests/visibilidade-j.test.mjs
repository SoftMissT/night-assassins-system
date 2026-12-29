/**
 * Privacidade da aba SISTEMA do Diário J: o jogador lê o Livro Base sem os trechos do Mestre; o Mestre lê tudo.
 * As frases abaixo foram escolhidas à mão nas fontes (não derivam das expressões do filtro) e são procuradas no JSON
 * que o cliente do jogador baixa, no contexto e no HTML com a aba SISTEMA aberta.
 *
 * Critério do filtro (tools/lib/visibilidade.mjs):
 * - fonte: só capítulos do Livro Base; as de LIVRO_MESTRE_FILES e LIVRO_BASE_EXCLUDED derrubam a geração;
 * - seção: título "Nota(s) do/ao/para o Mestre", "Apêndice do Mestre", "Guia do Mestre", "... para o Mestre";
 * - trecho (parágrafo, item, linha de tabela, callout): PADROES_DE_TRECHO;
 * - Cerimônia de Vínculo: seções 0, F, 9, 11, 12 e 13 negadas pelo título.
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import './helpers/foundry-stubs.mjs';
import { norm } from './helpers/norm.mjs';
import { sourceOpts } from './helpers/source-docs.mjs';
import { buildLivroSistema } from '../tools/build-livro-sistema.mjs';
import { buildLivroMestre, LIVRO_MESTRE_FILES } from '../tools/lib/livros.mjs';
import { buildMetaisNichirin } from '../tools/build-metais-j.mjs';
import {
    exigirFonteDoJogador,
    filtrarRegras,
    SECAO_DO_MESTRE,
    TRECHO_DO_MESTRE,
} from '../tools/lib/visibilidade.mjs';
import { buildContext } from '../module/core/journal-data.mjs';

const url = (rel) => new URL(`../${rel}`, import.meta.url);
const ler = (rel) => readFileSync(url(rel), 'utf8');
const catalogo = (nome) => ler(`module/catalogs/${nome}.json`);
const plano = (texto) => norm(texto.replace(/<[^>]+>/g, '').replace(/[*_]/g, ''));

/** Presentes no texto que o Mestre lê; ausentes de tudo o que o jogador recebe. */
const SEGREDOS_REGRAS = [
    'O Mestre rola 1d6 em segredo',
    'O Mestre rola 1d12 em segredo',
    'Batismo sentido, não visto',
    'Mestre registra a condição em segredo',
    'só o Mestre sabe a condição',
    'Nota Mercer',
    'Apêndice do Mestre Comparação com os Onis',
    'Regra final para o Mestre',
    'O Mestre rolou o Batismo em segredo',
];
const SEGREDOS_NICHIRIN = ['Dom Oculto', 'Batismo de Forja', 'Liga Universal de Convergência'];
/** Fontes só do Livro do Mestre: em nenhum JSON público do jogador. */
const SO_NO_PACK = [
    'plans/docs-sistema/05 - Armas e Pactos/Consequência - Sangue Inocente.md',
    'plans/docs-sistema/11 - Onis e Kekkijutsu/Guia de Criação de Kekkijutsu do Mestre.md',
];
const PADROES_DE_TRECHO = [
    'rola em segredo',
    'Nota do Mestre',
    'Dom Oculto',
    'Batismo de Forja',
    'd6 e d12 secretos',
    'Gatilho oculto',
    'só o Mestre sabe',
    'o Mestre não avisa',
    'no caso oculto',
    'Resultado alto não é sorte',
    'O Mestre escolhe um método',
    'Chama a urna cuja declaração',
    'Nota Mercer',
    'Linha de mesa',
    'o Mestre usa quando',
    'Como o Demônio "lê" o Núcleo',
    'Qualidade do Batismo',
    'O Mestre não revela o resultado',
];
const PERMITIDOS = [
    'Espírito de Luta Oculto',
    'Forma Secreta',
    'a critério do Mestre',
    'Não altera Cor, Batismo, Rank',
    'Chamado das Urnas',
];

const livroPublico = JSON.parse(catalogo('livro-sistema'));
const livroMestreEntry = JSON.parse(ler('src-packs/livro-mestre/477802369f1e1527.json'));
const mestre = {
    paginas: [...livroMestreEntry.pages]
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0))
        .map((p) => ({ id: p._id, titulo: p.name, html: p.text?.content ?? '' })),
};

/** Contexto com a aba SISTEMA aberta, percorrendo todas as páginas visíveis. */
const contextos = ({ isGM, livroMestre }) => {
    const basePages = livroPublico.capitulos.flatMap((c) => c.paginas);
    const mestrePages = isGM && livroMestre ? livroMestre.paginas : [];
    return [...basePages, ...mestrePages].map((p) =>
        buildContext(
            {},
            { tab: 'system' },
            {
                isGM,
                livro: {
                    catalogo: livroPublico,
                    mestre: livroMestre,
                    selecionada: `pag:${p.id}`,
                },
            }
        )
    );
};

describe('Diário J — o que é só do Mestre', () => {
    test('padrões do filtro: a lista documentada casa e o texto comum passa', () => {
        for (const frase of PADROES_DE_TRECHO) assert.match(frase, TRECHO_DO_MESTRE);
        for (const titulo of ['Nota ao Mestre', 'Apêndice do Mestre', 'Guia do Mestre', 'Regra final para o Mestre'])
            assert.match(titulo, SECAO_DO_MESTRE);
        for (const frase of PERMITIDOS) assert.equal(filtrarRegras(frase), frase);
    });

    test('o filtro tira só a seção, o item ou a linha secreta e mantém o resto', () => {
        const md = '# A\n\n- livre\n- rola **em** segredo\n  continua\n- fim\n\n## Nota do Mestre\n\nx\n\n## B\n\ny';
        assert.equal(filtrarRegras(md), '# A\n\n- livre\n- fim\n\n## B\n\ny');
        assert.equal(filtrarRegras('| a |\n| - |\n| ok |\n| em segredo |'), '| a |\n| - |\n| ok |');
    });

    test('fonte do Livro do Mestre ou fora do Livro Base derruba a geração do catálogo do jogador', () => {
        for (const { path } of LIVRO_MESTRE_FILES) assert.throws(() => exigirFonteDoJogador(path), /Livro Base/);
        assert.throws(() => exigirFonteDoJogador('00 - Sistema/Metal & Cor da Nichirin.md'), /Livro Base/);
        assert.ok(exigirFonteDoJogador('02 - Combate/x.md'));
    });

    test('JSON do jogador não contém nenhum segredo; o pack livro-mestre contém todos', () => {
        const jogador = plano(catalogo('livro-sistema') + catalogo('metais-nichirin') + catalogo('rito-patente'));
        const doMestre = plano(mestre.paginas.map((p) => `${p.titulo}\n${p.html}`).join('\n'));
        for (const frase of [...SEGREDOS_REGRAS, ...SEGREDOS_NICHIRIN]) {
            assert.ok(doMestre.includes(norm(frase)), `o Mestre perdeu: ${frase}`);
            assert.ok(!jogador.includes(norm(frase)), `vazou no JSON: ${frase}`);
        }
        assert.doesNotMatch(jogador, /segredo/i);
    });

    test('jogador com a aba SISTEMA aberta não recebe segredo em nenhuma página, nem com o catálogo do Mestre', () => {
        for (const opts of [
            { isGM: false, livroMestre: null },
            { isGM: undefined, livroMestre: null },
            { isGM: false, livroMestre: mestre },
        ]) {
            for (const ctx of contextos(opts)) {
                assert.equal(ctx.system.livro.capitulos.some((c) => c.id === 'mestre'), false);
                assert.ok(ctx.system.livro.selecionada.html.length > 0);
                const texto = plano(JSON.stringify(ctx));
                for (const frase of [...SEGREDOS_REGRAS, ...SEGREDOS_NICHIRIN])
                    assert.ok(!texto.includes(norm(frase)), `${ctx.system.livro.selecionada.id}: ${frase}`);
            }
        }
    });

    test('Mestre com a aba SISTEMA aberta recebe tudo', () => {
        const texto = contextos({ isGM: true, livroMestre: mestre })
            .map((ctx) => plano(ctx.system.livro.selecionada.html))
            .join('\n');
        for (const frase of [...SEGREDOS_REGRAS, ...SEGREDOS_NICHIRIN])
            assert.ok(texto.includes(norm(frase)), `o Mestre não leu: ${frase}`);
    });

    test('texto exclusivo do Livro do Mestre não vai para JSON público: fica apenas no pack livro-mestre', sourceOpts(), () => {
        const publico = plano(catalogo('livro-sistema') + JSON.stringify(buildLivroSistema()));
        for (const fonte of SO_NO_PACK) {
            const linhas = ler(fonte)
                .split(/\r?\n/)
                .filter((l) => l.length > 80 && !l.includes('"') && !l.includes('\\') && !l.includes('<'))
                .slice(0, 10);
            assert.ok(linhas.length > 3, fonte);
            for (const linha of linhas) assert.ok(!publico.includes(plano(linha)), `${fonte}: ${linha.slice(0, 60)}`);
        }
        const livro = buildLivroMestre({
            root: fileURLToPath(url('plans/docs-sistema')),
            metais: buildMetaisNichirin(),
        });
        assert.ok(livro.pages.length >= SO_NO_PACK.length);
    });

    test('o Rito da Patente é público: a fonte é do capítulo 02 do Livro Base', () => {
        const rel = '02 - Combate/Rito_Batalha_Patente_Night_Assassins_SEM_FOLEGO.md';
        assert.equal(exigirFonteDoJogador(rel), rel);
        assert.doesNotMatch(catalogo('rito-patente'), /segredo|Dom Oculto|Nota do Mestre/i);
    });

    test('nenhum módulo importa um catálogo do Mestre de forma estática; só journal-mestre.mjs lê livro-mestre', () => {
        const dir = fileURLToPath(url('module'));
        const citam = readdirSync(dir, { recursive: true })
            .map((f) => String(f).replaceAll('\\', '/'))
            .filter((f) => f.endsWith('.mjs') && /-mestre\.json/.test(ler(`module/${f}`)));
        assert.deepEqual(citam, []);
        assert.doesNotMatch(ler('module/apps/journal-mestre.mjs'), /^import[^(]*-mestre\.json/m);
        assert.match(ler('module/apps/journal-mestre.mjs'), /livro-mestre/);
    });
});

describe('Diário J — loadMestre', () => {
    const comMundo = async ({ isGM, pack }, fn) => {
        const antes = { game: globalThis.game, foundry: globalThis.foundry };
        const pedidos = [];
        globalThis.game = {
            ...antes.game,
            user: { isGM },
            packs: { get: (id) => (pedidos.push(id), pack) },
        };
        globalThis.foundry = { ...antes.foundry, utils: { ...antes.foundry?.utils, cleanHTML: (h) => h } };
        try {
            const mod = await import(`../module/apps/journal-mestre.mjs?caso=${Math.random()}`);
            await fn(mod, pedidos);
        } finally {
            Object.assign(globalThis, antes);
        }
    };

    test('jogador: devolve null e nem consulta o compêndio', () =>
        comMundo({ isGM: false }, async ({ loadMestre, mestreCarregado }, pedidos) => {
            assert.equal(await loadMestre(), null);
            assert.equal(mestreCarregado(), null);
            assert.deepEqual(pedidos, []);
        }));

    test('Mestre: lê as páginas do compêndio livro-mestre ordenadas por sort', () => {
        const pack = {
            getDocuments: async () => [
                {
                    name: 'Guias do Mestre',
                    pages: {
                        contents: [
                            { id: 'p2', name: 'Segunda', sort: 200, text: { content: '<p>dois</p>' } },
                            { id: 'p1', name: 'Primeira', sort: 100, text: { content: '<p>um</p>' } },
                        ],
                    },
                },
            ],
        };
        return comMundo({ isGM: true, pack }, async ({ loadMestre, mestreCarregado }) => {
            const dados = await loadMestre();
            assert.equal(mestreCarregado(), dados);
            assert.deepEqual(
                dados.paginas.map((p) => p.id),
                ['p1', 'p2']
            );
            const ctx = buildContext(
                {},
                { tab: 'system' },
                { isGM: true, livro: { catalogo: livroPublico, mestre: dados, selecionada: 'pag:p1' } }
            );
            assert.equal(ctx.system.livro.selecionada.html, '<p>um</p>');
        });
    });

    test('Mestre sem o compêndio: livroSistemaView sinaliza mestreIndisponivel', () =>
        comMundo({ isGM: true, pack: undefined }, async ({ loadMestre }) => {
            const dados = await loadMestre();
            assert.equal(dados, null);
            const ctx = buildContext(
                {},
                { tab: 'system' },
                { isGM: true, livro: { catalogo: livroPublico, mestre: dados } }
            );
            assert.equal(ctx.system.livro.mestreIndisponivel, true);
        }));
});
