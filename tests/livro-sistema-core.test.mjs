/**
 * Livro do Sistema (aba SISTEMA do Diário J): visibilidade escolhida pelo Mestre, revelação e contexto por papel.
 * Privacidade: o jogador nunca recebe página do Mestre não revelada (nem no contexto, nem no HTML da página lida).
 */
import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import {
    casaBusca,
    chaveCapitulo,
    chavePagina,
    definirCapitulo,
    definirPagina,
    desrevelarPaginas,
    estadoDaPagina,
    livroSistemaView,
    normalizarEstado,
    partesDoRevelado,
    revelarPaginas,
} from '../module/core/livro-sistema.mjs';

const CATALOGO = {
    capitulos: [
        {
            id: 'c1',
            titulo: '01 - Regras Base',
            paginas: [
                { id: 'p1', titulo: 'Classes', html: '<p>Texto das classes.</p>' },
                { id: 'p2', titulo: 'Origens', html: '<p>Texto das origens.</p>' },
            ],
        },
        {
            id: 'c2',
            titulo: '02 - Combate',
            paginas: [{ id: 'p3', titulo: 'Rito', html: '<p>Texto do rito.</p>' }],
        },
    ],
};
const MESTRE = {
    paginas: [
        { id: 'm1', titulo: 'Guia de Minions', html: '<p>Segredo do guia de minions.</p>' },
        { id: 'm2', titulo: 'Segredos — Combate', html: '<p>Segredo do combate.</p>' },
    ],
};
const VAZIO = normalizarEstado({});
const todasAsChaves = (view) => JSON.stringify(view);

describe('estado do mundo', () => {
    test('normalizar descarta chaves fora do formato, dedupe e sanitiza o HTML revelado', () => {
        const estado = normalizarEstado({
            hidden: ['cap:c1', 'cap:c1', 'lixo', 'pag:p1; drop', 42],
            revealed: {
                'pag:m1': '<h1>Guia</h1><p>ok</p><script>alert(1)</script>',
                'cap:x': '<p>chave errada</p>',
                'pag:m2': '<p>Página do pack ausente: a página do livro-mestre não está disponível neste mundo.</p>',
            },
        });
        assert.deepEqual(estado.hidden, ['cap:c1']);
        assert.deepEqual(Object.keys(estado.revealed), ['pag:m1']);
        assert.doesNotMatch(estado.revealed['pag:m1'], /script/);
        assert.match(estado.revealed['pag:m1'], /<h1>Guia<\/h1>/);
    });

    test('valor fora do formato volta ao padrão vazio', () => {
        assert.deepEqual(normalizarEstado(null), { hidden: [], revealed: {} });
        assert.deepEqual(normalizarEstado({ hidden: 'x', revealed: [] }), { hidden: [], revealed: {} });
    });
});

describe('visibilidade do Livro Base', () => {
    test('padrão: tudo visível; capítulo oculto esconde as páginas', () => {
        assert.equal(estadoDaPagina(VAZIO, { capituloId: 'c1', paginaId: 'p1' }), 'visivel');
        const oculto = definirCapitulo(VAZIO, { capituloId: 'c1', visivel: false });
        assert.equal(estadoDaPagina(oculto, { capituloId: 'c1', paginaId: 'p1' }), 'oculto');
    });

    test('mostrar uma página de capítulo oculto: o capítulo sai e as irmãs seguem ocultas', () => {
        const oculto = definirCapitulo(VAZIO, { capituloId: 'c1', paginasIds: ['p1', 'p2'], visivel: false });
        const estado = definirPagina(oculto, { capituloId: 'c1', paginaId: 'p1', irmasIds: ['p1', 'p2'], visivel: true });
        assert.equal(estadoDaPagina(estado, { capituloId: 'c1', paginaId: 'p1' }), 'visivel');
        assert.equal(estadoDaPagina(estado, { capituloId: 'c1', paginaId: 'p2' }), 'oculto');
        assert.ok(!estado.hidden.includes(chaveCapitulo('c1')));
    });

    test('mudar uma página não altera o estado de origem (funções puras)', () => {
        const antes = normalizarEstado({ hidden: ['pag:p1'] });
        definirPagina(antes, { capituloId: 'c1', paginaId: 'p1', visivel: true });
        assert.deepEqual(antes.hidden, ['pag:p1']);
    });

    test('revelar e ocultar capítulo inteiro: uma única alteração de estado', () => {
        const oculto = definirCapitulo(VAZIO, { capituloId: 'c2', paginasIds: ['p3'], visivel: false });
        assert.deepEqual(oculto.hidden, ['cap:c2']);
        const mostrado = definirCapitulo(oculto, { capituloId: 'c2', paginasIds: ['p3'], visivel: true });
        assert.deepEqual(mostrado.hidden, []);
    });
});

