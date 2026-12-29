/**
 * Regras puras para alternância entre identidade Civil e Traje (4 slots de imagem + sync de tokens).
 * Sem globais do Foundry: roda e é testado diretamente no Node.
 */

export const IDENTITY_MODES = Object.freeze({
    SUIT: 'traje',
    CIVILIAN: 'civil',
});

/** Normaliza o modo para `'traje'` ou `'civil'`. */
export function normalizeIdentityMode(mode) {
    const clean = String(mode ?? '').trim().toLowerCase();
    return clean === IDENTITY_MODES.CIVILIAN || clean === 'civilian'
        ? IDENTITY_MODES.CIVILIAN
        : IDENTITY_MODES.SUIT;
}

/** Devolve o modo oposto (`'traje'` ↔ `'civil'`). */
export function oppositeIdentityMode(mode) {
    return normalizeIdentityMode(mode) === IDENTITY_MODES.CIVILIAN
        ? IDENTITY_MODES.SUIT
        : IDENTITY_MODES.CIVILIAN;
}

const cleanPath = (value) => String(value ?? '').trim();

/**
 * Calcula os payloads de atualização do Actor (`actorUpdate`) e dos TokenDocuments (`tokenUpdate`)
 * ao trocar entre Traje e Civil ou salvar os 4 slots de imagem.
 *
 * Na primeira troca, sem `overrides`, salva automaticamente o retrato/token atual nos slots vazios
 * do modo de saída, garantindo que personagens já existentes nunca percam a arte original.
 */
export function resolveIdentityTarget(actorLike, targetMode, overrides = null) {
    const nextMode = normalizeIdentityMode(targetMode);
    const currentMode = normalizeIdentityMode(actorLike?.system?.identity?.mode);
    const stored = actorLike?.system?.identity ?? {};

    let suitImg = cleanPath(overrides?.suitImg ?? stored.suitImg);
    let suitTokenImg = cleanPath(overrides?.suitTokenImg ?? stored.suitTokenImg);
    let civilianImg = cleanPath(overrides?.civilianImg ?? stored.civilianImg);
    let civilianTokenImg = cleanPath(overrides?.civilianTokenImg ?? stored.civilianTokenImg);

    const liveImg = cleanPath(actorLike?.img);
    const liveTokenImg = cleanPath(actorLike?.prototypeToken?.texture?.src) || liveImg;

    let seededSuit = false;
    let seededCivilian = false;

    if (!overrides) {
        if (currentMode === IDENTITY_MODES.SUIT && nextMode === IDENTITY_MODES.CIVILIAN) {
            if (!suitImg && liveImg) {
                suitImg = liveImg;
                seededSuit = true;
            }
            if (!suitTokenImg && liveTokenImg) {
                suitTokenImg = liveTokenImg;
                seededSuit = true;
            }
        } else if (currentMode === IDENTITY_MODES.CIVILIAN && nextMode === IDENTITY_MODES.SUIT) {
            if (!civilianImg && liveImg) {
                civilianImg = liveImg;
                seededCivilian = true;
            }
            if (!civilianTokenImg && liveTokenImg) {
                civilianTokenImg = liveTokenImg;
                seededCivilian = true;
            }
        }
    }

    const targetImg =
        nextMode === IDENTITY_MODES.CIVILIAN
            ? civilianImg || liveImg
            : suitImg || liveImg;

    const targetTokenImg =
        nextMode === IDENTITY_MODES.CIVILIAN
            ? civilianTokenImg || civilianImg || liveTokenImg
            : suitTokenImg || suitImg || liveTokenImg;

    const actorUpdate = {
        'system.identity.mode': nextMode,
    };

    if (overrides || seededSuit) {
        actorUpdate['system.identity.suitImg'] = suitImg;
        actorUpdate['system.identity.suitTokenImg'] = suitTokenImg;
    }
    if (overrides || seededCivilian) {
        actorUpdate['system.identity.civilianImg'] = civilianImg;
        actorUpdate['system.identity.civilianTokenImg'] = civilianTokenImg;
    }
    if (targetImg) actorUpdate.img = targetImg;
    if (targetTokenImg) actorUpdate['prototypeToken.texture.src'] = targetTokenImg;

    const tokenUpdate = {};
    if (targetTokenImg) tokenUpdate['texture.src'] = targetTokenImg;

    return {
        nextMode,
        targetImg,
        targetTokenImg,
        actorUpdate,
        tokenUpdate,
        seededSuit,
        seededCivilian,
    };
}

/**
 * Agrupa atualizações de TokenDocument por Scene para atualizar todos os tokens em lote
 * via `scene.updateEmbeddedDocuments('Token', batch)`, sem duplicar `_id`.
 */
export function groupTokenUpdatesByScene(tokenDocs, tokenUpdate) {
    const grouped = new Map();
    if (!tokenDocs || !tokenUpdate || Object.keys(tokenUpdate).length === 0) return grouped;

    const seenPerScene = new Map();
    for (const doc of tokenDocs) {
        const scene = doc?.parent;
        const id = doc?.id;
        if (!scene || !id) continue;

        let seen = seenPerScene.get(scene);
        if (!seen) {
            seen = new Set();
            seenPerScene.set(scene, seen);
        }
        if (seen.has(id)) continue;
        seen.add(id);

        let batch = grouped.get(scene);
        if (!batch) {
            batch = [];
            grouped.set(scene, batch);
        }
        batch.push({ _id: id, ...tokenUpdate });
    }
    return grouped;
}
