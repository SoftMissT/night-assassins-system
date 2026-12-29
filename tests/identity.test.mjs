import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    IDENTITY_MODES,
    groupTokenUpdatesByScene,
    normalizeIdentityMode,
    oppositeIdentityMode,
    resolveIdentityTarget,
} from '../module/core/identity.mjs';

test('normalizeIdentityMode e oppositeIdentityMode alternam traje e civil', () => {
    assert.equal(normalizeIdentityMode('traje'), IDENTITY_MODES.SUIT);
    assert.equal(normalizeIdentityMode('civil'), IDENTITY_MODES.CIVILIAN);
    assert.equal(normalizeIdentityMode('civilian'), IDENTITY_MODES.CIVILIAN);
    assert.equal(normalizeIdentityMode('desconhecido'), IDENTITY_MODES.SUIT);
    assert.equal(oppositeIdentityMode('traje'), IDENTITY_MODES.CIVILIAN);
    assert.equal(oppositeIdentityMode('civil'), IDENTITY_MODES.SUIT);
});

test('resolveIdentityTarget faz auto-seed do modo atual na primeira troca e atualiza portrait + token', () => {
    const actor = {
        img: 'assets/traje-retrato.webp',
        prototypeToken: { texture: { src: 'assets/traje-token.webp' } },
        system: {
            identity: {
                mode: 'traje',
                suitImg: '',
                suitTokenImg: '',
                civilianImg: 'assets/civil-retrato.webp',
                civilianTokenImg: 'assets/civil-token.webp',
            },
        },
    };
    const toCivil = resolveIdentityTarget(actor, 'civil');
    assert.equal(toCivil.nextMode, 'civil');
    assert.equal(toCivil.seededSuit, true);
    assert.equal(toCivil.actorUpdate['system.identity.suitImg'], 'assets/traje-retrato.webp');
    assert.equal(toCivil.actorUpdate['system.identity.suitTokenImg'], 'assets/traje-token.webp');
    assert.equal(toCivil.actorUpdate.img, 'assets/civil-retrato.webp');
    assert.equal(toCivil.actorUpdate['prototypeToken.texture.src'], 'assets/civil-token.webp');
    assert.deepEqual(toCivil.tokenUpdate, { 'texture.src': 'assets/civil-token.webp' });

    // Token civil vazio faz fallback para o retrato civil.
    const fallback = resolveIdentityTarget(
        {
            ...actor,
            system: {
                identity: {
                    mode: 'traje',
                    suitImg: 'a.webp',
                    suitTokenImg: 'a-tok.webp',
                    civilianImg: 'b.webp',
                    civilianTokenImg: '',
                },
            },
        },
        'civil'
    );
    assert.equal(fallback.targetTokenImg, 'b.webp');
    assert.deepEqual(fallback.tokenUpdate, { 'texture.src': 'b.webp' });
});

test('groupTokenUpdatesByScene agrupa por cena e deduplica _id', () => {
    const sceneA = { id: 'scene-a' };
    const sceneB = { id: 'scene-b' };
    const docs = [
        { id: 't1', parent: sceneA },
        { id: 't1', parent: sceneA },
        { id: 't2', parent: sceneA },
        { id: 't3', parent: sceneB },
    ];
    const grouped = groupTokenUpdatesByScene(docs, { 'texture.src': 'civil.webp' });
    assert.equal(grouped.size, 2);
    assert.deepEqual(grouped.get(sceneA), [
        { _id: 't1', 'texture.src': 'civil.webp' },
        { _id: 't2', 'texture.src': 'civil.webp' },
    ]);
    assert.deepEqual(grouped.get(sceneB), [{ _id: 't3', 'texture.src': 'civil.webp' }]);
});
