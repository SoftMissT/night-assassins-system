/**
 * Migração do array antigo `system.kekkijutsu` do Oni para Itens `kekkijutsu`. A regra (origem por conteúdo, plano e
 * quando pode limpar) está em module/core/forms-items-sync.mjs. Aqui: criar os Itens, conferir que todos existem e só
 * então esvaziar o array. Se algo falhar, o array fica como está e nenhum dado sai dele sem Item correspondente.
 */
import { kekkijutsuMigrationPlan } from '../core/forms-items-sync.mjs';
const KEKKIJUTSU = 'kekkijutsu';
/** Entradas antigas do ator, como objetos simples (o array do DataModel é lido por cópia). */
function legacyEntries(actor) {
    return (actor.system.kekkijutsu ?? []).map((entry) =>
        entry && typeof entry === 'object'
            ? {
                  ...entry,
              }
            : entry
    );
}
/** Itens `kekkijutsu` do ator no formato que o plano lê (tipo e flags). */
function kekkijutsuItems(actor) {
    return actor.items
        .filter((i) => i.type === KEKKIJUTSU)
        .map((i) => ({
            type: i.type,
            flags: i.flags,
        }));
}
/**
 * Migra um Oni. Devolve `{ created, cleared, pending }` ou null quando não há o que fazer ou o usuário não é dono.
 * `pending` são entradas que ainda não viraram Item (o array só é limpo com pending 0).
 */
export async function migrateOniKekkijutsu(actor) {
    if (actor?.type !== 'oni' || !actor.isOwner) return null;
    const list = legacyEntries(actor);
    if (!list.length) return null;
    const first = kekkijutsuMigrationPlan(list, kekkijutsuItems(actor));
    let created = [];
    if (first.create.length) created = await actor.createEmbeddedDocuments('Item', first.create);
    const after = kekkijutsuMigrationPlan(list, kekkijutsuItems(actor));
    let cleared = false;
    if (after.clear && after.create.length === 0) {
        await actor.update({
            'system.kekkijutsu': [],
        });
        cleared = true;
    }
    if (created.length) {
        ui.notifications.info(`${created.length} Kekkijutsu de ${actor.name} migrados para Itens.`);
    }
    return {
        created: created.length,
        cleared,
        pending: after.create.length,
    };
}
/**
 * Roda no carregamento do mundo, só no GM ativo (ou, sem GM ativo, no dono de cada Oni). Cobre Oni vinculados e
 * tokens não vinculados (ator sintético, cujo array vive no delta do token).
 */
export async function migrateAllOniKekkijutsu() {
    const activeGM = game.users.activeGM;
    if (activeGM && activeGM.id !== game.user.id) return;
    const actors = new Set(game.actors.filter((a) => a.type === 'oni'));
    for (const scene of game.scenes) {
        for (const token of scene.tokens) {
            if (!token.actorLink && token.actor?.type === 'oni') actors.add(token.actor);
        }
    }
    for (const actor of actors) {
        if (!actor.system.kekkijutsu?.length || !actor.isOwner) continue;
        try {
            await migrateOniKekkijutsu(actor);
        } catch (error) {
            console.error(
                `[night-assassins] migração de Kekkijutsu falhou para ${actor.name}`,
                error
            );
            ui.notifications.error(
                `Migração de Kekkijutsu de ${actor.name} falhou. O array antigo foi mantido.`
            );
        }
    }
}