describe('revelação das páginas do Mestre', () => {
    test('revelar grava título em h1 e HTML sanitizado; a ordem segue a do livro', () => {
        const estado = revelarPaginas(VAZIO, {
            paginas: [
                { id: 'm2', titulo: 'Segredos — Combate', html: '<p>combate<img src=x onerror=alert(1)></p>' },
                { id: 'm1', titulo: 'Guia de Minions', html: '<p>minions</p>' },
            ],
            ordem: ['m1', 'm2'],
        });
        assert.deepEqual(Object.keys(estado.revealed), ['pag:m1', 'pag:m2']);
        assert.match(estado.revealed['pag:m2'], /^<h1>Segredos — Combate<\/h1>/);
        assert.doesNotMatch(estado.revealed['pag:m2'], /onerror/);
    });

    test('página sem texto legível, ou só com o aviso de pack ausente, não é revelada', () => {
        const estado = revelarPaginas(VAZIO, {
            paginas: [
                { id: 'm1', titulo: 'Vazia', html: '   ' },
                {
                    id: 'm2',
                    titulo: 'Aviso',
                    html: '<p><em>Texto no compêndio Livro do Mestre, que não está disponível neste mundo.</em></p>',
                },
            ],
        });
        assert.deepEqual(estado.revealed, {});
    });

    test('desrevelar apaga a entrada e o jogador deixa de ver a página', () => {
        const revelado = revelarPaginas(VAZIO, { paginas: [{ id: 'm1', titulo: 'Guia', html: '<p>x</p>' }] });
        const volta = desrevelarPaginas(revelado, ['m1']);
        assert.deepEqual(volta.revealed, {});
    });

    test('partesDoRevelado separa o título (h1) do corpo', () => {
        const { titulo, corpo } = partesDoRevelado('<h1>Guia &amp; Minions</h1><p>texto</p>');
        assert.equal(titulo, 'Guia & Minions');
        assert.equal(corpo, '<p>texto</p>');
    });
});

