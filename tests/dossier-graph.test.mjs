import assert from 'node:assert/strict';
import { test } from 'node:test';
import { enrichDossierFromActor, newRecord } from '../module/core/journal-data.mjs';
import {
    EDGE_COLORS,
    addGraphEdge,
    addGraphNode,
    autoLayoutGraph,
    graphView,
    moveGraphNode,
    removeGraphEdge,
    removeGraphNode,
    updateGraphEdge,
} from '../module/core/dossier-graph.mjs';

test('enrichDossierFromActor puxa dados ao vivo da ficha Slayer sem sobrescrever edições manuais', () => {
    const entry = newRecord('bestiary', 'd1', {
        title: 'Kang Jinhyuk',
        actorUuid: 'Actor.abc123',
        image: 'icons/svg/mystery-man.svg',
    });
    const slayer = {
        type: 'slayer',
        img: 'tokens/kang.webp',
        system: {
            level: 10,
            bio: { history: 'Caçador da Toemasa.' },
            derived: {
                breathing: { name: 'Respiração do Trovão' },
                secondaryBreathing: { name: 'Respiração do Vento' },
                patente: 'Tsuchinoe',
                origin: { name: 'Militar' },
                class: { name: 'Usuário de Duas Respirações' },
                gift: { name: 'Olho de Falcão' },
            },
        },
    };
    const enriched = enrichDossierFromActor(entry, slayer);
    assert.equal(enriched.image, 'tokens/kang.webp');
    assert.equal(enriched.breathing, 'Respiração do Trovão / Respiração do Vento');
    assert.equal(enriched.rank, 'Tsuchinoe');
    assert.deepEqual(enriched.traits, ['Militar', 'Usuário de Duas Respirações', 'Olho de Falcão']);
    assert.equal(enriched.text, 'Caçador da Toemasa.');

    const manual = enrichDossierFromActor({ ...entry, breathing: 'Manual', rank: 'Hashira' }, slayer);
    assert.equal(manual.breathing, 'Manual');
    assert.equal(manual.rank, 'Hashira');
});

test('enrichDossierFromActor puxa dados ao vivo da ficha Oni', () => {
    const entry = newRecord('bestiary', 'd2', { title: 'Akaza', actorUuid: 'Actor.oni1' });
    const oni = {
        type: 'oni',
        img: 'tokens/akaza.webp',
        system: {
            kekkijutsu: { name: 'Morte Destrutiva' },
            notes: 'Lua Superior Três.',
            derived: {
                rank: 'Rank S',
                origin: { name: 'Passado Triste' },
                specialization: { name: 'Artista Marcial' },
            },
        },
    };
    const enriched = enrichDossierFromActor(entry, oni);
    assert.equal(enriched.breathing, 'Morte Destrutiva');
    assert.equal(enriched.rank, 'Rank S');
    assert.deepEqual(enriched.traits, ['Passado Triste', 'Artista Marcial']);
    assert.equal(enriched.text, 'Lua Superior Três.');
});

test('Quadro de Conexões: criar/mover/remover nódulos, conectar, autoLayout e privacidade do jogador', () => {
    let g = addGraphNode({}, 'd1', { id: 'n1', x: 100, y: 100 });
    g = addGraphNode(g, 'd2', { id: 'n2', x: 350, y: 150 });
    g = addGraphNode(g, 'd3', { id: 'n3', x: 600, y: 200 });
    g = moveGraphNode(g, 'n1', 140, 180);
    assert.equal(g.nodes.find((n) => n.id === 'n1').x, 140);

    g = addGraphEdge(g, { id: 'e1', from: 'n1', to: 'n2', label: 'Rivais', color: EDGE_COLORS[0].id, visible: true });
    g = addGraphEdge(g, { id: 'e2', from: 'n1', to: 'n3', label: 'Segredo', color: EDGE_COLORS[3].id, visible: false });
    g = updateGraphEdge(g, 'e1', { label: 'Rivais mortais' });
    assert.equal(g.edges.find((e) => e.id === 'e1').label, 'Rivais mortais');

    const dossiers = [
        { id: 'd1', title: 'Kang', visible: true, fieldVis: { title: true, status: true }, factionId: 'f1' },
        { id: 'd2', title: 'Oni Misterioso', visible: true, fieldVis: { title: false, status: true }, factionId: 'f2' },
        { id: 'd3', title: 'Mestre Oculto', visible: false, fieldVis: { title: true, status: true }, factionId: 'f1' },
    ];
    const playerView = graphView(g, dossiers, { isGM: false });
    assert.deepEqual(playerView.nodes.map((n) => n.id), ['n1', 'n2']);
    assert.equal(playerView.nodes.find((n) => n.id === 'n2').title, '???');
    assert.deepEqual(playerView.edges.map((e) => e.id), ['e1']);

    const gmView = graphView(g, dossiers, { isGM: true });
    assert.equal(gmView.nodes.length, 3);
    assert.equal(gmView.edges.length, 2);

    const laid = autoLayoutGraph({}, dossiers);
    assert.equal(laid.nodes.length, 3);

    const afterRemoveEdge = removeGraphEdge(g, 'e2');
    assert.equal(afterRemoveEdge.edges.length, 1);

    const afterRemoveNode = removeGraphNode(g, 'n1');
    assert.equal(afterRemoveNode.nodes.length, 2);
    assert.equal(afterRemoveNode.edges.length, 0, 'remover nódulo remove conexões ligadas a ele');
});