describe('contexto por papel', () => {
    test('jogador: capítulo e página ocultos não aparecem; só o texto da página selecionada vai no contexto', () => {
        const estado = definirPagina(
            definirCapitulo(VAZIO, { capituloId: 'c2', paginasIds: ['p3'], visivel: false }),
            { capituloId: 'c1', paginaId: 'p2', irmasIds: ['p1', 'p2'], visivel: false }
        );
        const view = livroSistemaView({ catalogo: CATALOGO, state: estado, isGM: false, selecionada: 'pag:p1' });
        assert.deepEqual(view.capitulos.map((c) => c.titulo), ['Regras Base']);
        assert.deepEqual(view.capitulos[0].paginas.map((p) => p.titulo), ['Classes']);
        assert.equal(view.selecionada.key, 'pag:p1');
        assert.match(view.selecionada.html, /Texto das classes/);
        assert.doesNotMatch(todasAsChaves(view), /Texto das origens|Texto do rito/);
    });

    test('jogador sem nada revelado não recebe o grupo Mestre', () => {
        const view = livroSistemaView({ catalogo: CATALOGO, mestre: MESTRE, state: VAZIO, isGM: false });
        assert.ok(!view.capitulos.some((c) => c.key === 'grupo:mestre'));
        assert.doesNotMatch(todasAsChaves(view), /Segredo do|Guia de Minions|m1|m2/);
    });

    test('jogador com o SISTEMA aberto não recebe página do Mestre não revelada, mesmo pedindo a chave', () => {
        const view = livroSistemaView({
            catalogo: CATALOGO,
            mestre: MESTRE,
            state: VAZIO,
            isGM: false,
            selecionada: 'pag:m1',
            ultimaLida: 'pag:m2',
        });
        assert.equal(view.selecionada.key, 'pag:p1');
        assert.doesNotMatch(todasAsChaves(view), /Segredo do|Guia de Minions/);
    });

    test('após revelar, o jogador vê a página com o título do h1 e o corpo; após desrevelar, não vê mais', () => {
        const revelado = revelarPaginas(VAZIO, {
            paginas: [MESTRE.paginas[0]],
            ordem: ['m1', 'm2'],
        });
        const depois = livroSistemaView({ catalogo: CATALOGO, mestre: MESTRE, state: revelado, isGM: false, selecionada: 'pag:m1' });
        const grupo = depois.capitulos.find((c) => c.key === 'grupo:mestre');
        assert.deepEqual(grupo.paginas.map((p) => p.titulo), ['Guia de Minions']);
        assert.equal(depois.selecionada.key, 'pag:m1');
        assert.match(depois.selecionada.html, /Segredo do guia de minions/);
        assert.doesNotMatch(depois.selecionada.html, /<h1>/);

        const volta = livroSistemaView({
            catalogo: CATALOGO,
            mestre: MESTRE,
            state: desrevelarPaginas(revelado, ['m1']),
            isGM: false,
            selecionada: 'pag:m1',
        });
        assert.ok(!volta.capitulos.some((c) => c.key === 'grupo:mestre'));
        assert.doesNotMatch(todasAsChaves(volta), /Segredo do|Guia de Minions/);
    });

    test('GM vê tudo, com o estado de cada página do Mestre; o texto não revelado só sai para ele', () => {
        const revelado = revelarPaginas(VAZIO, { paginas: [MESTRE.paginas[0]], ordem: ['m1', 'm2'] });
        const view = livroSistemaView({
            catalogo: CATALOGO,
            mestre: MESTRE,
            state: definirCapitulo(revelado, { capituloId: 'c2', paginasIds: ['p3'], visivel: false }),
            isGM: true,
            selecionada: 'pag:m2',
        });
        const grupo = view.capitulos.find((c) => c.key === 'grupo:mestre');
        assert.deepEqual(
            grupo.paginas.map((p) => [p.titulo, p.estado]),
            [
                ['Guia de Minions', 'visivel'],
                ['Segredos — Combate', 'so-mestre'],
            ]
        );
        assert.equal(view.selecionada.estado, 'so-mestre');
        assert.match(view.selecionada.html, /Segredo do combate/);
        assert.equal(view.capitulos.find((c) => c.key === chaveCapitulo('c2')).estado, 'oculto');
        assert.equal(view.capitulos.find((c) => c.key === chaveCapitulo('c2')).paginas[0].estado, 'oculto');
    });

    test('GM com o pack ausente: vê o aviso e só as páginas reveladas', () => {
        const revelado = revelarPaginas(VAZIO, { paginas: [MESTRE.paginas[1]] });
        const view = livroSistemaView({ catalogo: CATALOGO, mestre: null, state: revelado, isGM: true });
        assert.equal(view.mestreIndisponivel, true);
        assert.deepEqual(
            view.capitulos.find((c) => c.key === 'grupo:mestre').paginas.map((p) => p.titulo),
            ['Segredos — Combate']
        );
    });

    test('página escolhida oculta cai na primeira visível; a última lida vale se estiver visível', () => {
        const oculto = definirPagina(VAZIO, { capituloId: 'c1', paginaId: 'p1', irmasIds: ['p1', 'p2'], visivel: false });
        const caiu = livroSistemaView({ catalogo: CATALOGO, state: oculto, isGM: false, selecionada: 'pag:p1' });
        assert.equal(caiu.selecionada.key, 'pag:p2');
        const lida = livroSistemaView({ catalogo: CATALOGO, state: VAZIO, isGM: false, ultimaLida: 'pag:p3' });
        assert.equal(lida.selecionada.key, 'pag:p3');
    });

    test('anterior e próxima seguem a ordem das páginas visíveis', () => {
        const view = livroSistemaView({ catalogo: CATALOGO, state: VAZIO, isGM: false, selecionada: 'pag:p2' });
        assert.equal(view.anterior, 'pag:p1');
        assert.equal(view.proxima, 'pag:p3');
        const primeira = livroSistemaView({ catalogo: CATALOGO, state: VAZIO, isGM: false, selecionada: 'pag:p1' });
        assert.equal(primeira.anterior, null);
    });

    test('capítulo expandido: por padrão o que tem a página aberta; com a lista do usuário, só o que ele abriu', () => {
        const padrao = livroSistemaView({ catalogo: CATALOGO, state: VAZIO, isGM: false, selecionada: 'pag:p3' });
        assert.deepEqual(padrao.capitulos.filter((c) => c.aberto).map((c) => c.titulo), ['Combate']);
        const usuario = livroSistemaView({
            catalogo: CATALOGO,
            state: VAZIO,
            isGM: false,
            selecionada: 'pag:p3',
            abertos: [chaveCapitulo('c1')],
        });
        assert.deepEqual(usuario.capitulos.filter((c) => c.aberto).map((c) => c.titulo), ['Regras Base']);
    });

    test('índice sem catálogo carregado: lista vazia e nenhuma página selecionada', () => {
        const view = livroSistemaView({ catalogo: null, state: VAZIO, isGM: false });
        assert.deepEqual(view.capitulos, []);
        assert.equal(view.selecionada, null);
    });
});

describe('busca do índice', () => {
    test('ignora acento e caixa, e termo vazio casa tudo', () => {
        assert.equal(casaBusca('Respiração das Chamas', 'chamas'), true);
        assert.equal(casaBusca('Progressão', 'PROGRESSAO'), true);
        assert.equal(casaBusca('Classes', 'origem'), false);
        assert.equal(casaBusca('Classes', ''), true);
    });

    test('chave de página e de capítulo seguem o prefixo estável', () => {
        assert.equal(chavePagina('abc'), 'pag:abc');
        assert.equal(chaveCapitulo('abc'), 'cap:abc');
    });
});
